import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Leeg } from '@/components/Leeg';
import { Tas } from '@/components/Tas';
import { mijnBestellingen } from '@/lib/bestellingen';
import { eisGebruiker } from '@/lib/sessie';
import { dagNaam, euro, hoofdletter, tijdstip } from '@/lib/tijd';

export const metadata = { title: 'Mijn bestellingen' };

export default async function Bestellingen({ searchParams }: { searchParams: Promise<{ opgehaald?: string }> }) {
  const account = await eisGebruiker('/bestellingen');
  const alle = await mijnBestellingen(account.id);
  const actueel = alle.filter((o) => !o.opgehaald_op), geschiedenis = alle.filter((o) => o.opgehaald_op);
  return (
    <div className="mx-auto max-w-2xl px-4 py-5">
      <h1 className="mb-3">Mijn bestellingen</h1>
      {(await searchParams).opgehaald && <p role="status" className="mb-3 rounded-xl bg-zacht px-4 py-3 font-semibold">Opgehaald. Veel plezier met je pakket!</p>}
      <h2 className="mb-2">Actueel</h2>
      {!actueel.length ? <Leeg titel="Geen actuele reserveringen" tekst="Reserveer een pakket, dan vind je hier je ophaalcode."><Link href="/" className="knop knop-fel">Bekijk pakketten</Link></Leeg> : (
        <ul className="space-y-2.5">
          {actueel.map((o) => (
            <li key={o.nummer}>
              <Link href={`/bestellingen/${o.nummer}`} className="flex items-center gap-3 overflow-hidden rounded-2xl border border-diep/15 bg-white pr-3 hover:border-diep/50">
                <Tas categorie={o.categorie} className="h-24 w-24 shrink-0" />
                <span className="min-w-0 flex-1 py-2">
                  <span className="block font-kop text-lg leading-tight font-bold">{o.aantal}× {o.titel}</span>
                  <span className="block text-sm">{o.bedrijf}</span>
                  <span className="block text-sm font-semibold">{o.voorbij ? `Ophaaltijd voorbij (${dagNaam(o.ophaaldatum)})` : `${hoofdletter(dagNaam(o.ophaaldatum))} ${o.begin}–${o.eind}`}</span>
                </span>
                <ChevronRight aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-5 mb-1">Geschiedenis</h2>
      {!geschiedenis.length ? <p className="text-sm">Hier komen de pakketten die je hebt opgehaald.</p> : (
        <ul className="divide-y divide-diep/15">
          {geschiedenis.map((o) => (
            <li key={o.nummer}>
              <Link href={`/bestellingen/${o.nummer}`} className="flex items-center justify-between gap-3 rounded-xl py-2.5 hover:underline">
                <span><span className="block font-semibold">{o.aantal}× {o.titel}</span><span className="block text-sm">{o.bedrijf}, opgehaald op {tijdstip(o.opgehaald_op!)}</span></span>
                <span className="font-semibold">{euro(o.bedrag)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
