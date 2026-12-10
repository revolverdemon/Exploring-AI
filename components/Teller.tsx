'use client';
// Een aantal met een min- en plusknop.
export function Teller({ waarde, zet, min = 1, max = 9999, wat }: { waarde: number; zet: (n: number) => void; min?: number; max?: number; wat: string }) {
  const binnen = (n: number) => zet(Math.min(max, Math.max(min, Math.trunc(n) || min)));
  return (
    <div className="inline-flex items-center gap-1">
      <button type="button" className="knop-rond" aria-label={`Minder ${wat}`} disabled={waarde <= min} onClick={() => binnen(waarde - 1)}>−</button>
      <input type="number" inputMode="numeric" aria-label={`Aantal ${wat}`} min={min} max={max} value={waarde} onFocus={(e) => e.target.select()} onChange={(e) => binnen(e.target.valueAsNumber)}
        className="h-9 w-11 rounded-lg text-center font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
      <button type="button" className="knop-rond" aria-label={`Meer ${wat}`} disabled={waarde >= max} onClick={() => binnen(waarde + 1)}>+</button>
    </div>
  );
}
