// De HTML van alle pagina's. html`...` ontsmet alle tekst automatisch (zie beveiliging.js).
import { BUDGET, PLANNING, STATUSSEN } from './ai.js';
import { GRENZEN, html } from './beveiliging.js';

const tijd = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const dag = new Intl.DateTimeFormat('nl-NL', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const toonTijd = (t) => (t ? tijd.format(new Date(t)) : '');
const toonDag = (d) => (d ? dag.format(new Date(`${d}T00:00:00Z`)) : '');

function pagina({ titel, inhoud, gebruiker, actief = '', verversen = false }) {
  const link = (pad, tekst) => html`<a href="${pad}" class="${actief === pad ? 'actief' : ''}">${tekst}</a>`;
  return html`<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${verversen ? html`<meta http-equiv="refresh" content="4">` : ''}
  <title>${titel} · BESPARK Projectpuls</title>
  <link rel="icon" href="/icoon.svg?v=5">
  <link rel="stylesheet" href="/stijl.css?v=5">
  <script src="/app.js" defer></script>
</head>
<body>
  <div class="demobalk">Prototype voor BESPARK · schoolproject Exploring AI (Inholland) · verzonnen voorbeelddata, geen officiële website</div>
  <header class="kop">
    <div class="binnen kop-rij">
      <a class="logo" href="/"><span class="logo-blok">BESPARK</span> Projectpuls</a>
      <nav>
        ${gebruiker
          ? html`${gebruiker.rol === 'management' ? link('/management', 'Portfolio') : link('/projecten', 'Mijn projecten')}
              <span class="wie">${gebruiker.naam}</span>
              <form method="post" action="/uitloggen"><button class="linkknop">Uitloggen</button></form>`
          : html`${link('/', 'Over')}${link('/privacy', 'Privacy en AI')}${link('/inloggen', 'Inloggen')}`}
      </nav>
    </div>
  </header>
  <main class="binnen">${inhoud}</main>
  <footer class="binnen voet">Gemaakt door Mounir · Exploring AI, BIM jaar 2 · AI: Google Gemini via API · Database: PostgreSQL</footer>
</body>
</html>`;
}

const melding = (fout, goed) => html`${fout ? html`<p class="melding fout" role="alert">${fout}</p>` : ''}${goed ? html`<p class="melding goed" role="status">${goed}</p>` : ''}`;
const klasse = (tekst) => String(tekst ?? '').replaceAll(' ', '-');
const badge = (tekst, leeg = '–') => (tekst ? html`<span class="badge b-${klasse(tekst)}">${tekst}</span>` : html`<span class="badge leeg">${leeg}</span>`);
const keuzes = (lijst, gekozen) => html`${lijst.map((k) => html`<option ${k === gekozen ? 'selected' : ''}>${k}</option>`)}`;
const punten = (lijst) => (lijst?.length ? html`<ul class="punten">${lijst.map((p) => html`<li>${p}</li>`)}</ul>` : html`<p class="klein">Geen.</p>`);

// ---------- Openbaar ----------
export function start() {
  return pagina({ titel: 'Over', actief: '/', inhoud: html`
    <section class="held">
      <div>
        <p class="bovenkop">Van projectinformatie naar stuurinformatie</p>
        <h1>Eén actueel beeld van alle projecten, zonder extra rapportagewerk.</h1>
        <p class="intro">Projectmanagers schrijven hun wekelijkse update in gewone taal. AI maakt daar stuurinformatie van. Het management ziet direct welke projecten aandacht nodig hebben.</p>
        <p><a class="knop" href="/inloggen">Inloggen of demo bekijken</a></p>
      </div>
      <div class="kaart uitleg">
        <h2>Zo werkt het</h2>
        <ol>
          <li><strong>Projectmanager</strong> schrijft een update: wat is er gebeurd, ligt het op planning en budget?</li>
          <li><strong>AI</strong> maakt er status, planning, budget, risico's en actiepunten van, en zegt of het MT moet meekijken.</li>
          <li><strong>Projectmanager</strong> controleert het voorstel, past het aan en keurt het goed.</li>
          <li><strong>Management</strong> ziet alle projecten, met de uitzonderingen bovenaan.</li>
        </ol>
        <p class="klein">De AI beslist niets. Pas na goedkeuring door de projectmanager ziet het management de update. <a href="/privacy">Privacy en AI</a></p>
      </div>
    </section>` });
}

export function privacy() {
  return pagina({ titel: 'Privacy en AI', actief: '/privacy', inhoud: html`
    <article class="kaart tekst">
      <h1>Privacy en AI</h1>
      <p class="klein">Dit is een prototype voor een schoolproject. Alle projecten en updates zijn verzonnen.</p>
      <h2>Wat doet de AI?</h2>
      <p>De tekst van een update gaat naar een AI-dienst (Google Gemini). De AI maakt er een voorstel van: status, planning, budget, samenvatting, risico's, actiepunten en of het MT moet meekijken.</p>
      <h2>Wie beslist?</h2>
      <p>Altijd een mens. De projectmanager controleert en past het voorstel aan. Pas na zijn goedkeuring ziet het management de update. Het management kan altijd de originele tekst van de projectmanager lezen.</p>
      <h2>Welke gegevens gaan naar de AI?</h2>
      <p>Alleen de tekst van de update en de naam en fase van het project. Namen van gebruikers sturen we niet mee. E-mailadressen, telefoonnummers en rekeningnummers in de tekst vervangen we eerst door [e-mailadres], [telefoonnummer] en [rekeningnummer]. Schrijf geen namen van particuliere klanten in een update.</p>
      <h2>Beveiliging</h2>
      <p>Alleen ingelogde gebruikers zien projecten. Een projectmanager ziet alleen zijn eigen projecten. Wachtwoorden worden versleuteld opgeslagen en de database is afgeschermd voor buitenstaanders.</p>
    </article>` });
}

// Snel inloggen voor de docent, zonder wachtwoord te typen.
function demoKnoppen() {
  if (process.env.DEMO_KNOPPEN === 'uit') return '';
  const knop = (wie, tekst, uitleg) => html`
    <form method="post" action="/demo/${wie}" class="demo-optie">
      <button class="knop">${tekst}</button><span class="klein">${uitleg}</span>
    </form>`;
  return html`
    <section class="kaart smal demo-blok">
      <h2>Snel de demo bekijken</h2>
      <p class="klein">Log met één klik in met een demo-account. Alle projecten en updates zijn verzonnen.</p>
      ${knop('sanne', 'Demo: projectmanager Sanne', 'updates schrijven, AI-voorstel controleren en goedkeuren')}
      ${knop('mt', 'Demo: management (MT)', 'portfolio-dashboard met de uitzonderingen bovenaan')}
      ${knop('youssef', 'Demo: projectmanager Youssef', 'tweede projectmanager, met andere projecten')}
    </section>`;
}

export function inloggen({ fout, email = '', melding: tekst } = {}) {
  return pagina({ titel: 'Inloggen', actief: '/inloggen', inhoud: html`
    <form class="kaart smal formulier" method="post" action="/inloggen">
      <h1>Inloggen</h1>
      ${melding(fout, tekst)}
      <label>E-mailadres <input name="email" type="email" value="${email}" autocomplete="username" required></label>
      <label>Wachtwoord <input name="wachtwoord" type="password" autocomplete="current-password" required></label>
      <button class="knop">Inloggen</button>
      <p class="klein">Demo-accounts: sanne@bespark.example en youssef@bespark.example (projectmanagers), mt@bespark.example (management). Het wachtwoord staat in het portfolio. Na 5 mislukte pogingen moet je 15 minuten wachten.</p>
    </form>
    ${demoKnoppen()}` });
}

// ---------- Projectmanager ----------
export function mijnProjecten({ gebruiker, projecten }) {
  return pagina({ titel: 'Mijn projecten', gebruiker, actief: '/projecten', verversen: projecten.some((p) => p.bezig), inhoud: html`
    <div class="titelrij"><h1>Mijn projecten</h1></div>
    <p class="intro">Schrijf elke week per project een korte update. De AI maakt er een voorstel van, jij keurt het goed.</p>
    <div class="raster">${projecten.map((p) => html`
      <a class="kaart projectkaart" href="/projecten/${p.id}">
        <div class="titelrij"><h2>${p.naam}</h2>${badge(p.status, 'nog geen status')}</div>
        <p class="klein">${p.locatie} · fase: ${p.fase} · oplevering ${toonDag(p.opleverdatum)}</p>
        <p>${p.samenvatting ?? 'Nog geen goedgekeurde update.'}</p>
        ${p.open ? html`<p class="let-op">${p.open} update wacht op jouw goedkeuring</p>` : ''}
      </a>`)}
    </div>` });
}

function updateKaart({ u, magBewerken, fout, invoer }) {
  const w = { ...u, ...invoer };
  const lijstTekst = (l) => (Array.isArray(l) ? l.join('\n') : l ?? '');
  const voorstel = u.ai_status === 'klaar';
  return html`
    <article class="kaart update ${u.goedgekeurd ? 'goedgekeurd' : ''}" id="update-${u.id}">
      <div class="titelrij">
        <h3>Update van ${toonTijd(u.ingediend)}</h3>
        ${u.goedgekeurd ? html`<span class="badge b-goedgekeurd">goedgekeurd ${toonTijd(u.goedgekeurd_op)}</span>` : html`<span class="badge b-concept">wacht op goedkeuring</span>`}
      </div>
      <blockquote class="origineel"><span class="klein">Tekst van de projectmanager</span>${u.tekst}</blockquote>
      ${!voorstel && u.ai_status === 'mislukt' ? html`<p class="melding fout">De AI-analyse is mislukt: ${u.ai_fout}</p>` : ''}
      ${!voorstel && ['wacht', 'bezig'].includes(u.ai_status) ? html`<p class="laden">De AI is bezig met deze update… De pagina ververst vanzelf.</p>` : ''}
      ${voorstel && !magBewerken ? html`
        <dl class="gegevens">
          <dt>Status</dt><dd>${badge(u.status)}</dd>
          <dt>Planning</dt><dd>${badge(u.planning)}</dd>
          <dt>Budget</dt><dd>${badge(u.budget)}</dd>
          <dt>Samenvatting</dt><dd>${u.samenvatting}</dd>
          <dt>Risico's</dt><dd>${punten(u.risicos)}</dd>
          <dt>Acties</dt><dd>${punten(u.acties)}</dd>
          ${u.escalatie ? html`<dt>Voor het MT</dt><dd class="let-op">${u.escalatie_reden || 'Ja'}</dd>` : ''}
        </dl>
        <p class="klein"><span class="ai-label">AI</span> Voorstel gemaakt door ${u.ai_model}, gecontroleerd door de projectmanager.</p>` : ''}
      ${(voorstel || u.ai_status === 'mislukt') && magBewerken ? html`
        <div class="ai-blok">
          ${voorstel ? html`<p class="klein"><span class="ai-label">AI</span> Voorstel van ${u.ai_model}. Controleer alles en pas aan waar nodig. De AI kan fouten maken.</p>`
            : html`<p class="klein">Vul de stuurinformatie zelf in, of laat de AI het opnieuw proberen.</p>`}
          ${u.ontbrekende_info ? html`<p class="let-op">Let op: ${u.ontbrekende_info}</p>` : ''}
          ${melding(fout)}
          <form class="formulier" method="post" action="/updates/${u.id}">
            <div class="rij3">
              <label>Status <select name="status">${keuzes(STATUSSEN, w.status)}</select></label>
              <label>Planning <select name="planning">${keuzes(PLANNING, w.planning)}</select></label>
              <label>Budget <select name="budget">${keuzes(BUDGET, w.budget)}</select></label>
            </div>
            <label>Samenvatting voor het MT <input name="samenvatting" maxlength="${GRENZEN.samenvatting}" value="${w.samenvatting ?? ''}"></label>
            <div class="rij">
              <label>Risico's (één per regel, max. 3) <textarea name="risicos" rows="3">${lijstTekst(w.risicos)}</textarea></label>
              <label>Actiepunten (één per regel, max. 3) <textarea name="acties" rows="3">${lijstTekst(w.acties)}</textarea></label>
            </div>
            <label class="vinkje"><input type="checkbox" name="escalatie" value="ja" ${w.escalatie ? 'checked' : ''}><span>Het MT moet hiervan weten of iets beslissen</span></label>
            <label>Reden voor het MT <input name="escalatie_reden" maxlength="200" value="${w.escalatie_reden ?? ''}"></label>
            <div class="knoppen">
              <button class="knop" name="actie" value="goedkeuren">Goedkeuren en delen met MT</button>
              <button class="knop licht" name="actie" value="opslaan">Opslaan als concept</button>
            </div>
          </form>
        </div>` : ''}
      ${magBewerken ? html`
        <div class="knoppen klein-rij">
          <form method="post" action="/updates/${u.id}/analyse"><button class="knop licht klein-knop">${voorstel ? 'Laat de AI opnieuw kijken' : 'Probeer de AI opnieuw'}</button></form>
          <form method="post" action="/updates/${u.id}/verwijderen" data-bevestig="Weet je zeker dat je deze update wilt verwijderen?"><button class="knop gevaar klein-knop">Verwijder update</button></form>
        </div>` : ''}
    </article>`;
}

export function project({ gebruiker, p, updates, logboek, fout, opgeslagen, invoer, foutId, nieuweTekst = '' }) {
  const isPM = gebruiker.rol === 'projectmanager';
  return pagina({ titel: p.naam, gebruiker, verversen: updates.some((u) => ['wacht', 'bezig'].includes(u.ai_status)), inhoud: html`
    <p><a href="${isPM ? '/projecten' : '/management'}">← ${isPM ? 'Mijn projecten' : 'Portfolio'}</a></p>
    <div class="titelrij"><h1>${p.naam}</h1>${badge(p.fase)}</div>
    <p class="klein">${p.locatie} · projectmanager: ${p.pm_naam} · oplevering ${toonDag(p.opleverdatum)}</p>
    ${melding(foutId ? null : fout, opgeslagen)}
    <div class="twee">
      <section>
        ${isPM ? html`
          <form class="kaart formulier" method="post" action="/projecten/${p.id}/updates">
            <h2>Nieuwe update</h2>
            <label>Wat is er deze week gebeurd? Ligt het op planning en budget? Zijn er risico's?
              <textarea name="tekst" rows="6" maxlength="${GRENZEN.update}" required data-teller>${nieuweTekst}</textarea>
              <span class="teller klein">Maximaal ${GRENZEN.update} tekens</span>
              <span class="klein">Schrijf geen namen of gegevens van particuliere klanten: de tekst gaat naar een AI-dienst.</span></label>
            <button class="knop">Versturen naar de AI</button>
          </form>` : ''}
        ${updates.length ? updates.map((u) => updateKaart({ u, magBewerken: isPM && !u.goedgekeurd, fout: foutId === u.id ? fout : null, invoer: foutId === u.id ? invoer : null }))
          : html`<p class="kaart leeg">${isPM ? 'Nog geen updates.' : 'Nog geen goedgekeurde updates.'}</p>`}
      </section>
      <aside class="kaart">
        <h2>Logboek</h2>
        <ul class="logboek">${logboek.map((l) => html`<li><span class="klein">${toonTijd(l.tijd)}</span> <strong>${l.wie}</strong>: ${l.actie}</li>`)}</ul>
      </aside>
    </div>` });
}

// ---------- Management ----------
export function portfolio({ gebruiker, projecten, cijfers, ai }) {
  const uitzonderingen = projecten.filter((p) => p.uitzondering);
  return pagina({ titel: 'Portfolio', gebruiker, actief: '/management', inhoud: html`
    <div class="titelrij">
      <h1>Portfolio</h1>
      <p class="klein">${ai ? html`AI staat aan (${ai})` : html`<span class="waarschuwing">AI staat uit: geen API-sleutel ingesteld</span>`}</p>
    </div>
    <section class="cijfers">
      <div class="cijfer rood"><span>${cijfers.probleem}</span>probleem</div>
      <div class="cijfer oranje"><span>${cijfers.aandacht}</span>aandacht nodig</div>
      <div class="cijfer groen"><span>${cijfers.opschema}</span>op schema</div>
      <div class="cijfer grijs"><span>${cijfers.verouderd}</span>geen actuele update (14 dagen)</div>
    </section>
    <section class="kaart">
      <h2>Uitzonderingen: hier moet het MT naar kijken</h2>
      ${uitzonderingen.length ? html`<div class="raster">${uitzonderingen.map((p) => html`
        <a class="uitzondering" href="/management/project/${p.id}">
          <div class="titelrij"><strong>${p.naam}</strong>${badge(p.status, 'geen status')}</div>
          <p>${p.verouderd ? 'Geen goedgekeurde update in de laatste 14 dagen.' : p.samenvatting}</p>
          ${p.escalatie ? html`<p class="let-op">Voor het MT: ${p.escalatie_reden}</p>` : ''}
          <p class="klein">${p.pm_naam}</p>
        </a>`)}</div>` : html`<p class="leeg">Geen uitzonderingen. Alle projecten liggen op schema.</p>`}
    </section>
    <section class="kaart">
      <h2>Alle projecten</h2>
      <table class="lijst">
        <thead><tr><th>Project</th><th>Fase</th><th>Status</th><th>Planning</th><th>Budget</th><th>Laatste update</th></tr></thead>
        <tbody>${projecten.map((p) => html`
          <tr>
            <td><a href="/management/project/${p.id}"><strong>${p.naam}</strong></a><span class="samenvatting">${p.pm_naam}</span></td>
            <td>${p.fase}</td>
            <td>${badge(p.status, 'geen')}</td>
            <td>${badge(p.planning)}</td>
            <td>${badge(p.budget)}</td>
            <td class="${p.verouderd ? 'te-laat' : ''}">${p.goedgekeurd_op ? toonTijd(p.goedgekeurd_op) : 'nog geen'}</td>
          </tr>`)}
        </tbody>
      </table>
      <p class="klein">Het MT ziet alleen updates die de projectmanager heeft goedgekeurd.</p>
    </section>` });
}

export function fout(titel, tekst, gebruiker) {
  return pagina({ titel, gebruiker, inhoud: html`
    <section class="kaart smal midden"><h1>${titel}</h1><p>${tekst}</p><p><a class="knop licht" href="/">Naar de startpagina</a></p></section>` });
}
