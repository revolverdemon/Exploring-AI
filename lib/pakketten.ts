import 'server-only';
import { vraag } from './db';

export type Tijd = { id: number; datum: string; begin: string; eind: string };
export type Pakket = {
  id: number; titel: string; verhaal: string; taal: 'nl' | 'en'; prijs: number; aantal: number; allergenen: string | null; houdbaar_tot: string | null;
  bedrijf: string; categorie: string; uitleg: string; stad: string; adres: string; tijden: Tijd[];
};

// Wat een klant mag zien. De geheime inhoud wordt hier bewust nooit opgehaald.
const OPENBAAR = `
  select p.id, p.titel, p.verhaal, p.taal, p.prijs, p.aantal, p.allergenen, p.houdbaar_tot,
    b.naam as bedrijf, b.categorie, b.uitleg, b.stad, b.adres, t.tijden
  from verrassingspakketten p
  join bedrijven b on b.id = p.bedrijf_id
  cross join lateral (
    select coalesce(json_agg(json_build_object('id', v.id, 'datum', v.datum, 'begin', v.begin, 'eind', v.eind) order by v.datum, v.begin), '[]') as tijden
    from vrije_tijdsloten v
    where v.bedrijf_id = b.id and v.vrij > 0 and (p.houdbaar_tot is null or v.datum <= p.houdbaar_tot)
  ) t
  where not p.gepauzeerd and p.aantal > 0
    and (p.houdbaar_tot is null or p.houdbaar_tot >= (now() at time zone 'Europe/Amsterdam')::date)`;

export const pakkettenInStad = (stad: string) =>
  vraag<Pakket>(`${OPENBAAR} and b.stad = $1 order by (t.tijden::text = '[]'), p.aangemaakt desc, p.id desc`, [stad]);

export async function haalPakket(id: number): Promise<Pakket | undefined> {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return;
  return (await vraag<Pakket>(`${OPENBAAR} and p.id = $1`, [id]))[0];
}
