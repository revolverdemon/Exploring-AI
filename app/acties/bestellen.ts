'use server';
import { randomInt } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { transactie, vraag } from '@/lib/db';
import { demoBetaling } from '@/lib/demobetaling';
import { Melding, metMelding, type Status } from '@/lib/melding';
import { eisGebruiker, haalAccount } from '@/lib/sessie';

const TEKENS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // zonder I, O, 0 en 1: die lijken op elkaar
const nieuweCode = () => Array.from({ length: 6 }, () => TEKENS[randomInt(TEKENS.length)]).join('');

export async function betaal(_: Status, f: FormData): Promise<Status> {
  const account = await haalAccount();
  let nummer = 0;

  const status = await metMelding(async () => {
    if (account?.soort !== 'gebruiker') throw new Melding('Log eerst in als gebruiker.');
    const [pakketId, aantal, slotId, bedrag] = ['pakket', 'aantal', 'slot', 'bedrag'].map((n) => Number(f.get(n)));
    const datum = String(f.get('datum')), betaalId = String(f.get('betaalId'));
    if (![pakketId, aantal, slotId].every((n) => Number.isInteger(n) && n > 0 && n < 2147483647) || !/^[0-9a-f-]{36}$/.test(betaalId) || !/^20\d\d-\d\d-\d\d$/.test(datum)) {
      throw new Melding('Er ging iets mis met je keuze. Begin opnieuw bij het pakket.');
    }

    nummer = await transactie(async (c) => {
      // Zet het pakket vast. Wie tegelijk betaalt, wacht hier even op zijn beurt.
      const { rows: [p] } = await c.query(
        `select p.*, p.houdbaar_tot < $2::date as te_laat from verrassingspakketten p where p.id = $1 for update`, [pakketId, datum]);

      const { rows: [eerder] } = await c.query('select nummer from bestellingen where betaal_id = $1 and gebruiker_id = $2', [betaalId, account.id]);
      if (eerder) return eerder.nummer; // twee keer geklikt: dezelfde bestelling

      if (!p || p.gepauzeerd) throw new Melding('Dit pakket is niet meer te koop. Je hebt niets betaald.');
      if (p.aantal < aantal) throw new Melding(p.aantal ? `Er zijn nog maar ${p.aantal} pakketten. Je hebt niets betaald.` : 'Dit pakket is net uitverkocht. Je hebt niets betaald.');
      if (Math.round(p.prijs * aantal * 100) !== Math.round(bedrag * 100)) throw new Melding('De prijs is net veranderd. Ga terug en bekijk het pakket opnieuw.');

      // Ook het tijdslot vastzetten, zodat er nooit te veel bestellingen in komen.
      await c.query('select 1 from tijdsloten where id = $1 for update', [slotId]);
      const { rows: [slot] } = await c.query(
        'select begin, eind, vrij from vrije_tijdsloten where id = $1 and bedrijf_id = $2 and datum = $3', [slotId, p.bedrijf_id, datum]);
      if (!slot || p.te_laat) throw new Melding('Dit tijdslot kan niet meer. Ga terug en kies een ander tijdslot.');
      if (slot.vrij < 1) throw new Melding('Dit tijdslot is net vol. Ga terug en kies een ander tijdslot.');

      if (!demoBetaling(String(f.get('kaart')))) throw new Melding('De betaling is geweigerd. Je bestelling is niet geplaatst. Kies een andere testkaart.');

      // Pas nu is de bestelling definitief en gaat de voorraad omlaag.
      await c.query('update verrassingspakketten set aantal = aantal - $2 where id = $1', [pakketId, aantal]);
      const { rows: [nieuw] } = await c.query(
        `insert into bestellingen (betaal_id, gebruiker_id, bedrijf_id, pakket_id, tijdslot_id, titel, aantal, bedrag, allergenen, inhoud, ophaaldatum, begintijd, eindtijd, ophaalcode)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) returning nummer`,
        [betaalId, account.id, p.bedrijf_id, pakketId, slotId, p.titel, aantal, bedrag, p.allergenen, JSON.stringify(p.inhoud), datum, slot.begin, slot.eind, nieuweCode()]);
      return nieuw.nummer;
    });
  });
  if (status.fout) return status;
  redirect(`/bevestiging/${nummer}`);
}

export async function markeerOpgehaald(nummer: number) {
  const account = await eisGebruiker('/bestellingen');
  await vraag('update bestellingen set opgehaald_op = now() where nummer = $1 and gebruiker_id = $2 and opgehaald_op is null', [nummer, account.id]);
  revalidatePath('/bestellingen');
  redirect('/bestellingen?opgehaald=1');
}
