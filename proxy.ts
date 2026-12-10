// Houdt een inlog geldig: verlopen inlogcookies worden hier ververst voordat de pagina laadt.
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseAdres } from '@/db/verbinding.mjs';

export async function proxy(request: NextRequest) {
  let antwoord = NextResponse.next({ request });
  const sleutel = process.env.SUPABASE_SECRET_KEY;
  if (!sleutel || !request.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return antwoord;

  const supabase = createServerClient(supabaseAdres(), sleutel, {
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.RENDER), path: '/' },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (nieuw) => {
        nieuw.forEach(({ name, value }) => request.cookies.set(name, value));
        antwoord = NextResponse.next({ request });
        nieuw.forEach(({ name, value, options }) => antwoord.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getClaims();
  return antwoord;
}

export const config = { matcher: ['/((?!_next/|icon|favicon).*)'] };
