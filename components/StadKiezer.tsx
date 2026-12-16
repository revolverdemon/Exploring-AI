'use client';
import { useTransition } from 'react';
import { ChevronDown } from 'lucide-react';
import { kiesStad } from '@/app/acties/account';
import { STEDEN } from '@/lib/constanten';

// De stad staat als keuzelijst in de titel van de homepagina.
export function StadKiezer({ stad }: { stad: string }) {
  const [bezig, start] = useTransition();
  return (
    <span className="relative inline-block">
      <select aria-label="Kies je stad" value={stad} disabled={bezig} onChange={(e) => { const s = e.target.value; start(() => kiesStad(s)); }}
        className="field-sizing-content appearance-none rounded-xl bg-rood py-1 pr-10 pl-3 font-kop font-bold text-white disabled:opacity-60">
        {STEDEN.map((s) => <option key={s}>{s}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-white" />
    </span>
  );
}
