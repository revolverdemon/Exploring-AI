import Link from 'next/link';
import { MapPin, PackagePlus, Pause, Pencil, Play, Trash2, X } from 'lucide-react';
import { verwijderPakket, verwijderTijdslot, wisselPauze } from '@/app/acties/winkel';
import { Bevestig } from '@/components/Bevestig';
import { Leeg } from '@/components/Leeg';
import { TijdslotFormulier } from '@/components/TijdslotFormulier';
import { DAGEN } from '@/lib/constanten';
import type { Product } from '@/lib/controle';
import { vraag } from '@/lib/db';
import { eisBedrijf } from '@/lib/sessie';
import { dagNaam, euro, hoofdletter, tijdstip, vandaag } from '@/lib/tijd';

export const metadata = { title: 'Mijn winkel' };

type Pakket = { id: number; titel: string; prijs: number; aantal: number; allergenen: string | null; houdbaar_tot: string | null; inhoud: Product[]; gepauzeerd: boolean; taal: string };
type Bestelling = { nummer: number; klant: string; titel: string; aantal: number; bedrag: number; inhoud: Product[]; ophaaldatum: string; begin: string; eind: string; ophaalcode: string; opgehaald_op: Date | null };
type Tijdslot = { id: number; dag: number; begin: string; eind: string; max_bestellingen: number };

const lijst = (inhoud: Product[]) => inhoud.map((p) => `${p.aantal}× ${p.naam}`).join(', ');

export default async function Winkel({ searchParams }: { searchParams: Promise<{ geplaatst?: string }> }) {
  const b = await eisBedrijf();
  const { geplaatst } = await searchParams;
  const [pakketten, bestellingen, tijdsloten] = await Promise.all([
    vraag<Pakket>('select id, titel, prijs, aantal, allergenen, houdbaar_tot, inhoud, gepauzeerd, taal from verrassingspakketten where bedrijf_id = $1 order by aangemaakt desc, id desc', [b.id]),
    vraag<Bestelling>(
      `select o.nummer, coalesce(g.naam, 'Klant') as klant, o.titel, o.aantal, o.bedrag, o.inhoud, o.ophaaldatum,
         to_char(o.begintijd, 'HH24:MI') as begin, to_char(o.eindtijd, 'HH24:MI') as eind, o.ophaalcode, o.opgehaald_op
       from bestellingen o left join gebruikers g on g.id = o.gebruiker_id where o.bedrijf_id = $1
       order by o.opgehaald_op desc nulls first, o.ophaaldatum, o.begintijd, o.nummer limit 200`, [b.id]),
    vraag<Tijdslot>(`select id, dag, to_char(begintijd, 'HH24:MI') as begin, to_char(eindtijd, 'HH24:MI') as eind, max_bestellingen from tijdsloten where bedrijf_id = $1 order by dag, begintijd`, [b.id]),
  ]);
  const open = bestellingen.filter((o) => !o.opgehaald_op), klaar = bestellingen.filter((o) => o.opgehaald_op);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>{b.naam}</h1>
          <p className="mt-1 max-w-prose">{b.uitleg}</p>
          <p className="mt-1 flex items-center gap-1 text-sm font-medium"><MapPin size={16} aria-hidden />{b.adres}, {b.stad} ({b.categorie})</p>
        </div>
        <Link href="/winkel/nieuw" className="knop knop-fel w-full sm:w-auto"><PackagePlus size={19} aria-hidden />Nieuw pakket maken</Link>
      </div>

      {geplaatst && <p role="status" className="mt-4 rounded-xl bg-zacht px-4 py-3 font-semibold">Je pakket staat online. Klanten in {b.stad} kunnen het nu reserveren.</p>}
      {!tijdsloten.length && <p className="mt-4 rounded-xl bg-diep px-4 py-3 font-semibold text-white">Stel eerst een tijdslot in. Zonder ophaaltijd kan niemand reserveren.</p>}

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-5">
          <section>
            <h2 className="mb-2">Bestellingen ({open.length})</h2>
            {!open.length ? <Leeg titel="Nog geen bestellingen" tekst="Zodra iemand reserveert, zie je het hier." /> : (
              <ul className="space-y-2">
                {open.map((o) => (
                  <li key={o.nummer} className="vlak flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0">
                      <p className="font-semibold">{o.aantal}× {o.titel} voor {o.klant}</p>
                      <p className="text-sm">{hoofdletter(dagNaam(o.ophaaldatum))} {o.begin}–{o.eind}, order {o.nummer}, {euro(o.bedrag)} betaald</p>
                      <p className="text-sm">Per pakket: {lijst(o.inhoud)}</p>
                    </div>
                    <p className="rounded-xl bg-zacht px-3 py-1.5 font-kop text-lg font-bold tracking-widest"><span className="sr-only">Ophaalcode </span>{o.ophaalcode}</p>
                  </li>
                ))}
              </ul>
            )}
            {klaar.length > 0 && (
              <details className="mt-2">
                <summary className="text-sm font-semibold underline">Opgehaald ({klaar.length})</summary>
                <ul className="mt-2 divide-y divide-diep/15 text-sm">
                  {klaar.map((o) => <li key={o.nummer} className="flex justify-between gap-3 py-1.5"><span>{o.aantal}× {o.titel} voor {o.klant}</span><span className="text-right">{tijdstip(o.opgehaald_op!)}</span></li>)}
                </ul>
              </details>
            )}
          </section>

          <section>
            <h2 className="mb-2">Pakketten ({pakketten.length})</h2>
            {!pakketten.length ? <Leeg titel="Nog geen pakketten" tekst="Maak je eerste pakket van wat je vandaag over hebt." /> : (
              <ul className="space-y-2">
                {pakketten.map((p) => {
                  const verlopen = p.houdbaar_tot !== null && p.houdbaar_tot < vandaag();
                  const stand = verlopen ? 'Over datum' : p.gepauzeerd ? 'Gepauzeerd' : p.aantal ? 'Online' : 'Uitverkocht';
                  return (
                    <li key={p.id} className="vlak">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold">{p.titel}{p.taal === 'en' && <span className="ml-1.5 text-sm font-normal"> (English)</span>}</p>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${stand === 'Online' ? 'bg-diep text-creme' : 'bg-rood text-white'}`}>{stand}</span>
                      </div>
                      <p className="text-sm">{euro(p.prijs)}, nog {p.aantal} beschikbaar{p.houdbaar_tot && `, houdbaar t/m ${dagNaam(p.houdbaar_tot)}`}</p>
                      <p className="text-sm">Geheime inhoud: {lijst(p.inhoud)}</p>
                      <div className="mt-2.5 grid grid-cols-3 gap-1.5 max-sm:[&_.knop]:w-full max-sm:[&_.knop]:px-2 max-sm:[&_svg]:hidden sm:flex sm:gap-2">
                        <Link href={`/winkel/pakket/${p.id}`} className="knop knop-zacht knop-klein"><Pencil size={16} aria-hidden />Aanpassen</Link>
                        <form action={wisselPauze.bind(null, p.id)}>
                          <button className="knop knop-zacht knop-klein">{p.gepauzeerd ? <><Play size={16} aria-hidden />Hervatten</> : <><Pause size={16} aria-hidden />Pauzeren</>}</button>
                        </form>
                        <Bevestig actie={verwijderPakket.bind(null, p.id)} stijl="knop knop-zacht knop-klein" knop={<><Trash2 size={16} aria-hidden />Verwijderen</>}
                          vraag="Pakket verwijderen?" uitleg={`"${p.titel}" verdwijnt uit je winkel. Bestellingen die al betaald zijn, blijven staan.`} ja="Verwijderen" />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section className="vlak">
          <h2>Tijdsloten</h2>
          {!tijdsloten.length ? <p className="mt-1 mb-3 text-sm">Kies wanneer klanten hun pakket kunnen ophalen.</p> : (
            <ul className="mt-2 mb-3 max-h-72 divide-y divide-diep/15 overflow-y-auto">
              {tijdsloten.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 py-1 text-sm">
                  <span><strong>{hoofdletter(DAGEN[t.dag - 1])}</strong> {t.begin}–{t.eind}, max. {t.max_bestellingen}</span>
                  <form action={verwijderTijdslot.bind(null, t.id)}>
                    <button aria-label={`Verwijder ${DAGEN[t.dag - 1]} ${t.begin}`} className="grid size-8 place-items-center rounded-full hover:bg-zacht"><X size={16} /></button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <TijdslotFormulier />
        </section>
      </div>
    </div>
  );
}
