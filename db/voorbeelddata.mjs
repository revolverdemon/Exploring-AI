// Verzonnen voorbeelden: 3 steden, 9 bedrijven en 15 pakketten.
export const voorbeeldgebruiker = { email: 'gebruiker@voorbeeld.example', naam: 'Sam Voorbeeld', stad: 'Amsterdam' };

export const voorbeeldbedrijven = [
  {
    voorbeeld: 'bakker', naam: 'Bakkerij Zonnekorrel', stad: 'Amsterdam', adres: 'Voorbeeldstraat 12', categorie: 'Eten en drinken',
    uitleg: 'Buurtbakker die elke ochtend zelf bakt.', tijden: [['16:30', '17:30'], ['17:30', '18:30']],
    pakketten: [
      { titel: 'Ontbijtgeluk', prijs: 4.5, aantal: 6, allergenen: 'Gluten, Melk, Ei',
        verhaal: 'Vanochtend nog warm uit de oven, vanavond klaar voor jouw keukentafel. Dit pakket is er voor vroege vogels en uitslapers die van een goed begin houden. Genoeg voor twee, en je houdt misschien nog iets over.',
        inhoud: [{ naam: 'Croissant', aantal: 2 }, { naam: 'Volkorenbrood', aantal: 1 }, { naam: 'Krentenbol', aantal: 2 }] },
      { titel: 'Zoete middag', prijs: 5.95, aantal: 4, allergenen: 'Gluten, Melk, Ei, Noten',
        verhaal: 'Voor wie bij de koffie graag iets feestelijks heeft. Onze bakker stelde dit met een knipoog samen. Leuk om te delen met collega’s, buren of je favoriete huisgenoot.',
        inhoud: [{ naam: 'Appelpunt', aantal: 2 }, { naam: 'Amandelkoek', aantal: 2 }] },
    ],
  },
  {
    voorbeeld: 'bloemen', naam: 'Bloemenhuis Madelief', stad: 'Amsterdam', adres: 'Voorbeeldplein 4', categorie: 'Bloemen en planten',
    uitleg: 'Kleine bloemist met bloemen van het seizoen.', tijden: [['17:00', '18:00']],
    pakketten: [
      { titel: 'Kleur in huis', prijs: 6.5, aantal: 5,
        verhaal: 'Te mooi om te laten staan. Met dit pakket haal je in één keer kleur op tafel. Fijn voor jezelf na een lange week, of als je straks ergens op bezoek gaat.',
        inhoud: [{ naam: 'Tulpen (bos)', aantal: 1 }, { naam: 'Gerbera', aantal: 3 }] },
      { titel: 'Groene vingers', prijs: 8, aantal: 3,
        verhaal: 'Een klein stukje natuur voor op de vensterbank. Perfect voor beginners: wat erin zit, kan tegen een stootje. Geef het een plekje in het licht en je hebt er nog lang plezier van.',
        inhoud: [{ naam: 'Vetplantje', aantal: 2 }, { naam: 'Terracotta potje', aantal: 1 }] },
    ],
  },
  {
    voorbeeld: 'restaurant', naam: 'Eethuis De Warme Pan', stad: 'Den Haag', adres: 'Voorbeeldlaan 27', categorie: 'Eten en drinken',
    uitleg: 'Gewoon goed eten uit een open keuken.', tijden: [['20:30', '21:30']],
    pakketten: [
      { titel: 'Avond vrij', prijs: 7.5, aantal: 5, allergenen: 'Gluten, Melk, Selderij',
        verhaal: 'Vanavond niet koken, wel goed eten. Onze kok vult dit pakket met wat er in de keuken over is. Opwarmen, aan tafel en klaar. Precies goed voor één stevige eter of twee kleine.',
        inhoud: [{ naam: 'Lasagne (portie)', aantal: 1 }, { naam: 'Tomatensoep', aantal: 1 }, { naam: 'Stokbrood', aantal: 1 }] },
      { titel: 'Verrassing van de kok', prijs: 9, aantal: 3, allergenen: 'Vis, Melk, Mosterd',
        verhaal: 'Voor nieuwsgierige eters die zich graag laten verrassen. Je krijgt wat onze gasten vandaag ook op hun bord hadden. Lekker voor een rustige avond op de bank.',
        inhoud: [{ naam: 'Zalmfilet', aantal: 1 }, { naam: 'Aardappelgratin', aantal: 1 }, { naam: 'Groene salade', aantal: 1 }] },
    ],
  },
  {
    voorbeeld: 'boeken', naam: 'Boekwinkel Ezelsoor', stad: 'Den Haag', adres: 'Voorbeeldsteeg 8', categorie: 'Vrije tijd',
    uitleg: 'Nieuwe en vergeten titels voor groot en klein.', tijden: [['16:00', '17:30']],
    pakketten: [
      { titel: 'Regenachtige zondag', prijs: 10, aantal: 4,
        verhaal: 'Telefoon weg, dekentje erbij. Dit pakket is gemaakt voor mensen die graag even verdwijnen in een ander leven. Ook leuk om cadeau te geven aan iemand die alles al heeft.',
        inhoud: [{ naam: 'Roman', aantal: 1 }, { naam: 'Thriller', aantal: 1 }, { naam: 'Boekenlegger', aantal: 1 }] },
      { titel: 'Speelkwartier', prijs: 7.95, aantal: 6,
        verhaal: 'Voor kleine handen en grote fantasie. Met dit pakket is een vrije middag zo gevuld. Past goed bij kinderen van ongeveer vier tot acht jaar, en bij ouders die graag meedoen.',
        inhoud: [{ naam: 'Prentenboek', aantal: 1 }, { naam: 'Houten puzzel', aantal: 1 }, { naam: 'Kleurpotloden', aantal: 1 }] },
    ],
  },
  {
    voorbeeld: 'groente', naam: 'Groentehal Kleurrijk', stad: 'Utrecht', adres: 'Voorbeeldkade 31', categorie: 'Eten en drinken',
    uitleg: 'Elke dag vers van de veiling.', tijden: [['17:00', '18:00'], ['18:00', '19:00']],
    pakketten: [
      { titel: 'Soepdag', prijs: 3.5, aantal: 8, allergenen: 'Selderij',
        verhaal: 'Niet allemaal even recht, wel allemaal even lekker. Alles in dit pakket smaakt het best als het samen in één grote pan gaat. Fijn voor gezinnen, studentenhuizen en iedereen die graag vooruit kookt.',
        inhoud: [{ naam: 'Wortels (bos)', aantal: 1 }, { naam: 'Knolselderij', aantal: 1 }, { naam: 'Prei', aantal: 2 }] },
      { titel: 'Vitaminebom', prijs: 4, aantal: 5, allergenen: 'Geen',
        verhaal: 'Rijp, sappig en klaar om vandaag op te eten. Gooi het in een blender, door de yoghurt of eet het zo uit de hand. Goed voor sporters, snoepers en iedereen met een winterdip.',
        inhoud: [{ naam: 'Mango', aantal: 1 }, { naam: 'Banaan', aantal: 4 }, { naam: 'Sinaasappel', aantal: 3 }] },
    ],
  },
  {
    voorbeeld: 'kleding', naam: 'Kledingzaak Tweede Ronde', stad: 'Utrecht', adres: 'Voorbeeldweg 5', categorie: 'Mode',
    uitleg: 'Mode van vorig seizoen voor een eerlijke prijs.', tijden: [['15:00', '17:00']],
    pakketten: [
      { titel: 'Warm de winter door', prijs: 12.5, aantal: 4,
        verhaal: 'Voor koude fietsritten en lange wandelingen. Alles is nieuw en past bijna iedereen, dus je hoeft geen maat te kiezen. Houd het zelf, of verras iemand die het altijd koud heeft.',
        inhoud: [{ naam: 'Wollen sjaal', aantal: 1 }, { naam: 'Muts', aantal: 1 }, { naam: 'Handschoenen', aantal: 1 }] },
      { titel: 'Lekker thuis', prijs: 9.95, aantal: 5,
        verhaal: 'Voor avonden waarop je nergens meer heen hoeft. Zacht, makkelijk en precies goed voor op de bank. Een klein cadeautje voor jezelf, met een maat die voor de meeste mensen werkt.',
        inhoud: [{ naam: 'Huissokken (paar)', aantal: 2 }, { naam: 'Fleecedeken', aantal: 1 }] },
    ],
  },
  {
    voorbeeld: 'kaarsen', naam: 'Kaarsenmakerij Vlam', stad: 'Amsterdam', adres: 'Voorbeeldhof 3', categorie: 'Huis en keuken',
    uitleg: 'Kleine makerij met eigen geuren en kleuren.', tijden: [['16:00', '17:30']],
    pakketten: [
      { titel: 'Gezellige avond', prijs: 7.5, aantal: 5,
        verhaal: 'Voor lange winteravonden met een dekentje en een goed gesprek. Dit pakket brengt sfeer in huis zonder dat je de verwarming hoger hoeft te zetten. Mooi voor jezelf, of als cadeautje als je ergens gaat eten.',
        inhoud: [{ naam: 'Geurkaars vanille', aantal: 1 }, { naam: 'Dinerkaars', aantal: 4 }] },
    ],
  },
  {
    voorbeeld: 'messen', naam: 'Kookwinkel De Snijplank', stad: 'Den Haag', adres: 'Voorbeeldmarkt 15', categorie: 'Huis en keuken',
    uitleg: 'Alles voor de thuiskok, van pan tot pollepel.', tijden: [['16:00', '17:00']],
    pakketten: [
      { titel: 'Voor de thuiskok', prijs: 19.95, aantal: 3,
        verhaal: 'Voor wie graag uitgebreid aan het aanrecht staat. Alles is nieuw, alleen de doos is niet meer perfect. Na dit pakket ga je anders naar je groenten kijken. Fijn voor wie net op zichzelf woont, of voor iemand die elke zondag kookt voor de hele familie.',
        inhoud: [{ naam: 'Koksmes 20 cm', aantal: 1 }, { naam: 'Messenslijper', aantal: 1 }, { naam: 'Theedoek', aantal: 1 }] },
    ],
  },
  {
    voorbeeld: 'verzorging', naam: 'Drogisterij Zeepbel', stad: 'Utrecht', adres: 'Voorbeeldsingel 21', categorie: 'Verzorging',
    uitleg: 'Verzorging voor iedereen, met oog voor het milieu.', tijden: [['17:00', '18:00']],
    pakketten: [
      { titel: 'Even voor jezelf', prijs: 6, aantal: 6,
        verhaal: 'Een klein verwenmoment na een drukke dag. Alles in dit pakket is nieuw, het past alleen niet meer in ons schap. Leuk voor jezelf, of om cadeau te doen aan iemand die wel wat rust kan gebruiken.',
        inhoud: [{ naam: 'Handcrème', aantal: 2 }, { naam: 'Douchegel', aantal: 1 }, { naam: 'Lippenbalsem', aantal: 1 }] },
    ],
  },
];
