import { PackageOpen } from 'lucide-react';

export function Leeg({ titel, tekst, children }: { titel: string; tekst: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-zacht p-4">
      <PackageOpen size={36} strokeWidth={1.5} aria-hidden />
      <div className="min-w-48 flex-1"><p className="font-kop text-lg font-bold">{titel}</p><p className="text-sm">{tekst}</p></div>
      {children}
    </div>
  );
}
