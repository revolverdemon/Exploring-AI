import Link from 'next/link';
import { Inlogformulier } from '@/components/AccountFormulier';

export const metadata = { title: 'Inloggen' };

export default async function Inloggen({ searchParams }: { searchParams: Promise<{ terug?: string }> }) {
  const { terug = '' } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <h1 className="mb-4">Inloggen</h1>
      <Inlogformulier terug={String(terug)} />
      <p className="mt-4 text-center text-sm">
        Nog geen account? <Link className="font-semibold underline" href={`/registreren?terug=${encodeURIComponent(terug)}`}>Registreer je</Link>
      </p>
    </div>
  );
}
