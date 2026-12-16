// Alles wat met beveiliging te maken heeft: veilige HTML, invoercontrole, inloggen en rate limiting.
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

// Een fout met een nette uitleg voor de gebruiker.
export class Melding extends Error {}

// ---------- 1. Veilige HTML (tegen XSS) ----------
// Alles wat je in html`...` zet, wordt automatisch "ontsmet". Zo kan tekst van klanten of van de AI
// nooit als code in de browser uitgevoerd worden.
class VeiligeHtml { constructor(tekst) { this.tekst = tekst; } toString() { return this.tekst; } }

export const ontsmet = (tekst) => String(tekst)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

function zet(waarde) {
  if (waarde == null || waarde === false) return '';
  if (waarde instanceof VeiligeHtml) return waarde.tekst;
  if (Array.isArray(waarde)) return waarde.map(zet).join('');
  return ontsmet(waarde);
}

export function html(stukken, ...waarden) {
  let uit = stukken[0];
  waarden.forEach((w, i) => { uit += zet(w) + stukken[i + 1]; });
  return new VeiligeHtml(uit);
}

// Extra veiligheidsregels voor de browser: alleen scripts en stijlen van onze eigen site.
export function veiligeHeaders(req, res, next) {
  res.set({
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
  });
  next();
}

// ---------- 2. Invoercontrole ----------
const schoon = (tekst) => String(tekst ?? '')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '') // onzichtbare stuurtekens weg
  .trim();

export const GRENZEN = { updateMin: 30, update: 3000, samenvatting: 300, regel: 120 };

export function controleerUpdate(body) {
  const tekst = schoon(body.tekst).replace(/\n{3,}/g, '\n\n');
  if (tekst.length < GRENZEN.updateMin) throw new Melding(`Je update is te kort. Schrijf minstens ${GRENZEN.updateMin} tekens: wat is er gebeurd, ligt het op planning en budget, en zijn er risico's?`);
  if (tekst.length > GRENZEN.update) throw new Melding(`Je update is te lang (${tekst.length} tekens). Maximaal ${GRENZEN.update} mag.`);
  return tekst;
}

// Een korte tekstregel netjes maken (voor velden die de projectmanager aanpast).
export const regel = (tekst, max = GRENZEN.regel) => schoon(tekst).replace(/\s+/g, ' ').slice(0, max);

// Persoonsgegevens uit de tekst halen voordat die naar de AI gaat (privacy, AVG).
export function verbergPersoonsgegevens(tekst) {
  return tekst
    .replace(/[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}/gi, '[e-mailadres]')
    .replace(/\bNL\d{2}\s?[A-Z]{4}(\s?\d){10}\b/gi, '[rekeningnummer]')
    .replace(/(?:\+31[\s-]?|0031[\s-]?|\b0)(?:\d[\s-]?){8}\d\b/g, '[telefoonnummer]'); // Nederlandse nummers: 0 + 9 cijfers
}

// ---------- 3. Inloggen ----------
export async function maakHash(wachtwoord) {
  const zout = randomBytes(16).toString('hex');
  const hash = await scryptAsync(wachtwoord, zout, 64);
  return `scrypt$${zout}$${hash.toString('hex')}`;
}

export async function wachtwoordKlopt(wachtwoord, opgeslagen) {
  const [, zout, hash] = String(opgeslagen).split('$');
  if (!zout || !hash) return false;
  const nieuw = await scryptAsync(wachtwoord, zout, 64);
  return timingSafeEqual(nieuw, Buffer.from(hash, 'hex'));
}

export const maakCode = () => randomBytes(12).toString('base64url');

// De inlog wordt in een cookie bewaard met een handtekening, zodat niemand hem kan vervalsen.
const geheim = () => process.env.SESSIE_GEHEIM
  || createHash('sha256').update(`sessie:${process.env.DATABASE_URL ?? 'lokaal'}`).digest('hex');
const onderteken = (tekst) => createHmac('sha256', geheim()).update(tekst).digest('base64url');
const ACHT_UUR = 8 * 60 * 60 * 1000;

export function zetInlog(res, gebruiker) {
  const inhoud = Buffer.from(JSON.stringify({ id: gebruiker.id, naam: gebruiker.naam, rol: gebruiker.rol, tot: Date.now() + ACHT_UUR })).toString('base64url');
  res.cookie('sessie', `${inhoud}.${onderteken(inhoud)}`, {
    httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.RENDER), maxAge: ACHT_UUR, path: '/',
  });
}

export function leesInlog(req) {
  const cookie = (req.headers.cookie ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith('sessie='));
  if (!cookie) return null;
  const [inhoud, handtekening] = cookie.slice(7).split('.');
  if (!inhoud || !handtekening) return null;
  const verwacht = onderteken(inhoud);
  if (verwacht.length !== handtekening.length || !timingSafeEqual(Buffer.from(verwacht), Buffer.from(handtekening))) return null;
  try {
    const data = JSON.parse(Buffer.from(inhoud, 'base64url').toString());
    return data.tot > Date.now() ? data : null;
  } catch { return null; }
}

// Alleen ingelogde gebruikers met de juiste rol mogen verder.
// Niet ingelogd: naar de inlogpagina. Verkeerde rol: "geen toegang".
export function vereisRol(rol) {
  return (req, res, next) => {
    const gebruiker = leesInlog(req);
    if (!gebruiker) return res.redirect('/inloggen');
    req.gebruiker = gebruiker;
    res.set('Cache-Control', 'no-store'); // projectgegevens niet in de browsercache bewaren
    if (gebruiker.rol !== rol) return next('geen-toegang');
    next();
  };
}

// ---------- 4. Rate limiting ----------
// Maximaal een aantal pogingen per IP-adres in een bepaalde tijd. Beschermt tegen spam,
// het raden van wachtwoorden en hoge AI-kosten.
const pogingen = new Map();

export function teVaak(soort, ip, max, minuten) {
  const sleutel = `${soort}:${ip}`;
  const grens = Date.now() - minuten * 60_000;
  const lijst = (pogingen.get(sleutel) ?? []).filter((t) => t > grens);
  pogingen.set(sleutel, lijst);
  return lijst.length >= max;
}

export function telPoging(soort, ip) {
  const sleutel = `${soort}:${ip}`;
  pogingen.set(sleutel, [...(pogingen.get(sleutel) ?? []), Date.now()]);
}

// Oude pogingen af en toe opruimen.
setInterval(() => {
  const grens = Date.now() - 60 * 60_000;
  for (const [sleutel, lijst] of pogingen) {
    const nieuw = lijst.filter((t) => t > grens);
    if (nieuw.length) pogingen.set(sleutel, nieuw); else pogingen.delete(sleutel);
  }
}, 10 * 60_000).unref();
