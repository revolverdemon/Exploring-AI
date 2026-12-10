import { PakketMaker } from '@/components/PakketMaker';
import { ALTIJD_ETEN } from '@/lib/constanten';
import { eisBedrijf } from '@/lib/sessie';
import { vandaag } from '@/lib/tijd';

export const metadata = { title: 'Nieuw pakket' };

export default async function NieuwPakket() {
  const b = await eisBedrijf();
  return (
    <div className="mx-auto max-w-3xl px-4 py-5">
      <h1>Nieuw pakket</h1>
      <p className="mt-1 mb-4">Vul in wat je over hebt. De AI maakt er een verrassingspakket van.</p>
      <PakketMaker bedrijf={b.naam} categorie={b.categorie} altijdEten={ALTIJD_ETEN.includes(b.categorie)} vanaf={vandaag()} />
    </div>
  );
}
