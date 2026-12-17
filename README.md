# Verrassingspakket

Website waarop winkels hun overgebleven voorraad verkopen als verrassingspakket.
Klanten reserveren, betalen (demo) en halen op met een code.

Gemaakt met Next.js, Tailwind CSS en Supabase. De AI-bot gebruikt Gemini (of Mistral als er geen Gemini-sleutel is).

## Sleutels

| Naam | Waar vind je hem? | Waarvoor? |
|---|---|---|
| `DATABASE_URL` | Supabase > **Connect** > **Session pooler** | Database |
| `SUPABASE_SECRET_KEY` | Supabase > **Settings** > **API Keys** > Secret keys | Registreren en inloggen |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com) > **Get API key**, met betaalaccount | AI-bot |
| `GEMINI_MODEL` | Niet verplicht. Leeg = nieuwste Gemini Flash | AI-bot |
| `MISTRAL_API_KEY` | Niet verplicht. Alleen als er geen Gemini-sleutel is | AI-bot |
| `DEMO_WACHTWOORD` | Verzin je zelf (minstens 8 tekens), niet verplicht | Inloggen bij de voorbeeldwinkels |

Deze sleutels staan alleen op de server. Zet ze nooit op GitHub.

## Online op Render

Zet de sleutels bij **Environment** en kies **Save, rebuild, and deploy**.
Bij elke start maakt de site zelf de tabellen en de voorbeelddata aan. De logs melden welke sleutel nog ontbreekt.

## Op je eigen computer

1. Installeer [Node.js](https://nodejs.org) versie 24.
2. Kopieer `.env.example` naar `.env.local` en vul de sleutels in.
3. Voer in de projectmap uit: `npm install` en daarna `npm run dev`.
4. Open http://localhost:3000.

## Voorbeeldaccounts

Bestaan alleen als `DEMO_WACHTWOORD` is ingevuld. Dat is voor al deze accounts het wachtwoord.

- Gebruiker: `gebruiker@voorbeeld.example`
- Winkels: `bakker@`, `bloemen@`, `kaarsen@`, `restaurant@`, `boeken@`, `messen@`, `groente@`, `kleding@` en `verzorging@voorbeeld.example`

## Waar staat wat?

| Map | Inhoud |
|---|---|
| `app/` | De pagina's. In `app/acties/` staat wat er op de server gebeurt |
| `components/` | Onderdelen van pagina's, zoals kaarten en formulieren |
| `lib/` | Regels, AI-bot (`ai.ts`), inloggen en database |
| `db/` | Tabellen (`tabellen.sql`) en voorbeelddata |

## Voor de docent

Op de homepagina en de inlogpagina staan twee knoppen: **Als klant** en **Als bedrijf** (Bakkerij Zonnekorrel). Daarmee kom je binnen zonder in te loggen. Het wachtwoord van deze voorbeeldaccounts kent alleen de server.
