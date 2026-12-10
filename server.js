import express from 'express';
import pg from 'pg';
import { randomInt } from 'node:crypto';
import { setTimeout as wacht } from 'node:timers/promises';

const { DATABASE_URL, MISTRAL_API_KEY, PORT = 3000 } = process.env;
if (!DATABASE_URL) throw new Error('Stel DATABASE_URL in (Supabase > Connect > Session pooler).');

// Haal de tekst van Supabase uit elkaar, zodat blokhaken, spaties en leestekens bij het wachtwoord geen kwaad kunnen.
const [, user, ruw, host, port, database] =
  DATABASE_URL.trim().match(/^postgres(?:ql)?:\/\/([^:]+):(.*)@([^:/@]+)(?::(\d+))?\/([^?]+)/) ?? [];
if (!host) throw new Error('DATABASE_URL klopt niet. Kopieer de tekst opnieuw uit Supabase > Connect > Session pooler.');
const schoon = ruw.trim().replace(/^\[(.*)\]$/, '$1').trim();
const password = /%[0-9a-f]{2}/i.test(schoon) ? decodeURIComponent(schoon) : schoon;
if (/^your-.*password$/i.test(password)) throw new Error(`Vervang [${password}] in DATABASE_URL door je eigen databasewachtwoord.`);

const db = new pg.Pool({
  user, password, host, port: port ?? 5432, database,
  ssl: host === 'localhost' ? false : { rejectUnauthorized: false },
});
db.on('error', (e) => console.error('Database:', e.message));

const TABELLEN = `
  create table if not exists pakketten (
    id serial primary key,
    winkel text not null, plaats text not null,
    titel text not null, omschrijving text not null, categorie text not null,
    allergenen text not null, recept text not null,
    prijs numeric(6,2) not null check (prijs > 0),
    aantal int not null check (aantal >= 0),
    ophaaldag date not null, van time not null, tot time not null check (tot > van),
    houdbaar date not null check (houdbaar >= ophaaldag)
  );
  create table if not exists reserveringen (
    code text primary key,
    pakket_id int not null references pakketten,
    opgehaald boolean not null default false
  );
  alter table pakketten enable row level security;
  alter table reserveringen enable row level security;
`;

// Supabase kan een nieuw wachtwoord nog enkele minuten weigeren. Probeer het daarom een paar keer.
for (let poging = 1; ; poging++) {
  try { await db.query(TABELLEN); break; } catch (e) {
    console.error(`Database, poging ${poging} van 8: ${e.message}`);
    if (e.code === '28P01') console.error(`Gebruiker ${user}, wachtwoord van ${password.length} tekens. Net gewijzigd? Wacht dan even.`);
    if (poging === 8) process.exit(1);
    await wacht(30_000);
  }
}

// Wat de klant mag zien. Het recept verraadt de inhoud en staat er daarom niet bij.
const OPENBAAR = `p.id, p.winkel, p.plaats, p.titel, p.omschrijving, p.categorie, p.allergenen, p.prijs,
  p.aantal, p.ophaaldag::text, to_char(p.van, 'HH24:MI') as van, to_char(p.tot, 'HH24:MI') as tot`;
const NOG_OP_TE_HALEN = `ophaaldag + tot > now() at time zone 'Europe/Amsterdam'`;

const VRAAG = `Op de foto staat overgebleven voorraad van een winkel of restaurant.
Schrijf in het Nederlands een advertentie voor een verrassingspakket met deze voorraad.
Antwoord alleen met JSON in deze vorm:
{"producten": ["elk product dat je herkent"],
 "titel": "korte titel",
 "omschrijving": "maximaal twee zinnen",
 "categorie": "Brood en gebak" | "Maaltijd" | "Groente en fruit" | "Zuivel" | "Vlees en vis" | "Gemengd" | "Overig",
 "allergenen": ["elk allergeen dat in deze producten kan zitten"],
 "recept": "één kort receptidee met deze producten"}
Noem in de titel en omschrijving geen producten: de inhoud blijft een verrassing.
Kies allergenen uit: gluten, schaaldieren, ei, vis, pinda, soja, melk, noten, selderij, mosterd, sesam, sulfiet, lupine, weekdieren. Noem een allergeen ook bij twijfel.
Zie je geen voorraad, geef dan een lege lijst producten.`;

const app = express();
app.use(express.json({ limit: '3mb' }));
const fout = (res, tekst, status = 400) => res.status(status).json({ fout: tekst });

app.get('/', (req, res) => res.sendFile('index.html', { root: import.meta.dirname }));

// M1 + C1: van foto naar advertentie en recept. Er wordt hier niets opgeslagen.
app.post('/api/advertentie', async (req, res) => {
  if (!MISTRAL_API_KEY) return fout(res, 'De AI-sleutel (MISTRAL_API_KEY) ontbreekt op de server.', 503);
  if (!/^data:image\/jpeg;base64,/.test(req.body?.foto)) return fout(res, 'Kies een foto.');
  try {
    const r = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${MISTRAL_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'mistral-small-latest',
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: [
          { type: 'text', text: VRAAG },
          { type: 'image_url', image_url: req.body.foto },
        ] }],
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const ad = JSON.parse((await r.json()).choices[0].message.content);
    if (!ad.producten?.length) return fout(res, 'Geen voorraad herkend. Maak een duidelijkere foto.', 422);
    res.json(ad);
  } catch (e) {
    console.error('AI:', e.message);
    fout(res, 'De AI gaf geen bruikbaar antwoord. Probeer het opnieuw.', 502);
  }
});

// M2 + M3: alleen gecontroleerde en veilige voorraad komt online.
app.post('/api/pakketten', async (req, res) => {
  const p = req.body ?? {};
  const velden = ['winkel', 'plaats', 'titel', 'omschrijving', 'categorie', 'allergenen', 'recept',
    'prijs', 'aantal', 'ophaaldag', 'van', 'tot', 'houdbaar'];
  if (p.gecontroleerd !== true) return fout(res, 'Controleer eerst de tekst en de allergenen.');
  const leeg = velden.find((v) => !String(p[v] ?? '').trim());
  if (leeg) return fout(res, `Vul dit veld nog in: ${leeg}.`);
  if (!(p.aantal >= 1)) return fout(res, 'Zet minstens 1 pakket online.');
  if (p.tot <= p.van) return fout(res, 'De eindtijd moet na de begintijd liggen.');
  const nu = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Amsterdam' });
  if (`${p.ophaaldag} ${p.tot}` <= nu) return fout(res, 'De ophaaltijd is al voorbij.');
  if (p.houdbaar < p.ophaaldag) {
    return fout(res, 'Geweigerd: deze voorraad is op de ophaaldag over de houdbaarheidsdatum en niet meer veilig.');
  }
  await db.query(
    `insert into pakketten (${velden}) values (${velden.map((_, i) => `$${i + 1}`)})`,
    velden.map((v) => String(p[v]).trim()),
  );
  res.status(201).json({});
});

// M4: de lijst voor de klant.
app.get('/api/pakketten', async (req, res) => {
  const { rows } = await db.query(
    `select ${OPENBAAR} from pakketten p where ${NOG_OP_TE_HALEN} order by p.ophaaldag, p.van, p.id`);
  res.json(rows);
});

// M5: aantal omlaag en ophaalcode maken in één stap, zodat het laatste pakket nooit dubbel weggaat.
app.post('/api/pakketten/:id/reserveer', async (req, res) => {
  const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('');
  const { rowCount } = await db.query(
    `with p as (update pakketten set aantal = aantal - 1
                where id = $1 and aantal > 0 and ${NOG_OP_TE_HALEN} returning id)
     insert into reserveringen (code, pakket_id) select $2, id from p`, [req.params.id, code]);
  if (!rowCount) return fout(res, 'Dit pakket is op.', 409);
  res.status(201).json({ code });
});

// C1: de klant ziet het recept pas als het pakket is opgehaald.
app.get('/api/reserveringen', async (req, res) => {
  const { rows } = await db.query(
    `select r.code, r.opgehaald, case when r.opgehaald then p.recept end as recept, ${OPENBAAR}
     from reserveringen r join pakketten p on p.id = r.pakket_id
     where r.code = any($1) order by p.ophaaldag desc, p.id desc`, [String(req.query.codes ?? '').split(',')]);
  res.json(rows);
});

// De medewerker voert de ophaalcode in als de klant het pakket komt halen.
app.post('/api/reserveringen/:code/ophalen', async (req, res) => {
  const { rows } = await db.query(
    `update reserveringen r set opgehaald = true from pakketten p
     where r.code = $1 and not r.opgehaald and p.id = r.pakket_id returning p.titel, p.prijs`,
    [req.params.code.toUpperCase()]);
  if (!rows[0]) return fout(res, 'Deze code bestaat niet of is al gebruikt.', 404);
  res.json(rows[0]);
});

app.use((e, req, res, next) => {
  console.error(e.message);
  const ongeldig = /^2[23]/.test(e.code) || e.status < 500; // foute invoer volgens de database of Express
  fout(res, ongeldig ? 'Controleer de ingevulde gegevens.' : 'Er ging iets mis. Probeer het opnieuw.', ongeldig ? 400 : 500);
});

app.listen(PORT, () => console.log(`Draait op poort ${PORT}`));
