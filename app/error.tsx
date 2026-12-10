'use client';
import { useEffect } from 'react';
import { Leeg } from '@/components/Leeg';

export default function Fout({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return <div className="mx-auto max-w-xl px-4 py-5"><Leeg titel="Deze pagina laadt nu niet" tekst="Controleer je internet en probeer het opnieuw."><button onClick={() => retry()} className="knop knop-fel">Opnieuw proberen</button></Leeg></div>;
}
