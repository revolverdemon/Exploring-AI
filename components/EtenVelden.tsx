'use client';
import { useState } from 'react';
import { ALLERGENEN } from '@/lib/constanten';

// Allergenen en houdbaarheidsdatum, verplicht bij eten. "Geen" en de andere keuzes sluiten elkaar uit.
export function EtenVelden({ allergenen, houdbaarTot, vanaf, bijWijziging }: {
  allergenen: string[]; houdbaarTot: string; vanaf: string; bijWijziging?: (w: { allergenen: string[]; houdbaarTot: string }) => void;
}) {
  const [gekozen, zetGekozen] = useState(allergenen);
  const [datum, zetDatum] = useState(houdbaarTot);
  const wissel = (a: string) => {
    const nieuw = gekozen.includes(a) ? gekozen.filter((x) => x !== a) : a === 'Geen' ? ['Geen'] : [...gekozen.filter((x) => x !== 'Geen'), a];
    zetGekozen(nieuw);
    bijWijziging?.({ allergenen: nieuw, houdbaarTot: datum });
  };
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="label">Allergenen in je voorraad</legend>
        <div className="flex flex-wrap gap-1.5">
          {[...ALLERGENEN, 'Geen'].map((a) => (
            <label key={a} className="keuze">
              <input type="checkbox" name="allergenen" value={a} checked={gekozen.includes(a)} onChange={() => wissel(a)} className="sr-only" />
              {a === 'Geen' ? 'Geen allergenen' : a}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block sm:w-56">
        <span className="label">Kortste houdbaarheidsdatum</span>
        <input type="date" name="houdbaarTot" min={vanaf} value={datum} className="veld"
          onChange={(e) => { zetDatum(e.target.value); bijWijziging?.({ allergenen: gekozen, houdbaarTot: e.target.value }); }} />
      </label>
    </div>
  );
}
