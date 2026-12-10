'use client';
import { useActionState } from 'react';
import { inloggen, registreren } from '@/app/acties/account';
import { CATEGORIEEN, STEDEN } from '@/lib/constanten';
import { Fout, Keuzelijst, Veld, Verstuur } from './formulier';

export function Inlogformulier({ terug }: { terug: string }) {
  const [status, actie] = useActionState(inloggen, {});
  return (
    <form action={actie} className="space-y-3">
      <input type="hidden" name="terug" value={terug} />
      <Veld naam="email" label="E-mailadres" type="email" autoComplete="email" defaultValue={status.waarden?.email} />
      <Veld naam="wachtwoord" label="Wachtwoord" type="password" autoComplete="current-password" />
      <Fout tekst={status.fout} />
      <Verstuur>Inloggen</Verstuur>
    </form>
  );
}

export function Registratieformulier({ soort, terug }: { soort: 'gebruiker' | 'bedrijf'; terug: string }) {
  const [status, actie] = useActionState(registreren, {});
  const v = status.waarden ?? {};
  const bedrijf = soort === 'bedrijf';
  return (
    <form action={actie} className="space-y-3">
      <input type="hidden" name="soort" value={soort} />
      <input type="hidden" name="terug" value={terug} />
      <Veld naam="naam" label={bedrijf ? 'Bedrijfsnaam' : 'Naam'} autoComplete={bedrijf ? 'organization' : 'name'} maxLength={100} defaultValue={v.naam} />
      {bedrijf && (
        <>
          <label className="block">
            <span className="label">Over je bedrijf</span>
            <textarea name="uitleg" required rows={2} maxLength={300} defaultValue={v.uitleg} className="veld" placeholder="Bijvoorbeeld: buurtbakker die elke ochtend zelf bakt" />
          </label>
          <Keuzelijst naam="categorie" label="Categorie" opties={CATEGORIEEN} waarde={v.categorie} leeg="Kies een categorie" />
        </>
      )}
      <div className={bedrijf ? 'grid gap-3 sm:grid-cols-2' : ''}>
        {bedrijf && <Veld naam="adres" label="Adres" autoComplete="street-address" maxLength={100} placeholder="Straat en nummer" defaultValue={v.adres} />}
        <Keuzelijst naam="stad" label="Stad" opties={STEDEN} waarde={v.stad} leeg="Kies een stad" />
      </div>
      <Veld naam="email" label="E-mailadres" type="email" autoComplete="email" defaultValue={v.email} />
      <Veld naam="wachtwoord" label="Wachtwoord" type="password" autoComplete="new-password" minLength={8} uitleg="Minstens 8 tekens" />
      <Fout tekst={status.fout} />
      <Verstuur>{bedrijf ? 'Winkel openen' : 'Account maken'}</Verstuur>
    </form>
  );
}
