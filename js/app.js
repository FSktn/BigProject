import { CONFIG, GROEPEN, niveauLabel, geslachtLabel } from "./config.js";
import {
  laden,
  opslaan,
  registreer,
  verwijderSpeler,
  vindSpeler,
  actieveSpelers,
  reserveSpelers,
  isVol,
  kanLoten,
  resetToernooi,
  wisAlles,
  maakDemoSpelers,
} from "./store.js";
import {
  startToernooi,
  wedstrijdenVan,
  isRondeCompleet,
  isToernooiCompleet,
  registreerUitslag,
  klassement,
  bepaalFinale,
  registreerFinaleUitslag,
  kingOfTheCourt,
  slotTijd,
  finaletijd,
  schemaVoorSpeler,
} from "./competitie.js";
import * as api from "./api.js";

const isBrowser = typeof window !== "undefined";

let staat = laden();
let gebruiker = null;
let online = false;
let syncTimer = null;
let tab = "inschrijven";
let gekozenSpelerId = null;
let melding = null;

const app = document.getElementById("app");

function esc(waarde) {
  return String(waarde).replace(/[&<>"']/g, (teken) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[teken]));
}

function naamVan(id) {
  return vindSpeler(staat, id)?.naam ?? "?";
}

function teamNaam(team) {
  return team.map((id) => esc(naamVan(id))).join(" &amp; ");
}

function groepVan(id) {
  const groepen = staat.toernooi?.groepen;
  if (!groepen) return null;
  for (const groep of GROEPEN) {
    if ((groepen[groep] ?? []).includes(id)) return groep;
  }
  return null;
}

function bewaar() {
  opslaan(staat);
  planServerSync();
}

function planServerSync() {
  if (!isBrowser || !online) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      await api.bewaarStaat(staat);
    } catch (fout) {
      zetMelding(`Niet op de server opgeslagen: ${fout.message}`, "fout");
      render();
    }
  }, 400);
}

function zetMelding(tekst, type = "ok") {
  melding = tekst ? { tekst, type } : null;
}

function meldingHtml() {
  if (!melding) return "";
  return `<div class="melding ${melding.type}">${esc(melding.tekst)}</div>`;
}

function laatsteRondeVanGroep(groep) {
  const rondes = staat.toernooi.wedstrijden
    .filter((w) => w.groep === groep)
    .map((w) => w.ronde);
  return rondes.length ? Math.max(...rondes) : 0;
}

function huidigeRonde(groep) {
  const laatste = laatsteRondeVanGroep(groep);
  for (let ronde = 1; ronde <= laatste; ronde++) {
    if (!isRondeCompleet(staat.toernooi, groep, ronde)) return ronde;
  }
  return laatste;
}

function spelerRij(speler, index) {
  const status = index < CONFIG.maxSpelers ? "Deelnemer" : "Reserve";
  const groep = groepVan(speler.id);
  const magWijzigen = !staat.toernooi;
  const wisKnop = magWijzigen
    ? `<button data-action="verwijder" data-id="${speler.id}">Verwijder</button>`
    : "";
  return `<tr>
    <td>${esc(speler.naam)}</td>
    <td>${speler.leeftijd}</td>
    <td>${geslachtLabel(speler.geslacht)}</td>
    <td>${niveauLabel(speler.niveau)}</td>
    <td>${groep ? `Groep ${groep}` : `<span class="tag">${status}</span>`}</td>
    <td>${wisKnop}</td>
  </tr>`;
}

function spelersTabel() {
  const rijen = staat.spelers.map(spelerRij).join("");
  return `<table>
    <thead>
      <tr><th>Naam</th><th>Leeftijd</th><th>Geslacht</th><th>Niveau</th><th>Status</th><th></th></tr>
    </thead>
    <tbody>${rijen}</tbody>
  </table>`;
}

function viewInschrijven() {
  const bezet = staat.spelers.length;
  const maxTotaal = CONFIG.maxSpelers + CONFIG.maxReserves;
  const gestart = Boolean(staat.toernooi);
  const uitgeschakeld = isVol(staat) || gestart ? "disabled" : "";

  return `
    <section class="card">
      <h2>Inschrijven</h2>
      <p>${bezet} van ${maxTotaal} plekken bezet: ${actieveSpelers(staat).length} deelnemers en ${reserveSpelers(staat).length} reserves.</p>
      ${gestart ? '<p class="tag">Het toernooi is gestart. Reset de loting om deelnemers te wijzigen.</p>' : ""}
      <form id="inschrijf-form">
        <label>Naam<input name="naam" required minlength="2" ${uitgeschakeld}></label>
        <label>Leeftijd<input name="leeftijd" type="number" min="8" max="99" required ${uitgeschakeld}></label>
        <label>Geslacht
          <select name="geslacht" ${uitgeschakeld}>
            <option value="m">Man</option>
            <option value="v">Vrouw</option>
            <option value="x">Anders</option>
          </select>
        </label>
        <label>Speelniveau
          <select name="niveau" ${uitgeschakeld}>
            ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}">${niveauLabel(n)}</option>`).join("")}
          </select>
        </label>
        <button type="submit" ${uitgeschakeld}>Inschrijven</button>
      </form>
      ${meldingHtml()}
    </section>
    <section class="card">
      <h2>Ingeschreven spelers</h2>
      ${spelersTabel()}
    </section>
  `;
}

function viewDeelnemers() {
  const gestart = Boolean(staat.toernooi);
  return `
    <section class="card">
      <h2>Deelnemersbeheer</h2>
      <div class="btn-rij">
        <button data-action="demo" ${gestart || isVol(staat) ? "disabled" : ""}>Vul met 48 demo-spelers</button>
        <button data-action="reset-toernooi" ${gestart ? "" : "disabled"}>Loting resetten</button>
        <button data-action="wis-alles">Alles wissen</button>
      </div>
      <p>Actieve deelnemers: ${actieveSpelers(staat).length}/${CONFIG.maxSpelers}. Reserves: ${reserveSpelers(staat).length}/${CONFIG.maxReserves}.</p>
      ${meldingHtml()}
      ${spelersTabel()}
    </section>
  `;
}

function viewLoting() {
  if (!staat.toernooi) {
    const klaar = kanLoten(staat);
    return `
      <section class="card">
        <h2>Loting</h2>
        <p>Er zijn ${actieveSpelers(staat).length} van ${CONFIG.maxSpelers} deelnemers. De loting verdeelt de spelers in twee groepen van 24 en houdt rekening met speelniveau, leeftijd en geslacht.</p>
        <button class="primary" data-action="loot" ${klaar ? "" : "disabled"}>Loot het toernooi</button>
        ${meldingHtml()}
      </section>
    `;
  }

  const blokken = GROEPEN.map((groep) => {
    const leden = staat.toernooi.groepen[groep].map((id) => naamVan(id)).map(esc).join(", ");
    const banen = wedstrijdenVan(staat.toernooi, groep, 1).map((w) => `
      <div class="baan-kaart">
        <h3>Baan ${w.baan} - ${slotTijd(groep, 1)}</h3>
        <div>${esc(naamVan(w.teamA[0]))} &amp; ${esc(naamVan(w.teamA[1]))}</div>
        <div>tegen</div>
        <div>${esc(naamVan(w.teamB[0]))} &amp; ${esc(naamVan(w.teamB[1]))}</div>
      </div>
    `).join("");
    return `
      <section class="card">
        <h2>Groep ${groep}</h2>
        <p>${leden}</p>
        <h3>Eerste ronde</h3>
        <div class="baan">${banen}</div>
      </section>
    `;
  }).join("");

  return blokken + `<section class="card">${meldingHtml()}</section>`;
}

function uitslagForm(wedstrijd) {
  const klaar = wedstrijd.scoreA !== null && wedstrijd.scoreB !== null;
  return `<form class="uitslag-form" data-wedstrijd="${wedstrijd.id}">
    <input name="scoreA" type="number" min="0" max="99" value="${wedstrijd.scoreA ?? ""}" required>
    <span>-</span>
    <input name="scoreB" type="number" min="0" max="99" value="${wedstrijd.scoreB ?? ""}" required>
    <button type="submit">${klaar ? "Wijzig" : "Opslaan"}</button>
  </form>`;
}

function baanKaart(wedstrijd) {
  return `<div class="baan-kaart">
    <h3>Baan ${wedstrijd.baan} - ${slotTijd(wedstrijd.groep, wedstrijd.ronde)}</h3>
    <div>${esc(naamVan(wedstrijd.teamA[0]))} &amp; ${esc(naamVan(wedstrijd.teamA[1]))}</div>
    <div>tegen</div>
    <div>${esc(naamVan(wedstrijd.teamB[0]))} &amp; ${esc(naamVan(wedstrijd.teamB[1]))}</div>
    ${uitslagForm(wedstrijd)}
  </div>`;
}

function klassementTabel(groep) {
  const rijen = klassement(staat, groep).map((rij) => `
    <tr>
      <td>${rij.positie}</td>
      <td>${esc(rij.speler.naam)}</td>
      <td>${rij.gespeeld}</td>
      <td>${rij.gewonnen}</td>
      <td>${rij.verloren}</td>
      <td>${rij.punten}</td>
    </tr>
  `).join("");
  return `<table>
    <thead><tr><th>#</th><th>Naam</th><th>G</th><th>W</th><th>V</th><th>Ptn</th></tr></thead>
    <tbody>${rijen}</tbody>
  </table>`;
}

function uitslagenTabel(groep) {
  const rijen = staat.toernooi.wedstrijden
    .filter((w) => w.groep === groep && w.scoreA !== null && w.scoreB !== null)
    .sort((a, b) => a.ronde - b.ronde || a.baan - b.baan)
    .map((w) => `
      <tr>
        <td>${w.ronde}</td>
        <td>${w.baan}</td>
        <td>${teamNaam(w.teamA)}</td>
        <td>${w.scoreA} - ${w.scoreB}</td>
        <td>${teamNaam(w.teamB)}</td>
      </tr>
    `)
    .join("");

  if (!rijen) return `<p>Nog geen uitslagen in groep ${groep}.</p>`;

  return `<table>
    <thead><tr><th>Ronde</th><th>Baan</th><th>Team A</th><th>Uitslag</th><th>Team B</th></tr></thead>
    <tbody>${rijen}</tbody>
  </table>`;
}

function viewSpelen() {
  if (!staat.toernooi) {
    return `<section class="card"><h2>Spelen</h2><p>Start eerst de loting.</p></section>`;
  }

  const blokken = GROEPEN.map((groep) => {
    const ronde = huidigeRonde(groep);
    const wedstrijden = wedstrijdenVan(staat.toernooi, groep, ronde);
    const banen = wedstrijden.map(baanKaart).join("");
    return `
      <section class="card">
        <h2>Groep ${groep} - ronde ${ronde} van ${CONFIG.rondesPerGroep}</h2>
        <div class="baan">${banen}</div>
      </section>
      <section class="card">
        <h2>Stand groep ${groep}</h2>
        ${klassementTabel(groep)}
      </section>
      <section class="card">
        <h2>Uitslagen groep ${groep}</h2>
        ${uitslagenTabel(groep)}
      </section>
    `;
  }).join("");

  return meldingHtml() + blokken;
}

function viewSpeler() {
  const spelers = staat.toernooi ? actieveSpelers(staat) : staat.spelers;
  if (!spelers.length) {
    return `<section class="card"><h2>Mijn schema</h2><p>Er zijn nog geen spelers ingeschreven.</p></section>`;
  }

  if (gekozenSpelerId === null || !spelers.some((s) => s.id === gekozenSpelerId)) {
    gekozenSpelerId = spelers[0].id;
  }
  const opties = spelers.map((s) =>
    `<option value="${s.id}" ${s.id === gekozenSpelerId ? "selected" : ""}>${esc(s.naam)}</option>`
  ).join("");

  let inhoud = `<p>Het schema verschijnt zodra het toernooi is geloot.</p>`;
  if (staat.toernooi) {
    const rijen = schemaVoorSpeler(staat, gekozenSpelerId);
    if (!rijen.length) {
      inhoud = `<p>Deze speler heeft nog geen wedstrijden.</p>`;
    } else {
      inhoud = `<table>
        <thead><tr><th>Tijd</th><th>Groep</th><th>Ronde</th><th>Baan</th><th>Met</th><th>Tegen</th><th>Uitslag</th></tr></thead>
        <tbody>
          ${rijen.map((rij) => `
            <tr>
              <td>${rij.tijd}</td>
              <td>${rij.groep}</td>
              <td>${rij.ronde}</td>
              <td>${rij.baan}</td>
              <td>${esc(naamVan(rij.teamgenoot))}</td>
              <td>${rij.tegenstanders.map((id) => esc(naamVan(id))).join(" &amp; ")}</td>
              <td>${rij.gespeeld ? `${rij.eigenScore} - ${rij.tegenScore}` : "nog te spelen"}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>`;
    }
  }

  return `
    <section class="card">
      <h2>Mijn schema</h2>
      <label>Speler
        <select id="speler-select">${opties}</select>
      </label>
      ${inhoud}
    </section>
  `;
}

function viewFinale() {
  if (!staat.toernooi) {
    return `<section class="card"><h2>Finale</h2><p>Start eerst het toernooi.</p></section>`;
  }

  if (!isToernooiCompleet(staat.toernooi)) {
    return `<section class="card"><h2>Finale</h2>
      <p>De finale kan worden bepaald zodra alle zes rondes van beide groepen zijn gespeeld.</p>
      ${meldingHtml()}
    </section>`;
  }

  const finale = staat.toernooi.finale;
  if (!finale) {
    return `<section class="card"><h2>Finale</h2>
      <p>Alle rondes zijn gespeeld. Bepaal de finale: de winnaars van baan 1 van groep A en groep B spelen om de titel.</p>
      <button class="primary" data-action="bepaal-finale">Bepaal de finale</button>
      ${meldingHtml()}
    </section>`;
  }

  const teamA = finale.teamA.map((id) => esc(naamVan(id))).join(" &amp; ");
  const teamB = finale.teamB.map((id) => esc(naamVan(id))).join(" &amp; ");
  const koning = kingOfTheCourt(staat);
  const koningBlok = koning
    ? `<p class="koning">King of the Court: ${koning.map((id) => esc(naamVan(id))).join(" &amp; ")}</p>`
    : "";

  return `<section class="card">
    <h2>Finale - ${finaletijd()}</h2>
    <div class="baan-kaart">
      <h3>Baan 1</h3>
      <div><span class="tag">Groep A</span> ${teamA}</div>
      <div>tegen</div>
      <div><span class="tag">Groep B</span> ${teamB}</div>
      <form id="finale-form">
        <div class="uitslag-form">
          <input name="scoreA" type="number" min="0" max="99" value="${finale.scoreA ?? ""}" required>
          <span>-</span>
          <input name="scoreB" type="number" min="0" max="99" value="${finale.scoreB ?? ""}" required>
          <button type="submit">Opslaan</button>
        </div>
      </form>
    </div>
    ${koningBlok}
    ${meldingHtml()}
  </section>`;
}

const views = {
  inschrijven: viewInschrijven,
  deelnemers: viewDeelnemers,
  loting: viewLoting,
  spelen: viewSpelen,
  speler: viewSpeler,
  finale: viewFinale,
};

function accountHtml() {
  if (!gebruiker) return "";
  const rol = gebruiker.rol === "admin" ? "Beheerder" : "Speler";
  const beheerLink =
    gebruiker.rol === "admin"
      ? `<a class="account-link" href="admin.html">Beheer</a>`
      : "";

  return `
    <span class="account-naam">${esc(gebruiker.gebruikersnaam)}</span>
    <span class="account-rol">${rol}</span>
    ${beheerLink}
    <button type="button" data-action="uitloggen">Uitloggen</button>
  `;
}

function render() {
  document.querySelectorAll("#tabs button").forEach((knop) => {
    knop.classList.toggle("active", knop.dataset.tab === tab);
  });

  const account = document.getElementById("account");
  if (account) account.innerHTML = accountHtml();

  app.innerHTML = views[tab]();
}

document.getElementById("tabs").addEventListener("click", (event) => {
  const knop = event.target.closest("button[data-tab]");
  if (!knop) return;
  tab = knop.dataset.tab;
  melding = null;
  render();
});

app.addEventListener("change", (event) => {
  if (event.target.id === "speler-select") {
    gekozenSpelerId = Number(event.target.value);
    render();
  }
});

app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;

  if (form.id === "inschrijf-form") {
    const gegevens = {
      naam: form.naam.value,
      leeftijd: form.leeftijd.value,
      geslacht: form.geslacht.value,
      niveau: form.niveau.value,
    };
    const uitkomst = registreer(staat, gegevens);
    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      zetMelding(`${uitkomst.speler.naam} is ingeschreven.`);
      bewaar();
    }
    render();
    return;
  }

  if (form.classList.contains("uitslag-form")) {
    const id = Number(form.dataset.wedstrijd);
    const uitkomst = registreerUitslag(staat, id, form.scoreA.value, form.scoreB.value);
    zetMelding(uitkomst.ok ? "Uitslag opgeslagen." : uitkomst.fout, uitkomst.ok ? "ok" : "fout");
    if (uitkomst.ok) bewaar();
    render();
    return;
  }

  if (form.id === "finale-form") {
    const uitkomst = registreerFinaleUitslag(staat, form.scoreA.value, form.scoreB.value);
    zetMelding(uitkomst.ok ? "Finale opgeslagen." : uitkomst.fout, uitkomst.ok ? "ok" : "fout");
    if (uitkomst.ok) bewaar();
    render();
  }
});

app.addEventListener("click", (event) => {
  const knop = event.target.closest("[data-action]");
  if (!knop) return;
  const actie = knop.dataset.action;

  if (actie === "uitloggen") {
    api
      .uitloggen()
      .catch(() => {})
      .finally(() => window.location.replace("login.html"));
    return;
  }

  if (actie === "verwijder") {
    verwijderSpeler(staat, Number(knop.dataset.id));
    zetMelding("Deelnemer verwijderd. Een reserve schuift automatisch door.");
    bewaar();
    render();
    return;
  }

  if (actie === "demo") {
    for (const speler of maakDemoSpelers(CONFIG.maxSpelers)) registreer(staat, speler);
    zetMelding("48 demo-spelers toegevoegd.");
    bewaar();
    render();
    return;
  }

  if (actie === "reset-toernooi") {
    resetToernooi(staat);
    zetMelding("Loting gereset. De deelnemers blijven behouden.");
    bewaar();
    render();
    return;
  }

  if (actie === "wis-alles") {
    wisAlles(staat);
    gekozenSpelerId = null;
    zetMelding("Alle gegevens gewist.");
    bewaar();
    render();
    return;
  }

  if (actie === "loot") {
    startToernooi(staat);
    zetMelding("Het toernooi is geloot. Groep A en B zijn ingedeeld.");
    bewaar();
    tab = "loting";
    render();
    return;
  }

  if (actie === "bepaal-finale") {
    const uitkomst = bepaalFinale(staat);
    zetMelding(uitkomst.ok ? "De finale is bepaald." : uitkomst.fout, uitkomst.ok ? "ok" : "fout");
    if (uitkomst.ok) bewaar();
    render();
  }
});

render();

function normaliseerStaat(waarde) {
  return {
    spelers: Array.isArray(waarde.spelers) ? waarde.spelers : [],
    toernooi: waarde.toernooi ?? null,
    volgendeId: waarde.volgendeId ?? (waarde.spelers?.length ?? 0) + 1,
  };
}

async function startSessie() {
  try {
    const { gebruiker: ingelogde } = await api.huidigeGebruiker();
    gebruiker = ingelogde;

    const { staat: serverStaat } = await api.haalStaat();
    if (serverStaat) {
      staat = normaliseerStaat(serverStaat);
      opslaan(staat);
    }

    online = true;
  } catch (fout) {
    if (fout.status === 401) {
      window.location.replace("login.html");
      return;
    }
    zetMelding("De server is niet bereikbaar. Je werkt nu alleen lokaal.", "fout");
  }

  render();
}

if (isBrowser) startSessie();
