export const SITE_NAAM = 'Verrassingspakket';

export const STEDEN = ['Amsterdam', 'Den Haag', 'Utrecht'];

export const CATEGORIEEN = [
  'Eten en drinken', 'Huis en keuken', 'Bloemen en planten', 'Mode', 'Verzorging', 'Vrije tijd', 'Overig',
];

// Bij deze bedrijven is een pakket altijd eten. De rest geeft het zelf aan.
export const ALTIJD_ETEN = ['Eten en drinken'];

// De 14 allergenen die volgens de EU-regels vermeld moeten worden.
export const ALLERGENEN = [
  'Gluten', 'Melk', 'Ei', 'Noten', 'Pinda', 'Soja', 'Vis', 'Schaaldieren',
  'Weekdieren', 'Selderij', 'Mosterd', 'Sesam', 'Sulfiet', 'Lupine',
];

export const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];

export const MAX_WOORDEN = 80;
export const MIN_STUKS = 3; // een pakket bevat minstens 3 producten (stuks in totaal)

export const TALEN = { nl: 'Nederlands', en: 'English' } as const;
export type Taal = keyof typeof TALEN;
export const MAX_TITEL = 50;
