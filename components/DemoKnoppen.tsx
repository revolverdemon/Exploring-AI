import { GraduationCap, ShoppingBag, Store } from 'lucide-react';
import { demoInloggen } from '@/app/acties/demo';

export function DemoKnoppen() {
  return (
    <form action={demoInloggen} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-zacht p-4">
      <p className="flex min-w-[14rem] flex-1 items-center gap-2 font-semibold">
        <GraduationCap aria-hidden className="size-5 shrink-0" />Docent? Bekijk de site zonder in te loggen.
      </p>
      <div className="flex flex-wrap gap-2">
        <button name="soort" value="klant" className="knop knop-diep knop-klein"><ShoppingBag aria-hidden className="size-4" />Als klant</button>
        <button name="soort" value="bedrijf" className="knop knop-fel knop-klein"><Store aria-hidden className="size-4" />Als bedrijf</button>
      </div>
    </form>
  );
}
