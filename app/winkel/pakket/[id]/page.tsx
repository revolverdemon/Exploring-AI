import { notFound } from 'next/navigation';
import { PakketAanpassen } from '@/components/PakketAanpassen';
import { vraag } from '@/lib/db';
import { eisBedrijf } from '@/lib/sessie';
import { vandaag } from '@/lib/tijd';

export const metadata = { title: 'Pakket aanpassen' };

export default async function Aanpassen({ params }: { params: Promise<{ id: string }> }) {
  const bedrijf = await eisBedrijf();
  const id = Number((await params).id);
  const [p] = Number.isInteger(id) ? await vraag<React.ComponentProps<typeof PakketAanpassen>['p']>(
    'select id, titel, verhaal, prijs, aantal, is_eten, allergenen, houdbaar_tot from verrassingspakketten where id = $1 and bedrijf_id = $2', [id, bedrijf.id]) : [];
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-2xl px-4 py-5">
      <h1 className="mb-4">Pakket aanpassen</h1>
      <PakketAanpassen p={p} vanaf={vandaag()} />
    </div>
  );
}
