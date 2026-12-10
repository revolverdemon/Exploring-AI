import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { markeerOpgehaald } from '@/app/acties/bestellen';
import { Bevestig } from '@/components/Bevestig';
import { Gegevens } from '@/components/Gegevens';
import { mijnBestelling } from '@/lib/bestellingen';
import { eisGebruiker } from '@/lib/sessie';
import { tijdstip } from '@/lib/tijd';

export const metadata = { title: 'Bestelling' };

export default async function BestellingPagina({ params }: { params: Promise<{ nummer: string }> }) {
  const { nummer } = await params;
  const account = await eisGebruiker(`/bestellingen/${nummer}`);
  const o = await mijnBestelling(account.id, Number(nummer));
  if (!o) notFound();
  return (
    <div className="mx-auto max-w-xl px-4 py-4">
      <Link href="/bestellingen" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold underline"><ArrowLeft size={16} aria-hidden />Mijn bestellingen</Link>
      <h1 className="mb-3">{o.titel}</h1>
      {o.opgehaald_op ? <p className="rounded-2xl bg-zacht p-4 font-semibold">Opgehaald op {tijdstip(o.opgehaald_op)}</p> : (
        <section className="rounded-2xl bg-oranje p-4 text-center">
          <p className="font-medium">Laat deze code zien bij {o.bedrijf}</p>
          <p className="my-1 font-kop text-[clamp(3rem,16vw,5.5rem)] leading-none font-extrabold tracking-wider">{o.ophaalcode}</p>
          {o.voorbij && <p className="mb-1 text-sm font-semibold">De ophaaltijd is voorbij. Vraag de winkel of het nog kan.</p>}
          <div className="mt-3">
            <Bevestig actie={markeerOpgehaald.bind(null, o.nummer)} knop="Bestelling opgehaald" stijl="knop knop-diep w-full"
              vraag="Heb je je pakket?" uitleg="Klik pas op ja als de winkel je code heeft gezien en je het pakket hebt gekregen." ja="Ja, opgehaald" />
          </div>
        </section>
      )}
      <div className="vlak mt-3 py-2"><Gegevens o={o} /></div>
    </div>
  );
}
