'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { maakPakketMetAI } from '@/lib/ai';
import { ALTIJD_ETEN } from '@/lib/constanten';
import { controleerEten, controleerInhoud, controleerPrijs, controleerTekst, controleerVoorraad, kiesTaal, schoneVertalingen, type Invoer, type Product, type Voorbeeld } from '@/lib/controle';
import { vraag } from '@/lib/db';
import { Melding, metMelding, type Status } from '@/lib/melding';
import { telAIVerzoek } from '@/lib/limiet';
import { eisBedrijf } from '@/lib/sessie';

// Elke actie controleert wie er is ingelogd en werkt alleen met pakketten en tijdsloten van dat bedrijf.

export async function maakVoorbeeld(invoer: Invoer, vorigeTitel?: string): Promise<{ fout?: string; voorbeeld?: Voorbeeld }> {
  const bedrijf = await eisBedrijf();
  let voorbeeld: Voorbeeld | undefined;
  const { fout } = await metMelding(async () => {
    controleerPrijs(invoer.prijs);
    controleerEten(invoer.isEten || ALTIJD_ETEN.includes(bedrijf.categorie), invoer.allergenen, invoer.houdbaarTot);
    controleerVoorraad(invoer.producten, invoer.aantal); // ook de productnamen, vóór er iets naar de AI gaat
    await telAIVerzoek(bedrijf.id);
    voorbeeld = await maakPakketMetAI(bedrijf, invoer, vorigeTitel);
  });
  return { fout, voorbeeld };
}

export async function plaatsPakket(invoer: Invoer, voorbeeld: Voorbeeld): Promise<Status> {
  const bedrijf = await eisBedrijf();
  const status = await metMelding(async () => {
    const isEten = invoer.isEten || ALTIJD_ETEN.includes(bedrijf.categorie);
    const prijs = controleerPrijs(invoer.prijs);
    const { allergenen, houdbaarTot } = controleerEten(isEten, invoer.allergenen, invoer.houdbaarTot);
    const voorraad = controleerVoorraad(invoer.producten, invoer.aantal);
    const inhoud = controleerInhoud(voorbeeld.inhoud, voorraad);
    const vertalingen = schoneVertalingen(voorbeeld.vertalingen);
    const { titel, verhaal } = controleerTekst(voorbeeld.titel, voorbeeld.verhaal, voorraad, vertalingen);
    await vraag(
      `insert into verrassingspakketten (bedrijf_id, titel, verhaal, prijs, aantal, is_eten, allergenen, houdbaar_tot, inhoud, taal, vertalingen)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [bedrijf.id, titel, verhaal, prijs, invoer.aantal, isEten, allergenen, houdbaarTot, JSON.stringify(inhoud), kiesTaal(invoer.taal), JSON.stringify(vertalingen)]);
  });
  if (status.fout) return status;
  redirect('/winkel?geplaatst=1');
}

export async function pasPakketAan(id: number, _: Status, f: FormData): Promise<Status> {
  const bedrijf = await eisBedrijf();
  const status = await metMelding(async () => {
    const [p] = await vraag<{ is_eten: boolean; inhoud: Product[]; vertalingen: string[] }>(
      'select is_eten, inhoud, vertalingen from verrassingspakketten where id = $1 and bedrijf_id = $2', [id, bedrijf.id]);
    if (!p) throw new Melding('Dit pakket bestaat niet meer.');
    const { titel, verhaal } = controleerTekst(String(f.get('titel')), String(f.get('verhaal')), p.inhoud, p.vertalingen);
    const prijs = controleerPrijs(Number(f.get('prijs')));
    const aantal = Number(f.get('aantal')), was = Number(f.get('was'));
    if (!Number.isInteger(aantal) || !Number.isInteger(was) || aantal < 0 || aantal > 500) throw new Melding('Vul een aantal in van 0 tot 500.');
    const { allergenen, houdbaarTot } = controleerEten(p.is_eten, f.getAll('allergenen').map(String), String(f.get('houdbaarTot') ?? ''));
    // Alleen het verschil verwerken: wat intussen is verkocht, blijft verkocht.
    await vraag(
      `update verrassingspakketten set titel = $3, verhaal = $4, prijs = $5, aantal = greatest(0, aantal + $6), allergenen = $7, houdbaar_tot = $8
       where id = $1 and bedrijf_id = $2`, [id, bedrijf.id, titel, verhaal, prijs, aantal - was, allergenen, houdbaarTot]);
  });
  if (status.fout) {
    const waarden = Object.fromEntries(['titel', 'verhaal', 'prijs', 'aantal', 'houdbaarTot'].map((n) => [n, String(f.get(n) ?? '')]));
    return { ...status, waarden: { ...waarden, allergenen: f.getAll('allergenen').join(', ') } };
  }
  redirect('/winkel');
}

export async function wisselPauze(id: number) {
  const bedrijf = await eisBedrijf();
  await vraag('update verrassingspakketten set gepauzeerd = not gepauzeerd where id = $1 and bedrijf_id = $2', [id, bedrijf.id]);
  revalidatePath('/winkel');
}

export async function verwijderPakket(id: number) {
  const bedrijf = await eisBedrijf();
  await vraag('delete from verrassingspakketten where id = $1 and bedrijf_id = $2', [id, bedrijf.id]);
  revalidatePath('/winkel');
}

export async function voegTijdslotToe(_: Status, f: FormData): Promise<Status> {
  const bedrijf = await eisBedrijf();
  const dagen = f.getAll('dag').map(Number).filter((d) => d >= 1 && d <= 7);
  const begin = String(f.get('begin')), eind = String(f.get('eind')), max = Number(f.get('max'));
  const status = await metMelding(async () => {
    if (!dagen.length) throw new Melding('Kies minstens één dag.');
    if (![begin, eind].every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) throw new Melding('Vul een begintijd en eindtijd in.');
    if (eind <= begin) throw new Melding('De eindtijd moet later zijn dan de begintijd.');
    if (!Number.isInteger(max) || max < 1 || max > 500) throw new Melding('Vul een maximum in van 1 tot 500 bestellingen.');
    await vraag(
      `insert into tijdsloten (bedrijf_id, dag, begintijd, eindtijd, max_bestellingen)
       select $1, unnest($2::int[]), $3, $4, $5
       on conflict (bedrijf_id, dag, begintijd, eindtijd) do update set max_bestellingen = excluded.max_bestellingen`,
      [bedrijf.id, [...new Set(dagen)], begin, eind, max]);
  });
  if (status.fout) return { ...status, waarden: { dagen: dagen.join(), begin, eind, max: String(max || '') } };
  revalidatePath('/winkel');
  return {};
}

export async function verwijderTijdslot(id: number) {
  const bedrijf = await eisBedrijf();
  await vraag('delete from tijdsloten where id = $1 and bedrijf_id = $2', [id, bedrijf.id]);
  revalidatePath('/winkel');
}
