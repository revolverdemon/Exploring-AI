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
  // getClaims controleert de inlogcode op de server zelf, zonder steeds Supabase te vragen.
  const { data } = await (await supabase()).auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  // Eén vraag aan de database: is dit een bedrijf of een gebruiker?
  const [r] = await vraag<Bedrijf & { gnaam: string | null; gstad: string | null; bid: number | null }>(
    `select b.id as bid, b.naam, b.uitleg, b.stad, b.adres, b.categorie, g.naam as gnaam, g.stad as gstad
     from (select $1::uuid as uid) x
     left join bedrijven b on b.eigenaar = x.uid
     left join gebruikers g on g.id = x.uid`, [id]);
  if (r?.bid != null) return { soort: 'bedrijf', id, bedrijf: { id: r.bid, naam: r.naam, uitleg: r.uitleg, stad: r.stad, adres: r.adres, categorie: r.categorie } };
  return r?.gnaam != null ? { soort: 'gebruiker', id, naam: r.gnaam, stad: r.gstad! } : null;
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
