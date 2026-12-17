import Link from 'next/link';
import { DemoKnoppen } from '@/components/DemoKnoppen';
import { Leeg } from '@/components/Leeg';
import { PakketKaart } from '@/components/PakketKaart';
import { StadKiezer } from '@/components/StadKiezer';
import { CATEGORIEEN } from '@/lib/constanten';
import { pakkettenInStad } from '@/lib/pakketten';
import { gekozenStad, haalAccount } from '@/lib/sessie';

export default async function Home({ searchParams }: { searchParams: Promise<{ categorie?: string }> }) {
  const account = await haalAccount();
  const stad = await gekozenStad();
  const { categorie: gevraagd } = await searchParams;
  const categorie = CATEGORIEEN.find((c) => c === gevraagd);
  const alle = await pakkettenInStad(stad);
  const pakketten = categorie ? alle.filter((p) => p.categorie === categorie) : alle;

  return (
    <>
      <div className="donker bg-diep text-creme">
        <div className="mx-auto max-w-6xl px-4 pt-2 pb-5">
          <h1 className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:text-4xl">Red een pakket in <StadKiezer stad={stad} /></h1>
          <p className="mt-2 max-w-prose font-medium">Winkels verkopen wat ze over hebben. Wat erin zit, blijft een verrassing.</p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-4">
        {!account && <div className="mb-4"><DemoKnoppen /></div>}
        <nav aria-label="Filter op categorie" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] lg:gap-1">
          {[undefined, ...CATEGORIEEN].map((c) => (
            <Link key={c ?? 'alles'} href={c ? `/?categorie=${encodeURIComponent(c)}` : '/'} scroll={false} aria-current={c === categorie ? 'true' : undefined}
              className={`inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-semibold lg:px-3 ${c === categorie ? 'bg-diep text-creme' : 'bg-zacht hover:bg-[#dfa6a5]'}`}>{c ?? 'Alles'}</Link>
          ))}
        </nav>
        {pakketten.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{pakketten.map((p) => <PakketKaart key={p.id} p={p} />)}</ul>
        ) : alle.length ? (
          <Leeg titel={`Geen pakketten bij ${categorie}`} tekst={`In ${stad} zijn er wel pakketten in andere categorieën.`}><Link href="/" className="knop knop-fel">Toon alles</Link></Leeg>
        ) : (
          <Leeg titel="Nog geen pakketten in jouw stad" tekst="Kies bovenaan een andere stad, of kijk later nog eens." />
        )}
        {!account && (
          <p className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-diep p-4 font-semibold text-creme">
            Heb je zelf een winkel met voorraad over?<Link href="/registreren?als=bedrijf" className="knop knop-fel">Open je winkel</Link>
          </p>
        )}
      </div>
    </>
  );
}
