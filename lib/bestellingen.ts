import 'server-only';
import { vraag } from './db';

export type Bestelling = {
  nummer: number; titel: string; aantal: number; bedrag: number; allergenen: string | null;
  ophaaldatum: string; begin: string; eind: string; ophaalcode: string; opgehaald_op: Date | null; voorbij: boolean;
  bedrijf: string; categorie: string; adres: string; stad: string;
};

// Altijd met gebruiker_id: je ziet alleen je eigen bestellingen. De inhoud blijft geheim.
const EIGEN = `
  select o.nummer, o.titel, o.aantal, o.bedrag, o.allergenen, o.ophaaldatum, o.ophaalcode, o.opgehaald_op,
    to_char(o.begintijd, 'HH24:MI') as begin, to_char(o.eindtijd, 'HH24:MI') as eind,
    o.ophaaldatum + o.eindtijd < now() at time zone 'Europe/Amsterdam' as voorbij,
    b.naam as bedrijf, b.categorie, b.adres, b.stad
  from bestellingen o join bedrijven b on b.id = o.bedrijf_id
  where o.gebruiker_id = $1`;

export const mijnBestellingen = (gebruiker: string) =>
  vraag<Bestelling>(`${EIGEN} order by o.opgehaald_op desc nulls first, o.ophaaldatum, o.begintijd, o.nummer`, [gebruiker]);

export async function mijnBestelling(gebruiker: string, nummer: number): Promise<Bestelling | undefined> {
  if (!Number.isInteger(nummer) || nummer < 1 || nummer > 2147483647) return;
  return (await vraag<Bestelling>(`${EIGEN} and o.nummer = $2`, [gebruiker, nummer]))[0];
}
