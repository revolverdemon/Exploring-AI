'use server';
import { createHmac } from 'node:crypto';
import { redirect } from 'next/navigation';
import { vraag } from '@/lib/db';
import { heeftSleutel, supabase, supabaseBeheer } from '@/lib/supabase';

const voorbeeldgebruiker = { email: 'gebruiker@voorbeeld.example', naam: 'Sam Voorbeeld', stad: 'Amsterdam' };

// Voor de docent: met één klik binnen als voorbeeldklant of als voorbeeldbedrijf (Bakkerij Zonnekorrel).
// Het wachtwoord van deze voorbeeldaccounts staat nergens in de browser; alleen de server kent het.
export async function demoInloggen(f: FormData) {
  const bedrijf = f.get('soort') === 'bedrijf';
  if (!heeftSleutel()) redirect('/inloggen?demo=fout');
  const email = bedrijf ? 'bakker@voorbeeld.example' : voorbeeldgebruiker.email;
  const wachtwoord = process.env.DEMO_WACHTWOORD
    || createHmac('sha256', process.env.SUPABASE_SECRET_KEY!).update(`demo:${email}`).digest('base64url');

  let gelukt = false;
  try {
    const auth = (await supabase()).auth;
    let { data, error } = await auth.signInWithPassword({ email, password: wachtwoord });
    if (error) {
      // Account bestaat nog niet, of heeft een ander wachtwoord: zet het goed en probeer opnieuw.
      const beheer = supabaseBeheer().auth.admin;
      const [bestaand] = await vraag<{ id: string }>('select id from auth.users where lower(email) = $1', [email]);
      const r = bestaand
        ? await beheer.updateUserById(bestaand.id, { password: wachtwoord })
        : await beheer.createUser({ email, password: wachtwoord, email_confirm: true });
      if (r.error) throw r.error;
      ({ data, error } = await auth.signInWithPassword({ email, password: wachtwoord }));
      if (error) throw error;
    }
    const id = data.user!.id;
    if (bedrijf) await vraag(`update bedrijven set eigenaar = $1 where voorbeeld = 'bakker' and eigenaar is null`, [id]);
    else await vraag('insert into gebruikers (id, naam, stad) values ($1,$2,$3) on conflict do nothing', [id, voorbeeldgebruiker.naam, voorbeeldgebruiker.stad]);
    gelukt = true;
  } catch (e) {
    console.error('Demo-inloggen:', e instanceof Error ? e.message : e);
  }
  redirect(!gelukt ? '/inloggen?demo=fout' : bedrijf ? '/winkel' : '/');
}
