# BESPARK Projectpuls – AI-prototype

Prototype voor **BESPARK** (Exploring AI, BIM jaar 2, Inholland).

**Probleem:** projectmanagers houden de voortgang van projecten bij in losse notities en berichten. Het management (MT) heeft daardoor geen actueel en eenduidig beeld van alle projecten, en problemen worden pas laat zichtbaar. (BIM-casus: *van projectinformatie naar actuele stuurinformatie*.)

**Oplossing:** een projectmanager schrijft elke week een korte update in gewone taal. De AI (Google Gemini, via een API-call) maakt daar stuurinformatie van: status, planning, budget, samenvatting, risico's, actiepunten en of het MT moet meekijken. De projectmanager controleert het voorstel en keurt het goed. Het MT ziet een portfolio-dashboard met de uitzonderingen bovenaan (management by exception).

## Rollen

| Rol | Kan |
|---|---|
| Projectmanager | Alleen zijn eigen projecten zien, updates schrijven, het AI-voorstel aanpassen en goedkeuren |
| Management (MT) | Alle projecten zien, maar alleen goedgekeurde updates. Kan niets aanpassen |

## Technologie

| Onderdeel | Gekozen |
|---|---|
| Server | Node.js + Express |
| Database | PostgreSQL (gratis database op Render) |
| AI | Google Gemini API (Flash-model). Mistral als reserve |
| Hosting | Render (publieke URL) |
| Code geschreven met | Claude (AI) |

## Beveiliging (zie ook de risicoanalyse)

1. **Prompt injection:** de update staat tussen tags en de AI mag geen opdrachten uit die tekst volgen. De server controleert elk AI-antwoord (vaste keuzes, max. 3 punten, geen links) en vraagt de AI anders om het te verbeteren. De projectmanager keurt goed en het MT ziet altijd de originele tekst.
2. **Autorisatie:** rollen (projectmanager / management). Een projectmanager ziet alleen zijn eigen projecten: een ander project geeft "niet gevonden". Ondertekende inlogcookie (HttpOnly). Wachtwoorden als scrypt-hash.
3. **XSS / onveilige output:** alle tekst van gebruikers en AI wordt ontsmet voordat hij op de pagina komt. Content-Security-Policy staat alleen eigen scripts toe.
4. **Invoercontrole:** minimale en maximale lengtes, berichten groter dan 20 kB worden geweigerd. SQL-injectie kan niet: alle queries gebruiken parameters.
5. **Rate limiting:** maximaal 10 updates per 10 minuten per gebruiker en 5 mislukte inlogpogingen per 15 minuten.
6. **Privacy (AVG):** namen van gebruikers gaan niet naar de AI; telefoonnummers, e-mailadressen en rekeningnummers in een update worden eerst vervangen. De database is alleen bereikbaar met het geheime wachtwoord dat alleen de server kent.
7. **Verantwoording:** een goedgekeurde update kan niet meer veranderen of verwijderd worden. Alles staat in het logboek.

## Online zetten op Render (Blueprint, ± 5 minuten)

1. Maak een Gemini API-sleutel: [Google AI Studio](https://aistudio.google.com/app/apikey) > **Create API key**. Kopieer hem.
2. Ga naar [Render](https://dashboard.render.com) > **New** > **Blueprint**.
3. Kies de repo **Exploring-AI** en de branch **bespark-projectpuls**. Render leest `render.yaml` en maakt de website én een gratis PostgreSQL-database.
4. Vul in:
   - `DEMO_WACHTWOORD`: verzin zelf een wachtwoord (minstens 8 tekens). Dit geldt voor de 3 demo-accounts.
   - `GEMINI_API_KEY`: de sleutel uit stap 1.
5. Klik op **Deploy Blueprint**. Na een paar minuten staat de site op `https://bespark-projectpuls-....onrender.com`.

`DATABASE_URL` vult Render zelf in. Werkt Gemini niet (bijvoorbeeld "free tier is not available")? Maak dan een gratis sleutel bij [Mistral](https://console.mistral.ai) en zet die bij **Environment** als `MISTRAL_API_KEY`: de app gebruikt Mistral dan als reserve.

Bij elke start maakt de app zelf de tabellen, de demo-accounts en 5 verzonnen voorbeeldprojecten aan. In de logs zie je of de AI aan staat. Let op: een gratis Render-site slaapt na 15 minuten zonder bezoek; de eerste keer laden duurt dan ongeveer een minuut.

## Demo-accounts

Wachtwoord: wat je bij `DEMO_WACHTWOORD` hebt ingevuld.

- `sanne@bespark.example` – projectmanager (3 projecten)
- `youssef@bespark.example` – projectmanager (2 projecten)
- `mt@bespark.example` – management

## Op je eigen computer

1. Installeer Node.js 22 of 24.
2. Kopieer `.env.example` naar `.env.local` en vul de sleutels in.
3. `yarn` en daarna `yarn dev`. Open http://localhost:3000.

## Waar staat wat?

| Bestand | Inhoud |
|---|---|
| `server.js` | Alle pagina's en knoppen, de rollen, en de AI op de achtergrond |
| `ai.js` | De opdracht (prompt) voor de AI, de API-call en de controle van het AI-antwoord |
| `beveiliging.js` | Ontsmetten van tekst, invoercontrole, inloggen, rate limiting |
| `paginas.js` | De HTML van de pagina's |
| `db/` | Tabellen, demo-accounts en voorbeeldprojecten |
