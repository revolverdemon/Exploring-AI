// De webserver: alle pagina's en wat er gebeurt als je op een knop drukt.
import express from 'express';
import { BUDGET, PLANNING, STATUSSEN, analyseer, welkeAI } from './ai.js';
import {
  Melding, controleerUpdate, leesInlog, maakHash, regel,
  telPoging, teVaak, veiligeHeaders, vereisRol, wachtwoordKlopt, zetInlog,
} from './beveiliging.js';
import { log, vraag, zetKlaar } from './db/database.js';
import * as paginas from './paginas.js';

const app = express();
app.set('trust proxy', 1); // Render zet een proxy voor de app: zo zien we het echte IP-adres
app.disable('x-powered-by');
app.use(veiligeHeaders);
app.use(express.static(new URL('./public', import.meta.url).pathname, { maxAge: '1h' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' })); // te grote berichten worden geweigerd
app.use((req, res, next) => { req.body ??= {}; next(); });

const ip = (req) => req.ip ?? 'onbekend';
const stuur = (res, inhoud, status = 200) => res.status(status).type('html').send(String(inhoud));
const geldigId = (tekst) => (/^\d{1,9}$/.test(tekst) ? Number(tekst) : null);
const startpagina = (gebruiker) => (gebruiker.rol === 'management' ? '/management' : '/projecten');

app.get('/gezond', (req, res) => res.send('ok'));

// ---------- Openbaar ----------
app.get('/', (req, res) => {
  const gebruiker = leesInlog(req);
  return gebruiker ? res.redirect(startpagina(gebruiker)) : stuur(res, paginas.start());
});
app.get('/privacy', (req, res) => stuur(res, paginas.privacy()));

app.get('/inloggen', (req, res) => {
  const gebruiker = leesInlog(req);
  return gebruiker ? res.redirect(startpagina(gebruiker)) : stuur(res, paginas.inloggen());
});

app.post('/inloggen', async (req, res) => {
  // Rate limiting: na 5 mislukte pogingen 15 minuten wachten (tegen het raden van wachtwoorden).
  if (teVaak('inlog', ip(req), 5, 15)) {
    return stuur(res, paginas.inloggen({ fout: 'Te veel mislukte pogingen. Wacht 15 minuten en probeer het opnieuw.' }), 429);
  }
  const email = String(req.body.email ?? '').trim().toLowerCase().slice(0, 120);
  const wachtwoord = String(req.body.wachtwoord ?? '').slice(0, 200);
  const [g] = await vraag('select id, naam, rol, wachtwoord_hash from gebruikers where email = $1', [email]);
  const klopt = g ? await wachtwoordKlopt(wachtwoord, g.wachtwoord_hash) : (await maakHash(wachtwoord), false);
  if (!klopt) {
    telPoging('inlog', ip(req));
    await log('systeem', 'Mislukte inlogpoging');
    // Zelfde melding of het e-mailadres bestaat of niet: zo verraad je niet welke accounts er zijn.
    return stuur(res, paginas.inloggen({ fout: 'E-mailadres of wachtwoord klopt niet.', email }), 401);
  }
  zetInlog(res, g);
  await log(g.naam, 'Ingelogd');
  res.redirect(303, startpagina(g));
});

// Demo-knoppen: met één klik inloggen als demo-account (alleen verzonnen data). Uit te zetten met DEMO_KNOPPEN=uit.
const DEMO_ACCOUNTS = { sanne: 'sanne@bespark.example', youssef: 'youssef@bespark.example', mt: 'mt@bespark.example' };
app.post('/demo/:wie', async (req, res) => {
  const email = DEMO_ACCOUNTS[req.params.wie];
  if (process.env.DEMO_KNOPPEN === 'uit' || !email) return stuur(res, paginas.inloggen({ fout: 'Deze demo-knop bestaat niet.' }), 404);
  const [g] = await vraag('select id, naam, rol from gebruikers where email = $1', [email]);
  if (!g) return stuur(res, paginas.inloggen({ fout: 'Dit demo-account bestaat niet.' }), 404);
  zetInlog(res, g);
  await log(g.naam, 'Ingelogd met demo-knop');
  res.redirect(303, startpagina(g));
});

app.post('/uitloggen', (req, res) => {
  res.clearCookie('sessie', { path: '/' });
  stuur(res, paginas.inloggen({ melding: 'Je bent uitgelogd.' }));
});

// ---------- Projectmanager ----------
app.use(['/projecten', '/updates'], vereisRol('projectmanager'));

// Autorisatie: een projectmanager krijgt alleen zijn EIGEN projecten en updates terug.
// Een project van iemand anders geeft "niet gevonden", zodat je niet eens weet dat het bestaat.
async function eigenProject(req, id) {
  if (!id) return null;
  const [p] = await vraag(
    `select p.*, g.naam as pm_naam from projecten p join gebruikers g on g.id = p.projectmanager_id
     where p.id = $1 and p.projectmanager_id = $2`, [id, req.gebruiker.id]);
  return p ?? null;
}
async function eigenUpdate(req, id) {
  if (!id) return null;
  const [u] = await vraag(
    `select u.*, p.naam as project_naam from updates u join projecten p on p.id = u.project_id
     where u.id = $1 and p.projectmanager_id = $2`, [id, req.gebruiker.id]);
  return u ?? null;
}
const nietGevonden = (req, res) => stuur(res, paginas.fout('Niet gevonden', 'Dit project of deze update bestaat niet, of je hebt er geen toegang toe.', req.gebruiker), 404);

app.get('/projecten', async (req, res) => {
  const projecten = await vraag(
    `select p.*, laatst.status, laatst.samenvatting,
            (select count(*) from updates x where x.project_id = p.id and not x.goedgekeurd) as open,
            exists (select 1 from updates x where x.project_id = p.id and x.ai_status in ('wacht', 'bezig')) as bezig
     from projecten p
     left join lateral (select status, samenvatting from updates where project_id = p.id and goedgekeurd
                        order by goedgekeurd_op desc limit 1) laatst on true
     where p.projectmanager_id = $1 order by p.naam`, [req.gebruiker.id]);
  stuur(res, paginas.mijnProjecten({ gebruiker: req.gebruiker, projecten }));
});

async function toonProject(req, res, p, extra = {}, status = 200) {
  const alleenGoedgekeurd = req.gebruiker.rol === 'management';
  const updates = await vraag(
    `select * from updates where project_id = $1 ${alleenGoedgekeurd ? 'and goedgekeurd' : ''} order by ingediend desc limit 20`, [p.id]);
  const logboek = await vraag('select tijd, wie, actie from logboek where project_id = $1 order by tijd desc limit 30', [p.id]);
  stuur(res, paginas.project({ gebruiker: req.gebruiker, p, updates, logboek, ...extra }), status);
}

app.get('/projecten/:id', async (req, res) => {
  const p = await eigenProject(req, geldigId(req.params.id));
  if (!p) return nietGevonden(req, res);
  toonProject(req, res, p, { opgeslagen: req.query.opgeslagen === '1' ? 'Opgeslagen.' : req.query.opgeslagen === 'goed' ? 'Goedgekeurd: het MT ziet deze update nu.' : null });
});

app.post('/projecten/:id/updates', async (req, res) => {
  const p = await eigenProject(req, geldigId(req.params.id));
  if (!p) return nietGevonden(req, res);
  // Rate limiting: maximaal 10 updates per 10 minuten per gebruiker (elke update is een AI-call en kost geld).
  if (teVaak('update', `g${req.gebruiker.id}`, 10, 10)) {
    return toonProject(req, res, p, { fout: 'Je hebt veel updates gestuurd. Wacht 10 minuten en probeer het opnieuw.', nieuweTekst: req.body.tekst }, 429);
  }
  let tekst;
  try { tekst = controleerUpdate(req.body); } catch (e) {
    if (e instanceof Melding) return toonProject(req, res, p, { fout: e.message, nieuweTekst: req.body.tekst }, 400);
    throw e;
  }
  telPoging('update', `g${req.gebruiker.id}`);
  await vraag('insert into updates (project_id, auteur_id, tekst) values ($1, $2, $3)', [p.id, req.gebruiker.id, tekst]);
  await log(req.gebruiker.naam, 'Nieuwe update ingediend', p.id);
  startAnalyses();
  res.redirect(303, `/projecten/${p.id}`);
});

const regels = (tekst) => String(tekst ?? '').split(/\r?\n/).map((r) => regel(r)).filter(Boolean);

app.post('/updates/:id', async (req, res) => {
  const u = await eigenUpdate(req, geldigId(req.params.id));
  if (!u) return nietGevonden(req, res);
  const p = await eigenProject(req, u.project_id);
  const b = req.body;
  const invoer = {
    status: STATUSSEN.includes(b.status) ? b.status : null,
    planning: PLANNING.includes(b.planning) ? b.planning : null,
    budget: BUDGET.includes(b.budget) ? b.budget : null,
    samenvatting: regel(b.samenvatting, 300),
    risicos: regels(b.risicos),
    acties: regels(b.acties),
    escalatie: b.escalatie === 'ja',
    escalatie_reden: regel(b.escalatie_reden, 200),
  };
  const goedkeuren = b.actie === 'goedkeuren';
  // Mens in de lus: pas goedkeuren als alles klopt en compleet is.
  const fout = u.goedgekeurd ? 'Deze update is al goedgekeurd en kan niet meer veranderen.'
    : !invoer.status || !invoer.planning || !invoer.budget ? 'Kies een status, planning en budget.'
      : invoer.risicos.length > 3 || invoer.acties.length > 3 ? 'Gebruik maximaal 3 risico\'s en 3 actiepunten.'
        : goedkeuren && !invoer.samenvatting ? 'Schrijf een samenvatting voor het MT.'
          : goedkeuren && invoer.escalatie && !invoer.escalatie_reden ? 'Schrijf waarom het MT hiervan moet weten.'
            : null;
  if (fout) return toonProject(req, res, p, { fout, foutId: u.goedgekeurd ? null : u.id, invoer }, 400);
  await vraag(
    `update updates set status = $2, planning = $3, budget = $4, samenvatting = $5, risicos = $6::jsonb, acties = $7::jsonb,
            escalatie = $8, escalatie_reden = $9, goedgekeurd = $10, goedgekeurd_op = case when $10 then now() end
     where id = $1 and not goedgekeurd`,
    [u.id, invoer.status, invoer.planning, invoer.budget, invoer.samenvatting, JSON.stringify(invoer.risicos),
      JSON.stringify(invoer.acties), invoer.escalatie, invoer.escalatie ? invoer.escalatie_reden : null, goedkeuren]);
  await log(req.gebruiker.naam, goedkeuren ? `Update goedgekeurd: ${invoer.status}` : 'Update opgeslagen als concept', p.id);
  res.redirect(303, `/projecten/${p.id}?opgeslagen=${goedkeuren ? 'goed' : '1'}`);
});

app.post('/updates/:id/analyse', async (req, res) => {
  const u = await eigenUpdate(req, geldigId(req.params.id));
  if (!u) return nietGevonden(req, res);
  if (!teVaak('ai', `g${req.gebruiker.id}`, 15, 10)) {
    telPoging('ai', `g${req.gebruiker.id}`);
    const [gezet] = await vraag(
      "update updates set ai_status = 'wacht', ai_fout = null where id = $1 and not goedgekeurd and ai_status <> 'bezig' returning id", [u.id]);
    if (gezet) {
      await log(req.gebruiker.naam, 'AI opnieuw laten kijken', u.project_id);
      startAnalyses();
    }
  }
  res.redirect(303, `/projecten/${u.project_id}`);
});

app.post('/updates/:id/verwijderen', async (req, res) => {
  const u = await eigenUpdate(req, geldigId(req.params.id));
  if (!u) return nietGevonden(req, res);
  // Een goedgekeurde update blijft staan: het MT heeft hem gezien (verantwoording).
  const [weg] = await vraag('delete from updates where id = $1 and not goedgekeurd returning id', [u.id]);
  if (weg) await log(req.gebruiker.naam, 'Update verwijderd (was nog niet goedgekeurd)', u.project_id);
  res.redirect(303, `/projecten/${u.project_id}`);
});

// ---------- Management ----------
app.use('/management', vereisRol('management'));

app.get('/management', async (req, res) => {
  const projecten = await vraag(
    `select p.id, p.naam, p.fase, g.naam as pm_naam, laatst.status, laatst.planning, laatst.budget, laatst.samenvatting,
            laatst.escalatie, laatst.escalatie_reden, laatst.goedgekeurd_op,
            (laatst.goedgekeurd_op is null or laatst.goedgekeurd_op < now() - interval '14 days') as verouderd
     from projecten p
     join gebruikers g on g.id = p.projectmanager_id
     left join lateral (select * from updates where project_id = p.id and goedgekeurd order by goedgekeurd_op desc limit 1) laatst on true
     order by case laatst.status when 'probleem' then 1 when 'aandacht nodig' then 2 when 'op schema' then 3 else 4 end, p.naam`);
  for (const p of projecten) p.uitzondering = p.verouderd || p.escalatie || ['probleem', 'aandacht nodig'].includes(p.status);
  const tel = (f) => projecten.filter(f).length;
  const cijfers = {
    probleem: tel((p) => p.status === 'probleem'), aandacht: tel((p) => p.status === 'aandacht nodig'),
    opschema: tel((p) => p.status === 'op schema'), verouderd: tel((p) => p.verouderd),
  };
  stuur(res, paginas.portfolio({ gebruiker: req.gebruiker, projecten, cijfers, ai: welkeAI() }));
});

app.get('/management/project/:id', async (req, res) => {
  const id = geldigId(req.params.id);
  const [p] = id ? await vraag(
    `select p.*, g.naam as pm_naam from projecten p join gebruikers g on g.id = p.projectmanager_id where p.id = $1`, [id]) : [];
  if (!p) return nietGevonden(req, res);
  toonProject(req, res, p);
});

// ---------- Fouten ----------
app.use((req, res) => stuur(res, paginas.fout('Pagina niet gevonden', 'Deze pagina bestaat niet.', leesInlog(req)), 404));
app.use((err, req, res, next) => {
  if (err === 'geen-toegang') {
    return stuur(res, paginas.fout('Geen toegang', 'Je hebt geen toegang tot deze pagina met jouw rol.', req.gebruiker), 403);
  }
  if (err.type === 'entity.too.large') {
    return stuur(res, paginas.fout('Te veel tekst', 'Je bericht is te groot. Een update mag maximaal 3000 tekens zijn.', leesInlog(req)), 413);
  }
  console.error(err);
  // Geen technische details aan de gebruiker laten zien.
  stuur(res, paginas.fout('Er ging iets mis', 'Probeer het later opnieuw.', leesInlog(req)), 500);
});

// ---------- AI op de achtergrond ----------
// De projectmanager hoeft niet te wachten: de AI werkt nieuwe updates af op de achtergrond.
let bezig = false;
async function startAnalyses() {
  if (bezig || !welkeAI()) return;
  bezig = true;
  try {
    for (let i = 0; i < 10; i++) {
      const [u] = await vraag(
        `update updates set ai_status = 'bezig'
         where id = (select id from updates where ai_status = 'wacht' order by id limit 1 for update skip locked)
         returning id, project_id, tekst`);
      if (!u) break;
      await voerAnalyseUit(u);
    }
  } catch (e) {
    console.error('AI-analyses:', e.message);
  } finally {
    bezig = false;
  }
}

async function voerAnalyseUit(u) {
  const [p] = await vraag('select naam, fase from projecten where id = $1', [u.project_id]);
  try {
    const a = await analyseer(p, u.tekst);
    await vraag(
      `update updates set ai_status = 'klaar', ai_fout = null, ai_model = $2, status = $3, planning = $4, budget = $5,
              samenvatting = $6, risicos = $7::jsonb, acties = $8::jsonb, escalatie = $9, escalatie_reden = $10, ontbrekende_info = $11
       where id = $1 and not goedgekeurd`,
      [u.id, a.model, a.status, a.planning, a.budget, a.samenvatting, JSON.stringify(a.risicos), JSON.stringify(a.acties),
        a.escalatie, a.escalatie_reden || null, a.ontbrekende_info || null]);
    await log('AI', `Voorstel gemaakt (${a.model}): ${a.status}${a.escalatie ? ', voor het MT' : ''}`, u.project_id);
  } catch (e) {
    if (!(e instanceof Melding)) console.error(e);
    const tekst = e instanceof Melding ? e.message : 'Onbekende fout.';
    await vraag("update updates set ai_status = 'mislukt', ai_fout = $2 where id = $1", [u.id, tekst]);
    await log('AI', `Voorstel mislukt: ${tekst}`, u.project_id);
  }
}

// ---------- Starten ----------
await zetKlaar();
const poort = Number(process.env.PORT) || 3000;
app.listen(poort, () => console.log(`Projectpuls draait op poort ${poort}. AI: ${welkeAI() ?? 'uit (geen API-sleutel)'}.`));
startAnalyses();
setInterval(startAnalyses, 60_000).unref();
