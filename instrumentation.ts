// Draait één keer bij het starten van de server.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  // Render (gratis) zet de site na 15 minuten zonder bezoek in slaap; de eerste bezoeker wacht dan bijna een minuut.
  // Daarom vraagt de site elke 10 minuten zelf zijn homepagina op.
  const adres = process.env.RENDER_EXTERNAL_URL;
  if (adres) setInterval(() => { fetch(adres).catch(() => {}); }, 10 * 60 * 1000).unref();
  // Alvast verbinding maken met de database, zodat de eerste bezoeker daar niet op hoeft te wachten.
  if (process.env.DATABASE_URL) {
    const { maakPool } = await import('./db/verbinding.mjs');
    const pool = maakPool();
    pool.query('select 1').catch(() => {}).finally(() => pool.end());
  }
}
