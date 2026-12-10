import Link from 'next/link';
import { Leeg } from '@/components/Leeg';

export default function NietGevonden() {
  return <div className="mx-auto max-w-xl px-4 py-5"><Leeg titel="Deze pagina bestaat niet" tekst="Misschien is de link oud of verkeerd getypt."><Link href="/" className="knop knop-fel">Naar de homepagina</Link></Leeg></div>;
}
