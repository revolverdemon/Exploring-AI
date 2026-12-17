import Link from 'next/link';
import { Registratieformulier } from '@/components/AccountFormulier';
import { DemoKnoppen } from '@/components/DemoKnoppen';

export const metadata = { title: 'Registreren' };

export default async function Registreren({ searchParams }: { searchParams: Promise<{ als?: string; terug?: string }> }) {
  const { als, terug = '' } = await searchParams;
  const soort = als === 'bedrijf' ? 'bedrijf' : 'gebruiker';
  const tab = (s: string) => `knop flex-1 ${soort === s ? 'bg-diep text-white' : ''}`;
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="mb-4">{soort === 'bedrijf' ? 'Open je winkel' : 'Maak je account'}</h1>
      <div className="mb-5"><DemoKnoppen /></div>
      <div className="mb-4 flex rounded-full bg-zacht">
        <Link replace href={`/registreren?terug=${encodeURIComponent(terug)}`} className={tab('gebruiker')}>Ik koop</Link>
        <Link replace href="/registreren?als=bedrijf" className={tab('bedrijf')}>Ik verkoop</Link>
      </div>
      <Registratieformulier key={soort} soort={soort} terug={String(terug)} />
      <p className="mt-4 text-center text-sm">Al een account? <Link className="font-semibold underline" href="/inloggen">Log in</Link></p>
    </div>
  );
}
