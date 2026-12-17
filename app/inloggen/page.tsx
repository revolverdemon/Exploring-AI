import Link from 'next/link';
import { Inlogformulier } from '@/components/AccountFormulier';
import { DemoKnoppen } from '@/components/DemoKnoppen';

export const metadata = { title: 'Inloggen' };

export default async function Inloggen({ searchParams }: { searchParams: Promise<{ terug?: string; demo?: string }> }) {
  const { terug = '', demo } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="mb-4">Inloggen</h1>
      {demo === 'fout' && <p role="alert" className="mb-4 rounded-xl bg-[#f0d6cf] p-3 font-semibold text-fout">Inloggen als docent lukte niet. Probeer het over een minuut opnieuw.</p>}
      <div className="mb-5"><DemoKnoppen /></div>
      <Inlogformulier terug={String(terug)} />
      <p className="mt-4 text-center text-sm">
        Nog geen account? <Link className="font-semibold underline" href={`/registreren?terug=${encodeURIComponent(terug)}`}>Registreer je</Link>
      </p>
    </div>
  );
}
