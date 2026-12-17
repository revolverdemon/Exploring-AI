// Leest DATABASE_URL (de Session pooler-tekst van Supabase) en maakt de databaseverbinding.
import pg from 'pg';

// Datums als gewone tekst (2026-12-10) teruggeven, zonder tijdzone-omrekening.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, Number); // numeric
pg.types.setTypeParser(20, Number); // bigint

export function instellingen() {
  const tekst = process.env.DATABASE_URL;
  if (!tekst) throw new Error('DATABASE_URL ontbreekt. Zie Supabase > Connect > Session pooler.');
  // Zelf uit elkaar halen, zodat blokhaken, spaties en leestekens bij het wachtwoord geen kwaad kunnen.
  const [, user, ruw, host, port, database] =
    tekst.trim().match(/^postgres(?:ql)?:\/\/([^:]+):(.*)@([^:/@]+)(?::(\d+))?\/([^?]+)/) ?? [];
  if (!host) throw new Error('DATABASE_URL klopt niet. Kopieer de tekst opnieuw uit Supabase > Connect > Session pooler.');
  const schoon = ruw.trim().replace(/^\[(.*)\]$/, '$1').trim();
  const password = /%[0-9a-f]{2}/i.test(schoon) ? decodeURIComponent(schoon) : schoon;
  if (/^your-.*password$/i.test(password)) throw new Error(`Vervang [${password}] in DATABASE_URL door je eigen databasewachtwoord.`);
  return { user, password, host, port: Number(port ?? 5432), database };
}

export function maakPool() {
  const i = instellingen();
  // Verbindingen 5 minuten openhouden: een nieuwe verbinding met Supabase opzetten kost elke keer tijd.
  const pool = new pg.Pool({ ...i, max: 5, idleTimeoutMillis: 300_000, keepAlive: true, ssl: i.host === 'localhost' ? false : { rejectUnauthorized: false } });
  pool.on('error', (e) => console.error('Database:', e.message));
  return pool;
}

// Het adres van het Supabase-project staat al in DATABASE_URL: postgres.<project>.
export function supabaseAdres() {
  if (process.env.SUPABASE_URL) return process.env.SUPABASE_URL;
  const project = instellingen().user.split('.')[1];
  if (!project) throw new Error('Vul SUPABASE_URL in. Zie Supabase > Settings > API Keys.');
  return `https://${project}.supabase.co`;
}
