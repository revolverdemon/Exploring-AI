import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';
import { Navigatie } from '@/components/Navigatie';
import { SITE_NAAM } from '@/lib/constanten';
import { haalAccount } from '@/lib/sessie';

export const metadata: Metadata = {
  title: { default: SITE_NAAM, template: `%s | ${SITE_NAAM}` },
  description: 'Reserveer een verrassingspakket van overgebleven voorraad bij winkels in jouw stad.',
};
export const viewport: Viewport = { themeColor: '#ff7a1a' };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const account = await haalAccount();
  return (
    <html lang="nl">
      <body className="pb-18 sm:pb-0">
        <header className="bg-oranje">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <Link href={account?.soort === 'bedrijf' ? '/winkel' : '/'} className="font-kop text-xl font-extrabold tracking-tight">{SITE_NAAM}</Link>
            <Navigatie soort={account?.soort ?? null} />
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
