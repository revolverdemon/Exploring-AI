'use client';
import { useFormStatus } from 'react-dom';
import { CircleAlert } from 'lucide-react';

export function Fout({ tekst }: { tekst?: string }) {
  if (!tekst) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-fout/10 px-3 py-2.5 text-sm font-medium text-fout">
      <CircleAlert size={18} className="mt-px shrink-0" aria-hidden />{tekst}
    </p>
  );
}

export function Veld({ naam, label, uitleg, ...rest }: { naam: string; label: string; uitleg?: string } & React.ComponentProps<'input'>) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input name={naam} required className="veld" {...rest} />
      {uitleg && <span className="mt-1 block text-xs text-diep/75">{uitleg}</span>}
    </label>
  );
}

export function Keuzelijst({ naam, label, opties, waarde, leeg }: { naam: string; label: string; opties: string[]; waarde?: string; leeg: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select key={waarde} name={naam} required defaultValue={waarde ?? ''} className="veld">
        <option value="" disabled>{leeg}</option>
        {opties.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}

export function Verstuur({ children, bezig = 'Even geduld…', className = 'knop knop-fel w-full' }: { children: React.ReactNode; bezig?: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{pending ? bezig : children}</button>;
}
