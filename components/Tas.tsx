import { Flower2, Gift, House, Puzzle, Shirt, SprayCan, Utensils, type LucideIcon } from 'lucide-react';

const SOORT: Record<string, [LucideIcon, string, string, string]> = {
  // icoon, achtergrond, tas, icoonkleur
  'Eten en drinken': [Utensils, 'bg-zacht', 'fill-rood', 'text-creme'],
  'Huis en keuken': [House, 'bg-diep', 'fill-goud', 'text-diep'],
  'Bloemen en planten': [Flower2, 'bg-rood', 'fill-diep', 'text-creme'],
  'Mode': [Shirt, 'bg-goud', 'fill-diep', 'text-creme'],
  'Verzorging': [SprayCan, 'bg-zacht', 'fill-diep', 'text-zacht'],
  'Vrije tijd': [Puzzle, 'bg-diep', 'fill-rood', 'text-creme'],
  'Overig': [Gift, 'bg-goud', 'fill-rood', 'text-creme'],
};

// Het prijslabel valt weg tegen een rode achtergrond, dus daar wordt het groen.
export const prijsKleur = (categorie: string) => ((SOORT[categorie] ?? SOORT.Overig)[1] === 'bg-rood' ? 'bg-diep' : 'bg-rood');

// Een dichte verrassingstas in de kleur van de categorie.
export function Tas({ categorie, className = '' }: { categorie: string; className?: string }) {
  const [Icoon, vlak, tas, kleur] = SOORT[categorie] ?? SOORT.Overig;
  return (
    <div aria-hidden className={`flex items-end justify-center overflow-hidden ${vlak} ${className}`}>
      <div className="relative h-[86%]">
      <svg viewBox="14 0 92 92" className="h-full">
        <path className={tas} d="M14 14l7.7-9 7.7 9 7.6-9 7.7 9 7.7-9 7.6 9 7.7-9 7.7 9 7.6-9 7.7 9 7.7-9 7.6 9V92H14z" />
        <path d="M14 26h92" className="stroke-black/15" strokeWidth="2" strokeDasharray="5 4" />
      </svg>
      <Icoon strokeWidth={1.75} className={`absolute inset-x-0 bottom-[13%] mx-auto h-[46%] w-auto ${kleur}`} />
      </div>
    </div>
  );
}
