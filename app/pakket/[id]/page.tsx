import Link from 'next/link';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Leeg } from '@/components/Leeg';
import { Reserveer } from '@/components/Reserveer';
import { Tas } from '@/components/Tas';
import { haalPakket } from '@/lib/pakketten';
import { haalAccount } from '@/lib/sessie';
import { euro, langeDatum } from '@/lib/tijd';

export const metadata = { title: 'Pakket reserveren' };

export default async function PakketPagina({ params }: { params: Promise<{ id: string }> }) {
  const [p, account] = await Promise.all([haalPakket(Number((await params).id)), haalAccount()]);
  return (
    <div className="mx-auto max-w-4xl px-4 py-4">
      <Link href="/" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold underline"><ArrowLeft size={16} aria-hidden />Alle pakketten</Link>
      {!p ? <Leeg titel="Dit pakket is er niet meer" tekst="Het is uitverkocht of door de winkel weggehaald."><Link href="/" className="knop knop-fel">Andere pakketten</Link></Leeg> : (
        <div className="grid items-start gap-4 md:grid-cols-[1fr_22rem]">
          <article className="overflow-hidden rounded-2xl border border-diep/15 bg-white">
            <Tas categorie={p.categorie} className="h-36" />
            <div className="p-4">
              <p className="font-medium">{p.bedrijf} ({p.categorie})</p>
              <div className="flex items-start justify-between gap-3"><h1 lang={p.taal}>{p.titel}</h1><p className="font-kop text-2xl font-bold whitespace-nowrap">{euro(p.prijs)}</p></div>
              <p lang={p.taal} className="mt-2">{p.taal === 'en' && <span lang="nl" className="mr-1.5 rounded bg-goud px-1.5 py-px text-xs font-bold text-white">English</span>}{p.verhaal}</p>
              {p.allergenen && <p className="mt-3 rounded-xl bg-zacht px-3 py-2 text-sm"><strong>Allergenen:</strong> {p.allergenen}{p.houdbaar_tot && <><br /><strong>Houdbaar tot en met:</strong> {langeDatum(p.houdbaar_tot)}</>}</p>}
              <p className="mt-3 flex items-start gap-1.5 text-sm"><MapPin size={17} className="mt-px shrink-0" aria-hidden /><span>{p.adres}, {p.stad}<br />{p.uitleg}</span></p>
            </div>
          </article>
          <section className="vlak"><Reserveer id={p.id} prijs={p.prijs} max={p.aantal} tijden={p.tijden} wie={account?.soort ?? null} /></section>
        </div>
      )}
    </div>
  );
}
