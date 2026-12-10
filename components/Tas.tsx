import { BookOpen, Carrot, Coffee, Croissant, Flower2, Gift, Shirt, ShoppingBasket, SprayCan, Utensils, type LucideIcon } from 'lucide-react';

const SOORT: Record<string, [LucideIcon, string, string, string]> = {
  // icoon, achtergrond, tas, icoonkleur
  'Bakkerij': [Croissant, 'bg-zacht', 'fill-oranje', 'text-diep'],
  'Supermarkt': [ShoppingBasket, 'bg-oranje', 'fill-diep', 'text-zacht'],
  'Restaurant': [Utensils, 'bg-diep', 'fill-oranje', 'text-diep'],
  'Café': [Coffee, 'bg-zacht', 'fill-diep', 'text-zacht'],
  'Groente en fruit': [Carrot, 'bg-oranje', 'fill-zacht', 'text-diep'],
  'Bloemen en planten': [Flower2, 'bg-oranje', 'fill-diep', 'text-zacht'],
  'Kleding': [Shirt, 'bg-diep', 'fill-zacht', 'text-diep'],
  'Drogisterij': [SprayCan, 'bg-zacht', 'fill-oranje', 'text-diep'],
  'Boeken en speelgoed': [BookOpen, 'bg-zacht', 'fill-diep', 'text-zacht'],
  'Overig': [Gift, 'bg-oranje', 'fill-zacht', 'text-diep'],
};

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
