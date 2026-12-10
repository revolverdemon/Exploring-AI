'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { vraag } from '@/lib/db';
import { CATEGORIEEN, STEDEN } from '@/lib/constanten';
import { Melding, metMelding, type Status } from '@/lib/melding';
import { haalAccount } from '@/lib/sessie';
import { supabase, supabaseBeheer } from '@/lib/supabase';

const lees = (f: FormData, naam: string, max = 100) => String(f.get(naam) ?? '').trim().slice(0, max);
// Alleen terug naar een pagina op onze eigen site.
const veiligPad = (pad: string) => (/^\/(?![/\\])/.test(pad) ? pad : '');

export async function registreren(_: Status, f: FormData): Promise<Status> {
  const bedrijf = lees(f, 'soort') === 'bedrijf';
  const v = {
    naam: lees(f, 'naam'), email: lees(f, 'email', 200).toLowerCase(), stad: lees(f, 'stad'),
    uitleg: lees(f, 'uitleg', 300), adres: lees(f, 'adres'), categorie: lees(f, 'categorie'),
  };
  const wachtwoord = String(f.get('wachtwoord') ?? '');

  const status = await metMelding(async () => {
    if (!v.naam) throw new Melding(bedrijf ? 'Vul je bedrijfsnaam in.' : 'Vul je naam in.');
    if (!/^\S+@\S+\.\S+$/.test(v.email)) throw new Melding('Vul een geldig e-mailadres in.');
    if (wachtwoord.length < 8) throw new Melding('Kies een wachtwoord van minstens 8 tekens.');
    if (!STEDEN.includes(v.stad)) throw new Melding('Kies een stad uit de lijst.');
    if (bedrijf && !v.uitleg) throw new Melding('Vertel kort iets over je bedrijf.');
    if (bedrijf && !v.adres) throw new Melding('Vul het adres van je winkel in.');
    if (bedrijf && !CATEGORIEEN.includes(v.categorie)) throw new Melding('Kies een categorie uit de lijst.');

    const beheer = supabaseBeheer();
    const { data, error } = await beheer.auth.admin.createUser({ email: v.email, password: wachtwoord, email_confirm: true });
    if (error?.code === 'email_exists') throw new Melding('Er is al een account met dit e-mailadres. Log in.');
    if (error?.code === 'weak_password') throw new Melding('Dit wachtwoord is te makkelijk. Gebruik ook cijfers en hoofdletters.');
    if (error?.code === 'validation_failed') throw new Melding('Vul een geldig e-mailadres in.');
    if (error) { console.error('Registreren:', error.message); throw new Melding('Je account maken lukte niet. Probeer het later opnieuw.'); }

    const id = data.user.id;
    try {
      if (bedrijf) {
        await vraag('insert into bedrijven (eigenaar, naam, uitleg, stad, adres, categorie) values ($1,$2,$3,$4,$5,$6)',
          [id, v.naam, v.uitleg, v.stad, v.adres, v.categorie]);
      } else {
        await vraag('insert into gebruikers (id, naam, stad) values ($1,$2,$3)', [id, v.naam, v.stad]);
      }
    } catch (e) {
      await beheer.auth.admin.deleteUser(id); // geen half account achterlaten
      throw e;
    }
    const { error: inlogfout } = await (await supabase()).auth.signInWithPassword({ email: v.email, password: wachtwoord });
    if (inlogfout) throw new Melding('Je account is gemaakt. Log nu in met je e-mailadres en wachtwoord.');
  });
  if (status.fout) return { ...status, waarden: v };
  redirect(bedrijf ? '/winkel' : veiligPad(lees(f, 'terug', 300)) || '/');
}

export async function inloggen(_: Status, f: FormData): Promise<Status> {
  const email = lees(f, 'email', 200).toLowerCase();
  const status = await metMelding(async () => {
    const { error } = await (await supabase()).auth.signInWithPassword({ email, password: String(f.get('wachtwoord') ?? '') });
    if (error?.code === 'invalid_credentials' || error?.code === 'validation_failed') throw new Melding('E-mailadres of wachtwoord klopt niet.');
    if (error?.status === 429) throw new Melding('Te vaak geprobeerd. Wacht een paar minuten.');
    if (error) { console.error('Inloggen:', error.message); throw new Melding('Inloggen lukt nu niet. Probeer het later opnieuw.'); }
  });
  if (status.fout) return { ...status, waarden: { email } };
  redirect(veiligPad(lees(f, 'terug', 300)) || '/');
}

export async function uitloggen() {
  await (await supabase()).auth.signOut({ scope: 'local' });
  redirect('/');
}

export async function kiesStad(stad: string) {
  if (!STEDEN.includes(stad)) return;
  (await cookies()).set('stad', stad, { httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
  const account = await haalAccount();
  if (account?.soort === 'gebruiker') await vraag('update gebruikers set stad = $1 where id = $2', [stad, account.id]);
  revalidatePath('/');
}
