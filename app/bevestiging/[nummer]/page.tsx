import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PartyPopper } from 'lucide-react';
import { Gegevens } from '@/components/Gegevens';
import { mijnBestelling } from '@/lib/bestellingen';
import { eisGebruiker } from '@/lib/sessie';

export const metadata = { title: 'Bestelling bevestigd' };

export default async function Bevestiging({ params }: { params: Promise<{ nummer: string }> }) {
  const account = await eisGebruiker('/bestellingen');
  const o = await mijnBestelling(account.id, Number((await params).nummer));
  if (!o) notFound();
  return (
    <div className="mx-auto max-w-xl px-4 py-5">
      <div className="flex items-center gap-4 rounded-t-2xl bg-diep p-4 text-creme">
        <PartyPopper size={40} strokeWidth={1.75} aria-hidden />
        <div><h1>Gelukt!</h1><p className="font-medium">Je reservering staat vast.</p></div>
      </div>
      <div className="rounded-b-2xl border border-t-0 border-diep/15 bg-white p-4">
        <Gegevens o={o} />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Link href={`/bestellingen/${o.nummer}`} className="knop knop-fel">Toon ophaalcode</Link>
          <Link href="/" className="knop knop-zacht">Meer pakketten</Link>
        </div>
      </div>
    </div>
  );
}
