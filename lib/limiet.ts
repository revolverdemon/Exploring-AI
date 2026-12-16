import 'server-only';
import { transactie } from './db';
import { Melding } from './melding';

// Maatregel tegen misbruik en hoge kosten: een bedrijf mag de AI maximaal AI_LIMIET keer per AI_VENSTER_MINUTEN gebruiken.
// Elke aanvraag wordt in de database bijgehouden, zodat de limiet ook geldt na een herstart van de server.
export const AI_LIMIET = 6;
export const AI_VENSTER_MINUTEN = 10;

export async function telAIVerzoek(bedrijfId: number) {
  await transactie(async (c) => {
    // Eén aanvraag per bedrijf tegelijk tellen, zodat snel dubbelklikken de limiet niet omzeilt.
    await c.query('select pg_advisory_xact_lock(1, $1)', [bedrijfId]);
    await c.query(`delete from ai_verzoeken where bedrijf_id = $1 and tijd < now() - interval '1 day'`, [bedrijfId]);
    const { rows: [r] } = await c.query<{ aantal: number; wacht: number | null }>(
      `select count(*)::int as aantal, extract(epoch from min(tijd) + make_interval(mins => $2) - now()) as wacht
       from ai_verzoeken where bedrijf_id = $1 and tijd > now() - make_interval(mins => $2)`, [bedrijfId, AI_VENSTER_MINUTEN]);
    if (r.aantal >= AI_LIMIET) {
      const min = Math.max(1, Math.ceil(Number(r.wacht) / 60));
      throw new Melding(`Je hebt de AI in ${AI_VENSTER_MINUTEN} minuten al ${AI_LIMIET} keer gebruikt. Probeer het over ${min} ${min === 1 ? 'minuut' : 'minuten'} opnieuw.`);
    }
    await c.query('insert into ai_verzoeken (bedrijf_id) values ($1)', [bedrijfId]);
  });
}
