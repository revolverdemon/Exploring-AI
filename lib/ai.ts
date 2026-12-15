import 'server-only';
import { MAX_TITEL, MAX_WOORDEN } from './constanten';
import { controleerInhoud, controleerTekst, controleerVoorraad, geheimeWoorden, type Invoer, type Voorbeeld } from './controle';
import { Melding } from './melding';
import { euro } from './tijd';
import type { Bedrijf } from './sessie';

type Antwoord = { titel: string; verhaal: string; inhoud: { nr: number; aantal: number }[] };

// De AI stelt een pakket samen. Daarna controleren we het zelf; klopt het niet, dan moet de AI het verbeteren.
export async function maakPakketMetAI(bedrijf: Bedrijf, invoer: Invoer, vorigeTitel?: string): Promise<Voorbeeld> {
  const voorraad = controleerVoorraad(invoer.producten, invoer.aantal);
  const bruikbaar = voorraad.filter((p) => p.max > 0);
  const geheim = geheimeWoorden(voorraad);

  const opdracht = `Je helpt een winkel om overgebleven voorraad te verkopen als verrassingspakket, zodat er minder wordt weggegooid.
Bedrijf: ${bedrijf.naam} (${bedrijf.categorie}). Over het bedrijf: ${bedrijf.uitleg}
Er komen ${invoer.aantal} gelijke pakketten van ${euro(invoer.prijs)} per stuk.

Voorraad. "max" is het hoogste aantal dat in één pakket mag:
${bruikbaar.map((p, i) => `nr ${i + 1}: ${p.naam} (max ${p.max})`).join('\n')}

Doe dit:
1. Kies producten die goed bij elkaar passen en eerlijk zijn voor de prijs. Gebruik alleen nummers uit de lijst en ga nooit boven max.
2. Schrijf een vrolijke titel van maximaal ${MAX_TITEL} tekens.
3. Schrijf een kort, mooi verhaal in het Nederlands van 35 tot 60 woorden: waarom dit een goed pakket is en bij wie het past.
   Spreek de klant aan met "je". Verzin geen feiten over gezondheid, herkomst of korting.
4. De inhoud is geheim. Noem in titel en verhaal geen enkel product. Gebruik deze woorden niet, ook niet als deel van een ander woord: ${geheim.join(', ')}.
${vorigeTitel ? `5. Maak iets duidelijk anders dan het vorige voorstel "${vorigeTitel}".\n` : ''}
Antwoord alleen met JSON: {"titel": "...", "verhaal": "...", "inhoud": [{"nr": 1, "aantal": 2}]}`;

  const berichten = [{ role: 'user', content: opdracht }];
  for (let poging = 1; poging <= 3; poging++) {
    const tekst = await (process.env.GEMINI_API_KEY ? vraagGemini(berichten) : vraagMistral(berichten));
    try {
      const a = JSON.parse(tekst) as Antwoord;
      if (!Array.isArray(a.inhoud)) throw new Melding('De lijst "inhoud" ontbreekt.');
      const inhoud = controleerInhoud(a.inhoud.map((x) => ({ naam: bruikbaar[x.nr - 1]?.naam ?? `nr ${x.nr}`, aantal: x.aantal })), voorraad);
      return { ...controleerTekst(a.titel, a.verhaal, voorraad), inhoud };
    } catch (e) {
      if (!(e instanceof Melding || e instanceof SyntaxError)) throw e;
      console.warn(`AI-voorstel ${poging} afgekeurd: ${e.message}`);
      berichten.push({ role: 'assistant', content: tekst }, { role: 'user', content: `Dit klopt nog niet: ${e.message} Verbeter het en antwoord weer alleen met JSON.` });
    }
  }
  throw new Melding('De AI kwam niet met een goed pakket. Probeer het opnieuw of pas je voorraad aan.');
}

async function vraagMistral(berichten: { role: string; content: string }[]): Promise<string> {
  const sleutel = process.env.MISTRAL_API_KEY;
  if (!sleutel) throw new Melding('De AI-bot werkt nog niet: vul GEMINI_API_KEY of MISTRAL_API_KEY in op de server.');
  let r: Response;
  try {
    r = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sleutel}` },
      body: JSON.stringify({ model: 'mistral-small-latest', temperature: 0.8, max_tokens: 800, response_format: { type: 'json_object' }, messages: berichten }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new Melding('De AI reageert niet. Probeer het zo opnieuw.');
  }
  if (!r.ok) {
    console.error(`Mistral ${r.status}:`, (await r.text()).slice(0, 300));
    if (r.status === 401) throw new Melding('De AI-sleutel klopt niet. Controleer MISTRAL_API_KEY op de server.');
    if (r.status === 429) throw new Melding('De AI is even te druk. Wacht een minuut en probeer het opnieuw.');
    throw new Melding('De AI heeft een storing. Probeer het later opnieuw.');
  }
  const data = await r.json();
  return String(data.choices?.[0]?.message?.content ?? '');
}

// Gemini: gebruikt GEMINI_MODEL als die is ingevuld, anders het nieuwste stabiele Flash-model van Google.
let geminiModel: string | undefined;

async function kiesGeminiModel(sleutel: string): Promise<string> {
  if (process.env.GEMINI_MODEL) return process.env.GEMINI_MODEL.replace(/^models\//, '');
  if (geminiModel) return geminiModel;
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
    headers: { 'x-goog-api-key': sleutel }, signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) await geminiFout(r);
  const { models = [] } = (await r.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  const versie = (naam: string) => (naam.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] ?? '0').split('.').map(Number);
  const kandidaten = models
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /^gemini-\d+(\.\d+)?-flash$/.test(n)) // stabiel: geen preview, lite, latest, image of audio
    .sort((a, b) => { const [x, y] = [versie(a), versie(b)]; return y[0] - x[0] || (y[1] ?? 0) - (x[1] ?? 0); });
  if (!kandidaten.length) throw new Melding('Geen geschikt Gemini-model gevonden. Vul GEMINI_MODEL in op de server.');
  console.log(`Gemini-model: ${kandidaten[0]}`);
  return (geminiModel = kandidaten[0]);
}

async function geminiFout(r: Response): Promise<never> {
  const tekst = (await r.text()).slice(0, 400);
  console.error(`Gemini ${r.status}:`, tekst);
  if (/API_KEY_INVALID|API key not valid/i.test(tekst) || r.status === 401) throw new Melding('De AI-sleutel klopt niet. Controleer GEMINI_API_KEY op de server.');
  if (r.status === 403) throw new Melding('Deze Gemini-sleutel mag de AI niet gebruiken. Controleer je project in Google AI Studio.');
  if (r.status === 404) throw new Melding('Het Gemini-model bestaat niet (meer). Pas GEMINI_MODEL aan of laat het leeg.');
  if (r.status === 429) throw new Melding('De AI is even te druk of je tegoed is op. Wacht een minuut en probeer het opnieuw.');
  throw new Melding('De AI heeft een storing. Probeer het later opnieuw.');
}

async function vraagGemini(berichten: { role: string; content: string }[]): Promise<string> {
  const sleutel = process.env.GEMINI_API_KEY!;
  let r: Response;
  try {
    const model = await kiesGeminiModel(sleutel);
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': sleutel },
      body: JSON.stringify({
        contents: berichten.map((b) => ({ role: b.role === 'assistant' ? 'model' : 'user', parts: [{ text: b.content }] })),
        generationConfig: { temperature: 0.8, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch (e) {
    if (e instanceof Melding) throw e;
    throw new Melding('De AI reageert niet. Probeer het zo opnieuw.');
  }
  if (!r.ok) await geminiFout(r);
  const data = await r.json();
  const delen: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
  return delen.filter((d) => !d.thought).map((d) => d.text ?? '').join('');
}
