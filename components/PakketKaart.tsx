import Link from 'next/link';
import { Clock } from 'lucide-react';
import type { Pakket } from '@/lib/pakketten';
import { dagNaam, euro, hoofdletter } from '@/lib/tijd';
import { prijsKleur, Tas } from './Tas';

export function PakketKaart({ p }: { p: Pakket }) {
  const [eerste, ...meer] = p.tijden;
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-2xl border border-diep/15 bg-white has-focus-visible:outline-3 has-focus-visible:outline-diep hover:border-diep/50">
      <div className="relative">
        <Tas categorie={p.categorie} className="h-24" />
        <span className="absolute top-2.5 left-2.5 rounded-full bg-creme px-2.5 py-0.5 text-xs font-semibold">Nog {p.aantal}</span>
        <span className={`absolute right-3 -bottom-4 rounded-full border-3 border-white ${prijsKleur(p.categorie)} px-3 py-1 font-kop text-lg font-bold text-white`}>{euro(p.prijs)}</span>
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <p className="pr-24 text-sm font-medium">{p.bedrijf}</p>
        <h2 lang={p.taal} className="mt-0.5"><Link href={`/pakket/${p.id}`} className="outline-none after:absolute after:inset-0">{p.titel}</Link></h2>
        <p lang={p.taal} className="mt-1 line-clamp-3 text-sm">{p.taal === 'en' && <span className="mr-1.5 rounded bg-goud px-1.5 py-px text-xs font-bold text-white" lang="nl">English</span>}{p.verhaal}</p>
        {p.allergenen && <p className="mt-1.5 text-sm"><strong>Allergenen:</strong> {p.allergenen}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="flex items-center gap-1.5 text-sm font-medium"><Clock size={16} className="shrink-0" aria-hidden />
            {eerste ? <span>{hoofdletter(dagNaam(eerste.datum))} {eerste.begin}–{eerste.eind}{meer.length > 0 && <span className="block text-xs font-normal">en {meer.length} andere {meer.length === 1 ? 'tijd' : 'tijden'}</span>}</span> : 'Geen vrije ophaaltijd'}
          </p>
          <span aria-hidden className="knop knop-fel knop-klein group-hover:bg-[#a33826]">Bekijk</span>
        </div>
      </div>
    </li>
  );
}
