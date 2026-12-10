const ZONE = 'Europe/Amsterdam';
export const vandaag = () => new Date().toLocaleDateString('sv-SE', { timeZone: ZONE });

const plusDagen = (datum: string, n: number) => new Date(Date.parse(`${datum}T12:00Z`) + n * 864e5).toISOString().slice(0, 10);

export function dagNaam(datum: string) {
  if (datum === vandaag()) return 'vandaag';
  if (datum === plusDagen(vandaag(), 1)) return 'morgen';
  return new Date(`${datum}T12:00Z`).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export const langeDatum = (datum: string) =>
  new Date(`${datum}T12:00Z`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export const tijdstip = (t: Date) => t.toLocaleString('nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: ZONE });

export const euro = (bedrag: number) => bedrag.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });

export const hoofdletter = (s: string) => s[0].toUpperCase() + s.slice(1);
