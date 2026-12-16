// Verbinding met de database (PostgreSQL op Render of Supabase) en het klaarzetten van tabellen en voorbeelddata.
import { readFileSync } from 'node:fs';
import { setTimeout as wacht } from 'node:timers/promises';
import pg from 'pg';
import { maakHash } from '../beveiliging.js';

pg.types.setTypeParser(1082, (v) => v); // datums als tekst: 2026-12-17
pg.types.setTypeParser(20, Number);     // count(*) als getal

// DATABASE_URL: op Render vult de Blueprint (render.yaml) hem zelf in. Bij Supabase: Connect > Session pooler.
function instellingen() {
  const tekst = process.env.DATABASE_URL;
  if (!tekst) throw new Error('DATABASE_URL ontbreekt. Op Render vult de Blueprint hem zelf in.');
  // Zelf uit elkaar halen, zodat leestekens in het wachtwoord geen kwaad kunnen.
  const [, user, ruw, host, port, database] =
    tekst.trim().match(/^postgres(?:ql)?:\/\/([^:]+):(.*)@([^:/@]+)(?::(\d+))?\/([^?]+)/) ?? [];
  if (!host) throw new Error('DATABASE_URL klopt niet. Kopieer de tekst opnieuw uit Supabase > Connect > Session pooler.');
  const schoon = ruw.trim().replace(/^\[(.*)\]$/, '$1').trim();
  const password = /%[0-9a-f]{2}/i.test(schoon) ? decodeURIComponent(schoon) : schoon;
  return { user, password, host, port: Number(port ?? 5432), database };
}

let pool;
function verbinding() {
  if (!pool) {
    const i = instellingen();
    // Interne Render-database (host zonder punt) en localhost: zonder SSL. Anders (Supabase e.d.) met SSL.
    const zonderSsl = ['localhost', '127.0.0.1'].includes(i.host) || !i.host.includes('.');
    pool = new pg.Pool({ ...i, max: 5, ssl: zonderSsl ? false : { rejectUnauthorized: false } });
    pool.on('error', (e) => console.error('Database:', e.message));
  }
  return pool;
}

// Elke query gebruikt $1, $2 ... voor waarden. Zo kan invoer van gebruikers nooit SQL worden (geen SQL-injectie).
export async function vraag(sql, waarden = []) {
  return (await verbinding().query(sql, waarden)).rows;
}

export async function log(wie, actie, projectId = null) {
  await vraag('insert into logboek (wie, actie, project_id) values ($1, $2, $3)', [wie, actie, projectId]);
}

// Draait bij elke start.
export async function zetKlaar() {
  for (let poging = 1; ; poging++) {
    try { await vraag('select 1'); break; } catch (e) {
      console.error(`Database, poging ${poging} van 6: ${e.message}`);
      if (poging === 6) throw e;
      await wacht(20_000);
    }
  }
  await vraag(readFileSync(new URL('./tabellen.sql', import.meta.url), 'utf8'));
  // Een AI-analyse die bezig was toen de server stopte, opnieuw laten doen.
  await vraag("update updates set ai_status = 'wacht' where ai_status = 'bezig'");
  await zetAccountsKlaar();
  await zetVoorbeeldProjectenKlaar();
  console.log('Database staat klaar.');
}

// Voorbeeldaccounts. Iedereen krijgt hetzelfde wachtwoord uit DEMO_WACHTWOORD (of MEDEWERKER_WACHTWOORD).
export const ACCOUNTS = [
  { email: 'sanne@bespark.example', naam: 'Sanne (projectmanager)', rol: 'projectmanager' },
  { email: 'youssef@bespark.example', naam: 'Youssef (projectmanager)', rol: 'projectmanager' },
  { email: 'mt@bespark.example', naam: 'Directie (MT)', rol: 'management' },
];

async function zetAccountsKlaar() {
  const wachtwoord = process.env.DEMO_WACHTWOORD || process.env.MEDEWERKER_WACHTWOORD;
  if (!wachtwoord || wachtwoord.length < 8) {
    console.warn('LET OP: zet DEMO_WACHTWOORD (minstens 8 tekens) op de server, anders kan niemand inloggen.');
  }
  for (const a of ACCOUNTS) {
    // Zonder wachtwoord krijgt het account een onbruikbare hash: bestaan wel, inloggen niet.
    const hash = wachtwoord && wachtwoord.length >= 8 ? await maakHash(wachtwoord) : 'geen';
    await vraag(
      `insert into gebruikers (email, naam, rol, wachtwoord_hash) values ($1, $2, $3, $4)
       on conflict (email) do update set wachtwoord_hash = excluded.wachtwoord_hash`,
      [a.email, a.naam, a.rol, hash]);
  }
}

// VOORBEELD: verzonnen projecten en updates, alleen om het prototype te laten zien.
const VOORBEELDEN = [
  {
    naam: 'Renovatie kantoorpand Keizersgracht', locatie: 'Amsterdam Centrum', fase: 'Uitvoering', pm: 'sanne@bespark.example', oplevering: '2027-03-15',
    update: 'Deze week is de sloop van de tweede verdieping klaar. De elektricien kon pas dinsdag beginnen omdat materiaal te laat werd geleverd, daardoor lopen we ongeveer een week achter. Budget is nog binnen de raming. Risico: als de kozijnen niet op 8 januari geleverd worden, schuift de oplevering op. Volgende week: leidingwerk afronden en de levering van de kozijnen bevestigen bij de leverancier.',
  },
  {
    naam: 'Verbouwing horecapand De Pijp', locatie: 'Amsterdam Zuid', fase: 'Uitvoering', pm: 'sanne@bespark.example', oplevering: '2027-01-30',
    update: 'Bij het openbreken van de vloer bleek de fundering in de keuken slechter dan verwacht. De constructeur komt donderdag kijken. Herstel kost waarschijnlijk 12.000 tot 15.000 euro extra en dat zit niet in het budget. De opdrachtgever weet het nog niet. Het werk in de keuken ligt stil tot er een besluit is.',
  },
  {
    naam: 'Herinrichting showroom Zuidas', locatie: 'Amsterdam Zuidas', fase: 'Oplevering', pm: 'sanne@bespark.example', oplevering: '2026-12-18',
    update: 'Alles ligt op schema. Het schilderwerk is klaar en de vloer is gelegd. Vrijdag doen we de opleverronde met de opdrachtgever. Nog drie kleine punten: twee plinten en een deurdranger. Geen bijzonderheden in het budget.',
  },
  {
    naam: 'Nieuwbouw woning Buiksloterham', locatie: 'Amsterdam Noord', fase: 'Voorbereiding', pm: 'youssef@bespark.example', oplevering: '2027-09-01',
    update: 'De omgevingsvergunning is binnen. De aanbesteding van het ruwbouwpakket loopt: we hebben twee offertes ontvangen en wachten op de derde. De planning is nog goed, de start van de bouw blijft eind februari.',
  },
  {
    naam: 'Uitbouw en keuken Oost', locatie: 'Amsterdam Oost', fase: 'Ontwerp', pm: 'youssef@bespark.example', oplevering: '2027-05-01',
    update: 'De klant twijfelt nog tussen twee ontwerpen voor de uitbouw. Het tweede gesprek staat volgende week. Er is nog geen prijsopgave gemaakt. Als de keuze niet voor half januari valt, schuift de vergunningaanvraag op.',
  },
];

async function zetVoorbeeldProjectenKlaar() {
  const [{ aantal }] = await vraag('select count(*) as aantal from projecten');
  if (aantal) return;
  for (const p of VOORBEELDEN) {
    const [pm] = await vraag('select id from gebruikers where email = $1', [p.pm]);
    const [project] = await vraag(
      'insert into projecten (naam, locatie, fase, projectmanager_id, opleverdatum) values ($1, $2, $3, $4, $5) returning id',
      [p.naam, p.locatie, p.fase, pm.id, p.oplevering]);
    await vraag('insert into updates (project_id, auteur_id, tekst) values ($1, $2, $3)', [project.id, pm.id, p.update]);
  }
  await log('systeem', `${VOORBEELDEN.length} voorbeeldprojecten met een eerste update toegevoegd`);
}
