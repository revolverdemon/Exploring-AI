'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogIn, LogOut, PackagePlus, ReceiptText, ShoppingBag, Store, UserPlus } from 'lucide-react';
import { uitloggen } from '@/app/acties/account';

const MENU = {
  gebruiker: [{ naar: '/', tekst: 'Pakketten', Icoon: ShoppingBag }, { naar: '/bestellingen', tekst: 'Bestellingen', Icoon: ReceiptText }],
  bedrijf: [{ naar: '/', tekst: 'Pakketten', Icoon: ShoppingBag }, { naar: '/winkel', tekst: 'Mijn winkel', Icoon: Store }, { naar: '/winkel/nieuw', tekst: 'Nieuw pakket', Icoon: PackagePlus }],
  bezoeker: [{ naar: '/', tekst: 'Pakketten', Icoon: ShoppingBag }, { naar: '/inloggen', tekst: 'Inloggen', Icoon: LogIn }, { naar: '/registreren', tekst: 'Registreren', Icoon: UserPlus }],
};
const STIJL = 'flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold sm:h-10 sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:text-sm';

// Op mobiel een balk onderaan, op desktop in de kop.
export function Navigatie({ soort }: { soort: 'gebruiker' | 'bedrijf' | null }) {
  const pad = usePathname();
  return (
    <nav aria-label="Hoofdmenu" className="fixed inset-x-0 bottom-0 z-10 flex h-16 border-t border-diep/15 bg-creme px-2 text-diep sm:text-creme sm:static sm:h-auto sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0">
      {MENU[soort ?? 'bezoeker'].map(({ naar, tekst, Icoon }) => (
        <Link key={naar} href={naar} aria-current={pad === naar ? 'page' : undefined}
          className={`${STIJL} ${pad === naar ? 'text-rood sm:bg-creme sm:text-diep' : 'sm:hover:bg-white/15'}`}>
          <Icoon size={20} aria-hidden />{tekst}
        </Link>
      ))}
      {soort && (
        <form action={uitloggen} className="flex flex-1 sm:flex-none">
          <button className={`${STIJL} sm:hover:bg-white/15`}><LogOut size={20} aria-hidden />Uitloggen</button>
        </form>
      )}
    </nav>
  );
}
