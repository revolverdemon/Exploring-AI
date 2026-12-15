import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { vraag } from './db';
import { STEDEN } from './constanten';
import { heeftSleutel, supabase } from './supabase';

export type Bedrijf = { id: number; naam: string; uitleg: string; stad: string; adres: string; categorie: string };
export type Gebruiker = { soort: 'gebruiker'; id: string; naam: string; stad: string };
export type Account = Gebruiker | { soort: 'bedrijf'; id: string; bedrijf: Bedrijf };

// Wie is er ingelogd? Supabase controleert het bij elk bezoek.
export const haalAccount = cache(async (): Promise<Account | null> => {
  // Eerst de cookies lezen: zo maakt Next.js deze pagina's altijd per bezoeker, nooit vooraf.
  const ingelogd = (await cookies()).getAll().some((c) => c.name.startsWith('sb-'));
  if (!ingelogd || !heeftSleutel()) return null;
  const { data: { user } } = await (await supabase()).auth.getUser();
  if (!user) return null;
  const [bedrijf] = await vraag<Bedrijf>('select id, naam, uitleg, stad, adres, categorie from bedrijven where eigenaar = $1', [user.id]);
  if (bedrijf) return { soort: 'bedrijf', id: user.id, bedrijf };
  const [gebruiker] = await vraag<{ naam: string; stad: string }>('select naam, stad from gebruikers where id = $1', [user.id]);
  return gebruiker ? { soort: 'gebruiker', id: user.id, ...gebruiker } : null;
});

export async function eisGebruiker(terug: string): Promise<Gebruiker> {
  const account = await haalAccount();
  if (!account) redirect(`/inloggen?terug=${encodeURIComponent(terug)}`);
  if (account.soort !== 'gebruiker') redirect('/winkel');
  return account;
}

export async function eisBedrijf(): Promise<Bedrijf> {
  const account = await haalAccount();
  if (!account) redirect('/inloggen?terug=/winkel');
  if (account.soort !== 'bedrijf') redirect('/');
  return account.bedrijf;
}

export async function gekozenStad(): Promise<string> {
  const account = await haalAccount();
  // Gebruiker: de stad uit zijn account. Bedrijf en bezoeker: de laatst gekozen stad, of anders de eigen stad van het bedrijf.
  const stad = account?.soort === 'gebruiker' ? account.stad
    : (await cookies()).get('stad')?.value ?? (account?.soort === 'bedrijf' ? account.bedrijf.stad : undefined);
  return stad && STEDEN.includes(stad) ? stad : 'Amsterdam';
}
