import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { supabaseAdres } from '@/db/verbinding.mjs';
import { Melding } from './melding';

// De inlogcookies zijn alleen leesbaar voor de server, niet voor scripts in de browser.
export const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.RENDER), path: '/' } as const;

export const heeftSleutel = () => Boolean(process.env.SUPABASE_SECRET_KEY);

function sleutel() {
  if (!heeftSleutel()) throw new Melding('Inloggen werkt nog niet: SUPABASE_SECRET_KEY is niet ingevuld op de server.');
  return process.env.SUPABASE_SECRET_KEY!;
}

// Voor inloggen en uitloggen van de huidige bezoeker.
export async function supabase() {
  const pot = await cookies();
  return createServerClient(supabaseAdres(), sleutel(), {
    cookieOptions,
    cookies: {
      getAll: () => pot.getAll(),
      setAll: (nieuw) => {
        // In een pagina mag dit niet; daar ververst proxy.ts de cookies.
        try { nieuw.forEach(({ name, value, options }) => pot.set(name, value, options)); } catch {}
      },
    },
  });
}

// Voor het aanmaken van accounts.
export const supabaseBeheer = () => createClient(supabaseAdres(), sleutel(), { auth: { persistSession: false, autoRefreshToken: false } });
