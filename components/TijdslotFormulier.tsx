'use client';
import { useActionState } from 'react';
import { voegTijdslotToe } from '@/app/acties/winkel';
import { DAGEN } from '@/lib/constanten';
import { Fout, Veld, Verstuur } from './formulier';

export function TijdslotFormulier() {
  const [status, actie] = useActionState(voegTijdslotToe, {});
  const w = status.waarden;
  return (
    <form action={actie} className="space-y-3">
      <fieldset>
        <legend className="label">Dag (elke week)</legend>
        <div className="grid grid-cols-7 gap-1">
          {DAGEN.map((d, i) => (
            <label key={d} className="keuze justify-center px-0">
              <input type="checkbox" name="dag" value={i + 1} aria-label={d} defaultChecked={w?.dagen.split(',').includes(String(i + 1))} className="sr-only" />{d.slice(0, 2)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-2">
        <Veld naam="begin" label="Van" type="time" defaultValue={w?.begin} />
        <Veld naam="eind" label="Tot" type="time" defaultValue={w?.eind} />
      </div>
      <Veld naam="max" label="Maximaal aantal bestellingen" type="number" min="1" max="500" defaultValue={w?.max ?? '10'} />
      <Fout tekst={status.fout} />
      <Verstuur bezig="Toevoegen…" className="knop knop-zacht w-full">Tijdslot toevoegen</Verstuur>
    </form>
  );
}
