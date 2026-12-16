'use client';
import { useId, useRef } from 'react';
import { Verstuur } from './formulier';

// Een knop die eerst om bevestiging vraagt.
export function Bevestig({ actie, knop, stijl, vraag, uitleg, ja }: {
  actie: () => Promise<void>; knop: React.ReactNode; stijl: string; vraag: string; uitleg: string; ja: string;
}) {
  const venster = useRef<HTMLDialogElement>(null);
  const titel = useId();
  return (
    <>
      <button type="button" className={stijl} onClick={() => venster.current?.showModal()}>{knop}</button>
      <dialog ref={venster} aria-labelledby={titel} className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-2xl bg-creme p-5 text-left text-diep backdrop:bg-diep/60">
        <h2 id={titel}>{vraag}</h2>
        <p className="mt-1.5 text-sm">{uitleg}</p>
        <form action={async () => { await actie(); venster.current?.close(); }} className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className="knop knop-zacht" onClick={() => venster.current?.close()}>Annuleren</button>
          <Verstuur bezig="Bezig…">{ja}</Verstuur>
        </form>
      </dialog>
    </>
  );
}
