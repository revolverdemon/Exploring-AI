'use client';
import { useActionState } from 'react';
import { betaal } from '@/app/acties/bestellen';
import { TESTKAARTEN } from '@/lib/demobetaling';
import { Fout, Verstuur } from './formulier';

export function BetaalFormulier({ verborgen, knop }: { verborgen: Record<string, string | number>; knop: string }) {
  const [status, actie] = useActionState(betaal, {});
  return (
    <form action={actie} className="vlak space-y-3">
      {Object.entries(verborgen).map(([n, w]) => <input key={n} type="hidden" name={n} value={w} />)}
      <fieldset className="space-y-2">
        <legend className="mb-2 font-kop text-xl font-bold">Kies een testkaart</legend>
        {TESTKAARTEN.map((k, i) => (
          <label key={k.id} className="flex items-center gap-3 rounded-xl border border-diep/25 px-3 py-2.5 has-checked:border-diep has-checked:bg-zacht">
            <input type="radio" name="kaart" value={k.id} defaultChecked={i === 0} className="size-5 accent-diep" />
            <span><span className="block font-semibold">{k.naam}</span><span className="text-sm">{k.uitleg}</span></span>
          </label>
        ))}
      </fieldset>
      <Fout tekst={status.fout} />
      <Verstuur bezig="Betaling verwerken…">{knop}</Verstuur>
      <p className="text-center text-sm">Dit is een demo. Er wordt geen echt geld afgeschreven.</p>
    </form>
  );
}
