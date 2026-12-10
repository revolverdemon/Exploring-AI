// Nagebootste betaling. Er gaat geen geld om en er worden geen betaalgegevens gevraagd of bewaard.
export const TESTKAARTEN = [
  { id: 'lukt', naam: 'Testkaart met saldo', uitleg: 'De betaling lukt' },
  { id: 'mislukt', naam: 'Testkaart zonder saldo', uitleg: 'De betaling wordt geweigerd' },
];
export const demoBetaling = (kaart: string) => kaart === 'lukt';
