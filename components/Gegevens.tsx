import type { Bestelling } from '@/lib/bestellingen';
import { euro, hoofdletter, langeDatum } from '@/lib/tijd';

export function Gegevens({ o }: { o: Bestelling }) {
  const rijen = [
    ['Ordernummer', o.nummer], ['Besteld', `${o.aantal}× ${o.titel}`], ['Bedrijf', o.bedrijf], ['Betaald', euro(o.bedrag)],
    ['Ophalen bij', `${o.adres}, ${o.stad}`], ['Tijdslot', `${hoofdletter(langeDatum(o.ophaaldatum))}\n${o.begin}–${o.eind}`],
    ...(o.allergenen ? [['Allergenen', o.allergenen]] : []),
  ];
  return (
    <dl className="divide-y divide-diep/15">
      {rijen.map(([k, w]) => <div key={k} className="flex justify-between gap-4 py-2"><dt>{k}</dt><dd className="text-right font-semibold whitespace-pre-line">{w}</dd></div>)}
    </dl>
  );
}
