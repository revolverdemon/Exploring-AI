'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { Tijd } from '@/lib/pakketten';
import { euro, dagNaam, hoofdletter } from '@/lib/tijd';
import { Teller } from './Teller';

export function Reserveer({ id, prijs, max, tijden, wie }: { id: number; prijs: number; max: number; tijden: Tijd[]; wie: 'gebruiker' | 'bedrijf' | null }) {
  const [aantal, zetAantal] = useState(1);
  const [tijd, zetTijd] = useState<Tijd>();
  const dagen = [...new Set(tijden.map((t) => t.datum))];

  if (!tijden.length) return <p className="rounded-xl bg-zacht p-3 font-medium">Er zijn nu geen vrije ophaaltijden. Kijk later nog eens.</p>;
  return (
    <form action="/betalen" className="space-y-4">
      <input type="hidden" name="pakket" value={id} />
      <input type="hidden" name="aantal" value={aantal} />
      <input type="hidden" name="datum" value={tijd?.datum ?? ''} />
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold">Aantal <span className="font-normal">(nog {max})</span></span>
        <Teller waarde={aantal} zet={zetAantal} max={max} wat="pakketten" />
      </div>
      <fieldset>
        <legend className="mb-1.5 font-semibold">Wanneer haal je het op?</legend>
        <div className="max-h-64 space-y-2 overflow-y-auto p-0.5">
          {dagen.map((d) => (
            <div key={d} className="flex items-start gap-2">
              <span className="w-24 shrink-0 pt-1.5 text-sm font-medium">{hoofdletter(dagNaam(d))}</span>
              <div className="flex flex-wrap gap-1.5">
                {tijden.filter((t) => t.datum === d).map((t) => (
                  <label key={t.id} className="keuze"><input type="radio" name="slot" value={t.id} required checked={tijd?.id === t.id} onChange={() => zetTijd(t)} className="sr-only" />{t.begin}–{t.eind}</label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>
      {wie === 'gebruiker' ? (
        <button disabled={!tijd} className="knop knop-fel w-full">{tijd ? `Naar betalen, ${euro(prijs * aantal)}` : 'Kies eerst een tijdslot'}</button>
      ) : wie === 'bedrijf' ? (
        <p className="text-sm font-medium">Je bent ingelogd als bedrijf. Met een gebruikersaccount kun je reserveren.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Link href={`/registreren?terug=/pakket/${id}`} className="knop knop-fel">Account maken</Link>
          <Link href={`/inloggen?terug=/pakket/${id}`} className="knop knop-zacht">Inloggen</Link>
          <p className="col-span-2 text-sm">Je hebt een account nodig om te reserveren.</p>
        </div>
      )}
    </form>
  );
}
