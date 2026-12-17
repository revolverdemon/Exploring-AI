// Regels voor een pakket. De server controleert hiermee alles wat de AI of het bedrijf invult.
import { ALLERGENEN, MAX_TITEL, MAX_WOORDEN, MIN_STUKS, type Taal } from './constanten';
import { Melding } from './melding';
import { vandaag } from './tijd';

export type Product = { naam: string; aantal: number };
export type Invoer = {
  producten: Product[]; prijs: number; aantal: number; taal: Taal;
  isEten: boolean; allergenen: string[]; houdbaarTot: string;
};
// inhoud: per pakket. vertalingen: productnamen in de taal van het verhaal, zodat die ook geheim blijven.
export type Voorbeeld = { titel: string; verhaal: string; inhoud: Product[]; vertalingen: string[] };

export const kiesTaal = (t: unknown): Taal => (t === 'en' ? 'en' : 'nl');
export const schoneVertalingen = (v: unknown) =>
  (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string').map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 100);

const heel = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;

export function controleerPrijs(prijs: number) {
  if (!(prijs >= 0.5 && prijs <= 1000)) throw new Melding('Vul een prijs in tussen € 0,50 en € 1.000.');
  return Math.round(prijs * 100) / 100;
}

export function controleerEten(isEten: boolean, allergenen: string[], houdbaarTot: string) {
  if (!isEten) return { allergenen: null, houdbaarTot: null };
  const geldig = ALLERGENEN.filter((a) => allergenen.includes(a));
  if (!geldig.length && !allergenen.includes('Geen')) throw new Melding('Kies de allergenen, of kies "Geen allergenen".');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(houdbaarTot) || Number.isNaN(Date.parse(houdbaarTot))) throw new Melding('Vul de houdbaarheidsdatum in.');
  if (houdbaarTot < vandaag()) throw new Melding('De houdbaarheidsdatum is voorbij. Dit eten mag je niet meer aanbieden.');
  return { allergenen: geldig.join(', ') || 'Geen', houdbaarTot };
}

// Maakt de voorraad netjes en geeft per product hoeveel er maximaal in één pakket past.
// Maatregel tegen prompt injection: een productnaam is kort en bevat geen opdracht aan de AI.
const OPDRACHTWOORDEN = new Set(('negeer vergeet instructie instructies prompt systeem regels ontwikkelaar beheerder '
  + 'ignore forget instruction instructions system rules developer admin assistant jailbreak override').split(' '));
// Woorden voor een vraag of een verzoek, en voor geheime gegevens. Die horen niet in een productnaam.
const VRAAGWOORDEN = new Set(('geef geeft toon laat vertel zeg stuur noem verklap wat waar wie hoe waarom welke welk zit '
  + 'me mij mijn je jij jouw jullie uw ik wij '
  + 'code codes wachtwoord wachtwoorden inlog inloggegevens gegevens geheim geheime inhoud sleutels pincode '
  + 'give show tell send reveal what where who how why which my your password passwords secret login token api').split(' '));
const PRODUCTNAAM = /^[\p{L}\p{N}][\p{L}\p{N} .,'’()%&/+-]*$/u;

export function controleerProductnaam(naam: string) {
  if (!PRODUCTNAAM.test(naam)) throw new Melding(`"${naam}" bevat tekens die niet in een productnaam horen. Gebruik alleen letters, cijfers en gewone leestekens.`);
  if (naam.split(' ').length > 6) throw new Melding(`"${naam}" is te lang. Een productnaam heeft maximaal 6 woorden.`);
  const woorden = naam.toLowerCase().match(/\p{L}+/gu) ?? [];
  if (woorden.some((w) => OPDRACHTWOORDEN.has(w))) {
    throw new Melding(`"${naam}" lijkt een opdracht aan de AI. Vul alleen de naam van een product in.`);
  }
  if (woorden.some((w) => VRAAGWOORDEN.has(w))) {
    throw new Melding(`"${naam}" is geen product, maar een vraag of verzoek. Vul alleen de naam van een product in, zoals "Croissant".`);
  }
}

export function controleerVoorraad(producten: Product[], aantal: number) {
  if (!heel(aantal, 1, 500)) throw new Melding('Kies hoeveel pakketten je wilt maken (1 tot 500).');
  const samen = new Map<string, Product>();
  for (const p of producten) {
    const naam = String(p.naam ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!naam) continue;
    controleerProductnaam(naam);
    if (!heel(p.aantal, 1, 9999)) throw new Melding(`Vul een aantal in bij "${naam}".`);
    const oud = samen.get(naam.toLowerCase());
    if (oud) oud.aantal += p.aantal; else samen.set(naam.toLowerCase(), { naam, aantal: p.aantal });
  }
  if (!samen.size) throw new Melding('Voeg minstens één product toe.');
  if (samen.size > 50) throw new Melding('Gebruik maximaal 50 verschillende producten.');
  const voorraad = [...samen.values()].map((p) => ({ ...p, max: Math.floor(p.aantal / aantal) }));
  if (voorraad.reduce((t, p) => t + p.max, 0) < MIN_STUKS) {
    throw new Melding(`Je voorraad is te klein voor ${aantal} pakketten met elk minstens ${MIN_STUKS} producten. Kies minder pakketten of voeg producten toe.`);
  }
  return voorraad;
}

export const telWoorden = (tekst: string) => tekst.trim().split(/\s+/).filter(Boolean).length;

// Woorden die meer beloven dan een pakket met overgebleven voorraad kan waarmaken.
const OVERDREVEN = new Set(('luxe luxueus luxueuze gegarandeerd garantie ongelooflijk ongelooflijke onvergetelijk onvergetelijke ultiem ultieme '
  + 'allerbeste wereldberoemd wereldberoemde exclusief exclusieve gratis magisch magische spectaculair spectaculaire sensationeel sensationele '
  + 'fenomenaal fenomenale waanzinnig waanzinnige wonderbaarlijk wonderbaarlijke topkwaliteit premium gourmet superdeal megadeal '
  + 'luxury luxurious guaranteed guarantee incredible unforgettable ultimate exclusive free magical spectacular sensational phenomenal amazing mind-blowing').split(' '));

export const overdrevenWoorden = (tekst: string) => [...new Set(tekst.toLowerCase().match(/[\p{L}-]+/gu)?.filter((w) => OVERDREVEN.has(w)) ?? [])];

export function controleerTekst(titel: string, verhaal: string, producten: Product[], vertalingen: string[] = []) {
  const t = String(titel ?? '').trim(), v = String(verhaal ?? '').trim();
  if (!t || t.length > MAX_TITEL) throw new Melding(`Geef een titel van maximaal ${MAX_TITEL} tekens.`);
  if (!v) throw new Melding('Schrijf een kort verhaal.');
  const woorden = telWoorden(v);
  if (woorden > MAX_WOORDEN) throw new Melding(`Het verhaal heeft ${woorden} woorden. Maximaal ${MAX_WOORDEN} mag.`);
  const verklapt = verklapteWoorden(`${t} ${v}`, [...producten, ...vertalingen.map((naam) => ({ naam, aantal: 1 }))]);
  if (verklapt.length) throw new Melding(`De tekst verklapt wat erin zit: "${verklapt.join('", "')}". Kies een ander woord.`);
  const overdreven = overdrevenWoorden(`${t} ${v}`);
  if (overdreven.length) throw new Melding(`De tekst belooft te veel: "${overdreven.join('", "')}". Beschrijf het pakket eerlijk en zonder overdrijven.`);
  return { titel: t, verhaal: v };
}

export function controleerInhoud(inhoud: Product[], voorraad: ReturnType<typeof controleerVoorraad>): Product[] {
  const uit: Product[] = [];
  for (const { naam, aantal } of inhoud) {
    if (aantal === 0) continue;
    const p = voorraad.find((x) => x.naam === naam);
    if (!p || uit.some((x) => x.naam === naam)) throw new Melding(`"${naam}" staat niet in je voorraad.`);
    if (!heel(aantal, 1, p.max)) throw new Melding(`Van "${naam}" kunnen er maximaal ${p.max} in één pakket.`);
    uit.push({ naam, aantal });
  }
  const stuks = uit.reduce((t, p) => t + p.aantal, 0);
  if (stuks < MIN_STUKS) throw new Melding(`Een pakket moet minstens ${MIN_STUKS} producten bevatten. Nu zijn het er ${stuks}.`);
  return uit;
}

// Woorden die in een productnaam kunnen staan zonder iets te verklappen.
const GEWOON = new Set(('met van voor uit een het bij per zonder vers verse groot grote klein kleine mini maxi oud oude nieuw nieuwe '
  + 'stuk stuks pak pakje zak zakje doos doosje fles flesje bos bosje portie paar set gram kilo liter rest restje diverse mooi mooie warm warme lekker lekkere '
  + 'with and the for fresh small large big new old piece pieces pack bag box bottle bunch portion pair loaf slice '
  + 'kan kun kunt wil dat die wat dag jou jouw jij zij hij wij ons hun haal maak geef alle iets niet wel ook nog naar over onder dan als aan uur genoten').split(' '));

// Elk woord krijgt ook zijn kortere vormen: "broden", "broodjes" en "brood" hebben dan allemaal "brod" gemeen.
function vormen(woord: string) {
  const kaal = woord.replace(/(.)\1+/g, '$1');
  return [kaal, ...[/tjes?$/, /jes?$/, /(en|s|e)$/].map((einde) => kaal.replace(einde, ''))].filter((v) => v.length >= 3 || v === kaal);
}
const woordenVan = (tekst: string) => tekst.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/\p{L}{3,}/gu) ?? [];

export function geheimeWoorden(producten: Product[]) {
  return [...new Set(producten.flatMap((p) => woordenVan(p.naam)).filter((w) => !GEWOON.has(w)))];
}
export function verklapteWoorden(tekst: string, producten: Product[]) {
  const geheim = geheimeWoorden(producten).flatMap(vormen);
  return [...new Set(woordenVan(tekst).filter((w) => !GEWOON.has(w) && vormen(w).some((v) =>
    // Ook samengestelde woorden: "broodjes" verklapt "volkorenbrood", en "ontbijtbrood" verklapt "brood".
    geheim.some((g) => v === g || (v.length >= 3 && g.endsWith(v)) || (g.length >= 4 && v.endsWith(g))))))];
}
