// Draait bij elke start: maakt de tabellen, zet de voorbeelddata klaar en controleert de sleutels.
import { readFileSync } from 'node:fs';
import { setTimeout as wacht } from 'node:timers/promises';
import { createClient } from '@supabase/supabase-js';
import { instellingen, maakPool, supabaseAdres } from './verbinding.mjs';
import { voorbeeldbedrijven, voorbeeldgebruiker } from './voorbeelddata.mjs';

const { SUPABASE_SECRET_KEY, GEMINI_API_KEY, MISTRAL_API_KEY, DEMO_WACHTWOORD } = process.env;
const db = maakPool();

// Supabase kan een nieuw wachtwoord nog enkele minuten weigeren. Probeer het daarom een paar keer.
for (let poging = 1; ; poging++) {
  try { await db.query('select 1'); break; } catch (e) {
    console.error(`Database, poging ${poging} van 8: ${e.message}`);
    if (e.code === '28P01') {
      const { user, password } = instellingen();
      console.error(`Gebruiker ${user}, wachtwoord van ${password.length} tekens. Net gewijzigd? Wacht dan even.`);
    }
    if (poging === 8) process.exit(1);
    await wacht(30_000);
  }
}

await db.query(readFileSync(new URL('./tabellen.sql', import.meta.url), 'utf8'));
await zetVoorbeelddataKlaar();
if (DEMO_WACHTWOORD && SUPABASE_SECRET_KEY) await maakVoorbeeldaccounts();
await db.end();

console.log('Verbonden met Supabase, tabellen staan klaar.');
if (!SUPABASE_SECRET_KEY) console.warn('LET OP: SUPABASE_SECRET_KEY ontbreekt. Registreren en inloggen werken nog niet.');
if (!GEMINI_API_KEY && !MISTRAL_API_KEY) console.warn('LET OP: GEMINI_API_KEY ontbreekt. De AI-bot werkt nog niet.');
else console.log(`AI-bot gebruikt ${GEMINI_API_KEY ? 'Gemini' : 'Mistral'}.`);

async function zetVoorbeelddataKlaar() {
  for (const b of voorbeeldbedrijven) {
    // Bestaat het voorbeeldbedrijf al, dan krijgt het alleen de stad en categorie uit dit bestand.
    const { rows: [nieuw] } = await db.query(
      `insert into bedrijven (voorbeeld, naam, uitleg, stad, adres, categorie) values ($1,$2,$3,$4,$5,$6)
       on conflict (voorbeeld) do update set stad = excluded.stad, categorie = excluded.categorie
       returning id, xmax = 0 as nieuw`,
      [b.voorbeeld, b.naam, b.uitleg, b.stad, b.adres, b.categorie]);
    if (!nieuw.nieuw) {
      // Bestaande voorbeeldpakketten krijgen de inhoud uit dit bestand (minstens 3 producten).
      for (const p of b.pakketten) {
        await db.query('update verrassingspakketten set inhoud = $3 where bedrijf_id = $1 and titel = $2', [nieuw.id, p.titel, JSON.stringify(p.inhoud)]);
      }
      continue;
    }
    for (const [begin, eind] of b.tijden) {
      await db.query(
        `insert into tijdsloten (bedrijf_id, dag, begintijd, eindtijd, max_bestellingen)
         select $1, dag, $2, $3, 8 from generate_series(1, 7) dag`, [nieuw.id, begin, eind]);
    }
    for (const p of b.pakketten) {
      await db.query(
        `insert into verrassingspakketten (bedrijf_id, titel, verhaal, prijs, aantal, is_eten, allergenen, houdbaar_tot, inhoud)
         values ($1,$2,$3,$4,$5,$6,$7, case when $6 then current_date + 4 end, $8)`,
        [nieuw.id, p.titel, p.verhaal, p.prijs, p.aantal, Boolean(p.allergenen), p.allergenen ?? null, JSON.stringify(p.inhoud)]);
    }
  }
  // Houd alleen de voorbeelden vers, zodat de demo altijd iets laat zien.
  await db.query(
    `update verrassingspakketten set houdbaar_tot = current_date + 4
     where is_eten and houdbaar_tot < current_date + 2
       and bedrijf_id in (select id from bedrijven where voorbeeld is not null)`);
}

async function maakVoorbeeldaccounts() {
  const { auth } = createClient(supabaseAdres(), SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const maak = async (email) => {
    const { rows: [bestaand] } = await db.query('select id from auth.users where email = $1', [email]);
    if (bestaand) return bestaand.id;
    const { data, error } = await auth.admin.createUser({ email, password: DEMO_WACHTWOORD, email_confirm: true });
    if (error) throw error;
    return data.user.id;
  };
  try {
    for (const b of voorbeeldbedrijven) {
      const id = await maak(`${b.voorbeeld}@voorbeeld.example`);
      await db.query('update bedrijven set eigenaar = $1 where voorbeeld = $2 and eigenaar is null', [id, b.voorbeeld]);
    }
    const g = voorbeeldgebruiker;
    await db.query('insert into gebruikers (id, naam, stad) values ($1,$2,$3) on conflict do nothing', [await maak(g.email), g.naam, g.stad]);
    console.log('Voorbeeldaccounts staan klaar.');
  } catch (e) {
    console.error('Voorbeeldaccounts maken lukte niet:', e.message);
  }
}
