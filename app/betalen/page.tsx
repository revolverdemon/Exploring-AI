import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { ArrowLeft } from 'lucide-react';
import { BetaalFormulier } from '@/components/BetaalFormulier';
import { Leeg } from '@/components/Leeg';
import { haalPakket } from '@/lib/pakketten';
import { eisGebruiker } from '@/lib/sessie';
import { euro, langeDatum } from '@/lib/tijd';

export const metadata = { title: 'Betalen' };

export default async function Betalen({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const z = await searchParams;
  const aantal = Number(z.aantal);
  await eisGebruiker(`/pakket/${Number(z.pakket) || ''}`);
  const p = await haalPakket(Number(z.pakket));
  const tijd = p?.tijden.find((t) => t.id === Number(z.slot) && t.datum === z.datum);
  if (!p || !tijd || !Number.isInteger(aantal) || aantal < 1 || aantal > p.aantal) {
    return (
      <div className="mx-auto max-w-xl px-4 py-5">
        <Leeg titel="Deze keuze kan niet meer" tekst="Het pakket of tijdslot is net weg. Je hebt niets betaald."><Link href={p ? `/pakket/${p.id}` : '/'} className="knop knop-fel">Kies opnieuw</Link></Leeg>
      </div>
    );
  }
  const bedrag = Math.round(p.prijs * aantal * 100) / 100;
  return (
    <div className="mx-auto max-w-xl px-4 py-4">
      <Link href={`/pakket/${p.id}`} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold underline"><ArrowLeft size={16} aria-hidden />Terug naar het pakket</Link>
      <h1 className="mb-3">Betalen</h1>
      <section className="mb-3 rounded-2xl bg-zacht p-4">
        <div className="flex items-start justify-between gap-3"><p className="font-semibold">{aantal}× {p.titel}</p><p className="font-kop text-xl font-bold">{euro(bedrag)}</p></div>
        <p className="text-sm">{p.bedrijf}, {p.adres}, {p.stad}</p>
        <p className="text-sm">Ophalen op {langeDatum(tijd.datum)} tussen {tijd.begin} en {tijd.eind}</p>
      </section>
      <BetaalFormulier knop={`Betaal ${euro(bedrag)}`} verborgen={{ pakket: p.id, aantal, slot: tijd.id, datum: tijd.datum, bedrag, betaalId: randomUUID() }} />
    </div>
  );
}
