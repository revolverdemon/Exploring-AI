import express from 'express';
import pg from 'pg';
import { setTimeout as wacht } from 'node:timers/promises';

const { DATABASE_URL, PORT = 3000 } = process.env;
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

// Supabase kan een nieuw wachtwoord nog enkele minuten weigeren. Probeer het daarom een paar keer.
for (let poging = 1; ; poging++) {
  try { await db.query('select 1'); break; } catch (e) {
    console.error(`Database, poging ${poging} van 8: ${e.message}`);
    if (e.code === '28P01') console.error(`Gebruiker ${user}, wachtwoord van ${password.length} tekens. Net gewijzigd? Wacht dan even.`);
    if (poging === 8) process.exit(1);
    await wacht(30_000);
  }
}
console.log('Verbonden met Supabase');

const app = express();
app.get('/', (req, res) => res.type('text').send('Hier komt de nieuwe site.'));
app.listen(PORT, () => console.log(`Draait op poort ${PORT}`));
