'use client';
import { useRef, useState, useTransition } from 'react';
import { ArrowLeft, Lock, Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { maakVoorbeeld, plaatsPakket } from '@/app/acties/winkel';
import { MAX_TITEL, MAX_WOORDEN, MIN_STUKS, TALEN, type Taal } from '@/lib/constanten';
import { telWoorden, type Invoer, type Voorbeeld } from '@/lib/controle';
import { euro } from '@/lib/tijd';
import { EtenVelden } from './EtenVelden';
import { Fout } from './formulier';
import { Tas } from './Tas';
import { Teller } from './Teller';

type Rij = { id: number; naam: string; aantal: number };

export function PakketMaker({ bedrijf, categorie, altijdEten, vanaf }: { bedrijf: string; categorie: string; altijdEten: boolean; vanaf: string }) {
  const volgende = useRef(1);
  const [rijen, zetRijen] = useState<Rij[]>([{ id: 0, naam: '', aantal: 1 }]);
  const [prijs, zetPrijs] = useState('');
  const [aantal, zetAantal] = useState(3);
  const [isEten, zetIsEten] = useState(altijdEten);
  const [taal, zetTaal] = useState<Taal>('nl');
  const [eten, zetEten] = useState({ allergenen: [] as string[], houdbaarTot: '' });
  const [voorbeeld, zetVoorbeeld] = useState<Voorbeeld>();
  const [bewerken, zetBewerken] = useState(false);
  const [fout, zetFout] = useState<string>();
  const [bezig, start] = useTransition();

  const invoer: Invoer = {
    producten: rijen.filter((r) => r.naam.trim()).map(({ naam, aantal }) => ({ naam: naam.trim().replace(/\s+/g, ' '), aantal })),
    prijs: Number(prijs.replace(',', '.')), aantal, isEten, taal, ...eten,
  };
  const wijzig = (id: number, deel: Partial<Rij>) => zetRijen((r) => r.map((x) => (x.id === id ? { ...x, ...deel } : x)));
  const nieuweRij = () => zetRijen((r) => [...r, { id: volgende.current++, naam: '', aantal: 1 }]);

  const vraagAI = () => start(async () => {
    zetFout(undefined);
    const uit = await maakVoorbeeld(invoer, voorbeeld?.titel);
    if (uit.voorbeeld) { zetVoorbeeld(uit.voorbeeld); zetBewerken(false); scrollTo({ top: 0 }); }
    zetFout(uit.fout);
  });
  const plaats = () => start(async () => zetFout((await plaatsPakket(invoer, voorbeeld!))?.fout));

  if (!voorbeeld) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); vraagAI(); }} className="space-y-4">
        <section className="vlak">
          <h2>Wat heb je over?</h2>
          <ul className="mt-3 space-y-2">
            {rijen.map((r, i) => (
              <li key={r.id} className="flex items-center gap-1.5">
                <input aria-label={`Product ${i + 1}`} placeholder="Productnaam" maxLength={60} value={r.naam} autoFocus={i > 0} className="veld min-w-0 flex-1"
                  onChange={(e) => wijzig(r.id, { naam: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (r.naam.trim()) nieuweRij(); } }} />
                <Teller waarde={r.aantal} zet={(n) => wijzig(r.id, { aantal: n })} wat={r.naam || `product ${i + 1}`} />
                <button type="button" aria-label={`Verwijder ${r.naam || `product ${i + 1}`}`} disabled={rijen.length === 1}
                  onClick={() => zetRijen((x) => x.filter((y) => y.id !== r.id))} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-zacht disabled:invisible"><X size={18} /></button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={nieuweRij} className="knop knop-zacht knop-klein mt-3"><Plus size={18} aria-hidden />Product toevoegen</button>
        </section>

        <section className="vlak flex flex-wrap gap-x-8 gap-y-3">
          <label>
            <span className="label">Prijs per pakket</span>
            <span className="relative block w-32"><span className="absolute top-2.5 left-3">€</span>
              <input inputMode="decimal" required placeholder="5,00" value={prijs} onChange={(e) => zetPrijs(e.target.value)} className="veld pl-8" /></span>
          </label>
          <div><span className="label">Aantal pakketten</span><div className="flex h-11 items-center"><Teller waarde={aantal} zet={zetAantal} max={500} wat="pakketten" /></div></div>
          <fieldset>
            <legend className="label">Taal van het pakket</legend>
            <div className="flex h-11 items-center gap-1.5">
              {(Object.keys(TALEN) as Taal[]).map((t) => (
                <label key={t} className="keuze"><input type="radio" name="taal" checked={taal === t} onChange={() => zetTaal(t)} className="sr-only" />{TALEN[t]}</label>
              ))}
            </div>
          </fieldset>
          {!altijdEten && (
            <fieldset>
              <legend className="label">Zit er eten of drinken in?</legend>
              <div className="flex h-11 items-center gap-1.5">
                {[true, false].map((w) => (
                  <label key={String(w)} className="keuze"><input type="radio" name="eten" checked={isEten === w} onChange={() => zetIsEten(w)} className="sr-only" />{w ? 'Ja' : 'Nee'}</label>
                ))}
              </div>
            </fieldset>
          )}
        </section>

        {isEten && <section className="vlak"><EtenVelden {...eten} vanaf={vanaf} bijWijziging={zetEten} /></section>}

        <Fout tekst={fout} />
        <button disabled={bezig} className="knop knop-fel w-full"><Sparkles size={19} aria-hidden />{bezig ? 'De AI stelt je pakket samen…' : 'Maak mijn pakket'}</button>
      </form>
    );
  }

  const woorden = telWoorden(voorbeeld.verhaal);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-diep/15 bg-white">
          <Tas categorie={categorie} className="h-28" />
          <div className="p-4">
            <p className="text-sm font-medium">Zo ziet de klant het, bij {bedrijf} ({TALEN[taal]})</p>
            {bewerken ? (
              <div className="mt-2 space-y-2">
                <input aria-label="Titel" maxLength={MAX_TITEL} value={voorbeeld.titel} onChange={(e) => zetVoorbeeld({ ...voorbeeld, titel: e.target.value })} className="veld font-semibold" />
                <textarea aria-label="Verhaal" rows={7} value={voorbeeld.verhaal} onChange={(e) => zetVoorbeeld({ ...voorbeeld, verhaal: e.target.value })} className="veld" />
                <p className={`text-xs ${woorden > MAX_WOORDEN ? 'font-semibold text-fout' : ''}`}>{woorden} van maximaal {MAX_WOORDEN} woorden</p>
              </div>
            ) : (
              <><h2 className="mt-1">{voorbeeld.titel}</h2><p className="mt-1.5">{voorbeeld.verhaal}</p></>
            )}
            <p className="mt-3 font-semibold">{euro(invoer.prijs)} per pakket, {aantal} beschikbaar</p>
            {isEten && <p className="text-sm">Allergenen: {eten.allergenen.join(', ')}</p>}
          </div>
        </section>

        <section className="rounded-2xl bg-diep p-4 text-white">
          <h2 className="flex items-center gap-2"><Lock size={18} aria-hidden />Geheime inhoud</h2>
          <p className="mt-1 text-sm text-zacht">Alleen jij ziet dit. Stop dit in elk pakket (minstens {MIN_STUKS} stuks):</p>
          <ul className="mt-3 divide-y divide-white/20">
            {invoer.producten.filter((p, i, a) => a.findIndex((x) => x.naam.toLowerCase() === p.naam.toLowerCase()) === i).map(({ naam }) => {
              const totaal = invoer.producten.filter((p) => p.naam.toLowerCase() === naam.toLowerCase()).reduce((t, p) => t + p.aantal, 0);
              const max = Math.floor(totaal / aantal);
              const nu = voorbeeld.inhoud.find((x) => x.naam === naam)?.aantal ?? 0;
              if (!bewerken && !nu) return null;
              const zet = (n: number) => zetVoorbeeld({ ...voorbeeld, inhoud: [...voorbeeld.inhoud.filter((x) => x.naam !== naam), { naam, aantal: n }].filter((x) => x.aantal) });
              return (
                <li key={naam} className="flex items-center justify-between gap-3 py-2">
                  <span><span className="font-semibold">{naam}</span><span className="block text-xs text-zacht">{nu * aantal} van {totaal} uit je voorraad</span></span>
                  {bewerken ? <div className="rounded-full bg-white text-diep"><Teller waarde={nu} zet={zet} min={0} max={max} wat={naam} /></div> : <span className="font-kop text-xl font-bold">{nu}×</span>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <Fout tekst={fout} />
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <button onClick={vraagAI} disabled={bezig} className="knop knop-zacht"><RefreshCw size={18} aria-hidden className={bezig ? 'animate-spin' : ''} />Opnieuw maken</button>
        <button onClick={() => zetBewerken(!bewerken)} disabled={bezig} className="knop knop-zacht">{bewerken ? 'Klaar' : 'Aanpassen'}</button>
        <button onClick={plaats} disabled={bezig} className="knop knop-fel col-span-2 sm:flex-1">{bezig ? 'Even geduld…' : 'Plaatsen'}</button>
      </div>
      <button onClick={() => { zetVoorbeeld(undefined); zetFout(undefined); }} disabled={bezig} className="inline-flex items-center gap-1.5 text-sm font-semibold underline"><ArrowLeft size={16} aria-hidden />Terug naar mijn voorraad</button>
    </div>
  );
}
