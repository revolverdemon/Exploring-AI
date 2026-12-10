'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { pasPakketAan } from '@/app/acties/winkel';
import { MAX_TITEL, MAX_WOORDEN } from '@/lib/constanten';
import { EtenVelden } from './EtenVelden';
import { Fout, Veld, Verstuur } from './formulier';

type P = { id: number; titel: string; verhaal: string; prijs: number; aantal: number; is_eten: boolean; allergenen: string | null; houdbaar_tot: string | null };

export function PakketAanpassen({ p, vanaf }: { p: P; vanaf: string }) {
  const [status, actie] = useActionState(pasPakketAan.bind(null, p.id), {});
  const w = status.waarden;
  return (
    <form action={actie} className="vlak space-y-3">
      <input type="hidden" name="was" value={p.aantal} />
      <Veld naam="titel" label="Titel" maxLength={MAX_TITEL} defaultValue={w?.titel ?? p.titel} />
      <label className="block">
        <span className="label">Verhaal (maximaal {MAX_WOORDEN} woorden)</span>
        <textarea name="verhaal" required rows={5} defaultValue={w?.verhaal ?? p.verhaal} className="veld" />
      </label>
      <div className="grid grid-cols-2 gap-3 sm:w-80">
        <Veld naam="prijs" label="Prijs in euro" type="number" step="0.01" min="0.5" max="1000" defaultValue={w?.prijs ?? p.prijs.toFixed(2)} />
        <Veld naam="aantal" label="Beschikbaar" type="number" min="0" max="500" defaultValue={w?.aantal ?? p.aantal} />
      </div>
      {p.is_eten && <EtenVelden allergenen={(w?.allergenen ?? p.allergenen ?? '').split(', ').filter(Boolean)} houdbaarTot={w?.houdbaarTot ?? p.houdbaar_tot ?? ''} vanaf={vanaf} />}
      <Fout tekst={status.fout} />
      <div className="flex gap-2">
        <Link href="/winkel" className="knop knop-zacht">Annuleren</Link>
        <Verstuur className="knop knop-fel flex-1 sm:flex-none" bezig="Opslaan…">Opslaan</Verstuur>
      </div>
    </form>
  );
}
