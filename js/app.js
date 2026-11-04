import {
  CIRCUITS,
  UITDAGING_TYPES,
  circuitVan,
  circuitIndex,
  circuitNaam,
  datumKort,
  datumTijdKort,
  maandNaam,
  maandVan,
  periodeKort,
  vandaagIso,
} from "./config.js";
import {
  laadOfStart,
  opslaan,
  registreerKlimmer,
  verwijderKlimmer,
  vindKlimmer,
  voegKlimToe,
  verwijderKlim,
  vindKlim,
  zetKlimVanDeMaand,
  registreerPoging,
  verwijderPoging,
  maakUitdaging,
  verwijderUitdaging,
  maakCompetitie,
  verwijderCompetitie,
  meldAanVoorCompetitie,
  meldAfVanCompetitie,
  vindCompetitie,
  wisAlles,
  maakDemoData,
} from "./store.js";
import {
  besteTijd,
  isPersoonlijkRecord,
  klimStats,
  ranglijst,
  recordsPerKlim,
  klimVanDeMaandStats,
  uitdagingStatus,
  uitdagingStand,
  competitieStatus,
  competitieStand,
  statistieken,
  laatsteToppen,
} from "./ranking.js";
import {
  formatteerTijd,
  formatteerTijdKort,
  parseTijd,
  startTimer,
  stopTimer,
  lopendeTijd,
  isDubbelklik,
} from "./timing.js";
import { serieelOndersteund, verbindArduino, stopVerbinding, leesCommando } from "./serial.js";
import * as api from "./api.js";

const isBrowser = typeof window !== "undefined";

let staat = laadOfStart();

if (
  staat.lopendeTimer &&
  (!vindKlimmer(staat, staat.lopendeTimer.klimmerId) || !vindKlim(staat, staat.lopendeTimer.klimId))
) {
  staat.lopendeTimer = null;
}

let tab = "vandaag";
let melding = null;
let filterCircuit = "alle";
let gekozenKlimmerId = staat.klimmers[0]?.id ?? null;
let gekozenKlimId = staat.klimmen[0]?.id ?? null;
let gekozenCompetitieId = staat.competities[0]?.id ?? null;
let arduinoStatus = "los";
let arduinoFout = null;
let laatsteKnop = 0;
let gebruiker = null;
let online = false;
let syncTimer = null;

const app = document.getElementById("app");

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function esc(waarde) {
  return String(waarde ?? "").replace(/[&<>"']/g, (teken) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[teken]));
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
  return `<div class="melding ${melding.type}" role="status">${esc(melding.tekst)}</div>`;
}

function klimmerNaam(id) {
  return vindKlimmer(staat, id)?.naam ?? "Onbekende klimmer";
}

function klimNaam(id) {
  return vindKlim(staat, id)?.naam ?? "Onbekende route";
}

function circuitChip(id, extra = "") {
  const circuit = circuitVan(id);
  if (!circuit) return "";
  return `<span class="circuit ${extra}" style="--c:${circuit.kleur};--ct:${circuit.tekst}">${esc(circuit.naam)}</span>`;
}

function statusPill(status) {
  const labels = { loopt: "Loopt", afgelopen: "Afgelopen", gepland: "Gepland" };
  return `<span class="pill pill--${status}">${labels[status] ?? status}</span>`;
}

function bronLabel(bron) {
  if (bron === "arduino") return "Arduino";
  if (bron === "toetsenbord") return "Spatiebalk";
  return "Handmatig";
}

function leeg(tekst) {
  return `<p class="leeg">${esc(tekst)}</p>`;
}

function datumPlus(dagen) {
  const datum = new Date();
  datum.setDate(datum.getDate() + dagen);
  return vandaagIso(datum);
}

function filterBalk() {
  const opties = [{ id: "alle", naam: "Alle", kleur: "#17191b" }, ...CIRCUITS];
  return `<div class="filters">${opties
    .map(
      (optie) => `<button
        type="button"
        class="filter ${filterCircuit === optie.id ? "is-actief" : ""}"
        data-action="filter"
        data-circuit="${optie.id}"
        style="--c:${optie.kleur}"
      ><span class="filter-dot"></span>${esc(optie.naam)}</button>`
    )
    .join("")}</div>`;
}

function klimmerOpties(geselecteerd = gekozenKlimmerId) {
  return staat.klimmers
    .map(
      (klimmer) =>
        `<option value="${klimmer.id}" ${klimmer.id === Number(geselecteerd) ? "selected" : ""}>${esc(
          klimmer.naam
        )}</option>`
    )
    .join("");
}

function klimOpties(geselecteerd = gekozenKlimId) {
  return staat.klimmen
    .map(
      (klim) =>
        `<option value="${klim.id}" ${klim.id === Number(geselecteerd) ? "selected" : ""}>${esc(
          klim.naam
        )} · ${esc(klim.graad)}</option>`
    )
    .join("");
}

/* ------------------------------------------------------------------ */
/* Vandaag                                                             */
/* ------------------------------------------------------------------ */

function heroKaart() {
  const data = klimVanDeMaandStats(staat);
  if (!data) {
    return `<section class="hero hero--leeg">
      <div class="hero-body">
        <p class="eyebrow">Klim van de maand</p>
        <h2>Nog geen route uitgelicht</h2>
        <p class="hero-meta">Markeer een route bij <strong>Klimmen</strong> als klim van de maand.</p>
      </div>
    </section>`;
  }

  const { klim, pogingen, klimmers, top } = data;
  const circuit = circuitVan(klim.circuitId);

  return `<section class="hero" style="--c:${circuit?.kleur ?? "#e8542a"};--ct:${circuit?.tekst ?? "#fff"}">
    <div class="hero-body">
      <p class="eyebrow">Klim van de maand · ${esc(maandNaam(maandVan()))}</p>
      <div class="hero-titel">
        <h2>${esc(klim.naam)}</h2>
        <span class="graad graad--groot">${esc(klim.graad)}</span>
      </div>
      <p class="hero-meta">
        ${circuitChip(klim.circuitId)}
        <span>${esc(klim.wand || "Wand onbekend")}</span>
        <span>door ${esc(klim.setter || "onbekend")}</span>
      </p>
      <div class="hero-cijfers">
        <div><strong>${pogingen}</strong><span>toppen</span></div>
        <div><strong>${klimmers}</strong><span>klimmers</span></div>
        <div><strong>${top[0] ? formatteerTijd(top[0].tijdMs) : "—"}</strong><span>snelste</span></div>
      </div>
      <div class="hero-acties">
        <button class="btn btn--accent" data-action="klim-timer" data-id="${klim.id}">Timer starten</button>
        <button class="btn btn--ghost" data-action="tab" data-tab="klimmen">Alle routes</button>
      </div>
    </div>
    <div class="hero-top">
      <p class="hero-top-titel">Snelste van de maand</p>
      ${
        top.length
          ? `<ol>${top
              .map(
                (rij) => `<li>
                  <span class="positie">${rij.positie}</span>
                  <span class="naam">${esc(rij.klimmer?.naam ?? "?")}</span>
                  <span class="waarde">${formatteerTijd(rij.tijdMs)}</span>
                </li>`
              )
              .join("")}</ol>`
          : `<p class="hero-leeg">Nog geen tijden deze maand.</p>`
      }
    </div>
  </section>`;
}

function timerMini() {
  const bezig = Boolean(staat.lopendeTimer);
  if (!bezig) {
    return `<div class="card-kop"><h2>Timer</h2><span class="statusdot">Rust</span></div>
      <p>Klaar voor de volgende poging. Koppel je Arduino of gebruik de spatiebalk.</p>
      <button class="btn btn--ghost btn--klein" data-action="tab" data-tab="timer">Naar timer</button>`;
  }
  return `<div class="card-kop"><h2>Timer</h2><span class="statusdot is-aan">Bezig</span></div>
    <p class="timer-mini-tijd">${formatteerTijd(lopendeTijd(staat))}</p>
    <p>${esc(klimmerNaam(staat.lopendeTimer.klimmerId))} op ${esc(klimNaam(staat.lopendeTimer.klimId))}</p>
    <button class="btn btn--ghost btn--klein" data-action="tab" data-tab="timer">Naar timer</button>`;
}

function cijfers(stats) {
  return `<h2>Deze maand</h2>
    <div class="stat-grid">
      <div><strong>${stats.toppenDezeMaand}</strong><span>toppen</span></div>
      <div><strong>${stats.klimmers}</strong><span>klimmers</span></div>
      <div><strong>${stats.klimmen}</strong><span>routes</span></div>
      <div><strong>${stats.actieveUitdagingen}</strong><span>uitdagingen</span></div>
    </div>
    ${
      stats.beste
        ? `<p class="stat-beste">Snelste top: <strong>${formatteerTijd(stats.beste.tijdMs)}</strong> door
            ${esc(stats.beste.klimmer?.naam ?? "?")} op ${esc(stats.beste.klim?.naam ?? "?")}.</p>`
        : ""
    }`;
}

function laatsteToppenKaart(toppen) {
  return `<h2>Laatste toppen</h2>
    ${
      toppen.length
        ? `<ul class="feed">${toppen
            .map(
              (poging) => `<li>
                <span class="feed-tijd">${formatteerTijd(poging.tijdMs)}</span>
                <div class="feed-body">
                  <strong>${esc(poging.klimmer?.naam ?? "?")}</strong>
                  <span>${esc(poging.klim?.naam ?? "?")}</span>
                </div>
                <div class="feed-meta">
                  ${poging.record ? `<span class="badge badge--pb">PR</span>` : ""}
                  <span>${bronLabel(poging.bron)}</span>
                  <span>${datumTijdKort(poging.datum)}</span>
                </div>
              </li>`
            )
            .join("")}</ul>`
        : leeg("Nog geen toppen gelogd.")
    }`;
}

function uitdagingenMini(uitdagingen) {
  return `<div class="card-kop"><h2>Uitdagingen</h2>
      <button class="link" data-action="tab" data-tab="uitdagingen">Alles</button>
    </div>
    ${
      uitdagingen.length
        ? `<ul class="mini-lijst">${uitdagingen
            .map((uitdaging) => {
              const stand = uitdagingStand(staat, uitdaging);
              const klim = vindKlim(staat, uitdaging.klimId);
              return `<li>
                <div><strong>${esc(uitdaging.titel)}</strong>
                <span>${esc(klim?.naam ?? "?")} · t/m ${datumKort(uitdaging.eind)}</span></div>
                <span class="mini-waarde">${stand.winnaar ? esc(stand.winnaar.klimmer.naam) : "—"}</span>
              </li>`;
            })
            .join("")}</ul>`
        : leeg("Geen actieve uitdagingen.")
    }`;
}

function competitiesMini(competities) {
  return `<h2>Competities</h2>
    <ul class="mini-lijst">${competities
      .map(
        (competitie) => `<li>
          <div><strong>${esc(competitie.naam)}</strong>
          <span>${periodeKort(competitie.start, competitie.eind)} · ${competitie.deelnemers.length} deelnemers</span></div>
          ${statusPill(competitieStatus(competitie))}
        </li>`
      )
      .join("")}</ul>
    <button class="btn btn--ghost btn--klein" data-action="tab" data-tab="competities">Bekijk competitie</button>`;
}

function viewVandaag() {
  const stats = statistieken(staat);
  const toppen = laatsteToppen(staat, 7);
  const uitdagingen = staat.uitdagingen
    .filter((uitdaging) => uitdagingStatus(uitdaging) === "loopt")
    .slice(0, 2);
  const competities = staat.competities
    .filter((competitie) => competitieStatus(competitie) === "loopt")
    .slice(0, 2);

  return `${heroKaart()}
    <div class="dash-grid">
      <section class="card">${timerMini()}</section>
      <section class="card">${cijfers(stats)}</section>
    </div>
    <div class="dash-grid dash-grid--breed">
      <section class="card">${laatsteToppenKaart(toppen)}</section>
      <section class="card">${uitdagingenMini(uitdagingen)}</section>
    </div>
    ${competities.length ? `<section class="card">${competitiesMini(competities)}</section>` : ""}`;
}

/* ------------------------------------------------------------------ */
/* Klimmen                                                             */
/* ------------------------------------------------------------------ */

function klimKaart(klim) {
  const stats = klimStats(staat, klim.id);
  const circuit = circuitVan(klim.circuitId);
  const vanMaand = klim.vanDeMaand === maandVan();

  return `<article class="klim" style="--c:${circuit?.kleur ?? "#999"};--ct:${circuit?.tekst ?? "#fff"}">
    <div class="klim-kleurbalk"></div>
    <div class="klim-inhoud">
      <div class="klim-kop">
        ${circuitChip(klim.circuitId)}
        <span class="graad">${esc(klim.graad)}</span>
      </div>
      <h3>${esc(klim.naam)}</h3>
      <p class="klim-meta">${esc(klim.wand || "Wand onbekend")}${klim.setter ? ` · door ${esc(klim.setter)}` : ""}</p>
      ${vanMaand ? `<span class="badge badge--maand">Klim van de maand</span>` : ""}
      <dl class="klim-stats">
        <div><dt>Toppen</dt><dd>${stats.pogingen}</dd></div>
        <div><dt>Snelste</dt><dd>${stats.beste ? formatteerTijdKort(stats.beste.tijdMs) : "—"}</dd></div>
        <div><dt>Record</dt><dd class="klein">${stats.beste?.klimmer ? esc(stats.beste.klimmer.naam) : "—"}</dd></div>
      </dl>
      <div class="klim-acties">
        <button class="btn btn--accent btn--klein" data-action="klim-timer" data-id="${klim.id}">Timer</button>
        <button class="btn btn--ghost btn--klein" data-action="klim-van-maand" data-id="${klim.id}">${
          vanMaand ? "Markering weg" : "Van de maand"
        }</button>
        <button class="knop-icoon" data-action="verwijder-klim" data-id="${klim.id}" title="Route verwijderen" aria-label="Route verwijderen">×</button>
      </div>
    </div>
  </article>`;
}

function klimForm() {
  return `<form id="klim-form" class="form-grid">
    <label>Naam<input name="naam" required minlength="2" placeholder="Chalk Dust"></label>
    <label>Graad<input name="graad" required placeholder="6A+"></label>
    <label>Circuit
      <select name="circuitId">
        ${CIRCUITS.map((circuit) => `<option value="${circuit.id}">${circuit.naam} (${circuit.van}–${circuit.tot})</option>`).join("")}
      </select>
    </label>
    <label>Wand<input name="wand" placeholder="Blok A"></label>
    <label>Setter<input name="setter" placeholder="Naam"></label>
    <label class="form-breed">Beschrijving<input name="beschrijving" placeholder="Korte omschrijving"></label>
    <button type="submit" class="btn btn--accent">Route toevoegen</button>
  </form>`;
}

function viewKlimmen() {
  const klimmen = [...staat.klimmen]
    .filter((klim) => filterCircuit === "alle" || klim.circuitId === filterCircuit)
    .sort(
      (a, b) =>
        circuitIndex(a.circuitId) - circuitIndex(b.circuitId) ||
        String(a.graad).localeCompare(String(b.graad)) ||
        a.naam.localeCompare(b.naam)
    );

  return `<section class="card">
      <div class="card-kop">
        <h2>Routes</h2>
        <span class="teller">${klimmen.length} ${klimmen.length === 1 ? "route" : "routes"}</span>
      </div>
      <p>Kies een circuitkleur en bekijk de records. Via <strong>Timer</strong> zet je een route direct klaar.</p>
      ${filterBalk()}
      ${klimmen.length ? `<div class="klim-grid">${klimmen.map(klimKaart).join("")}</div>` : leeg("Geen routes in dit circuit.")}
    </section>
    <section class="card">
      <details class="disclosure">
        <summary>Nieuwe route toevoegen</summary>
        ${klimForm()}
      </details>
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Timer                                                               */
/* ------------------------------------------------------------------ */

function arduinoPill() {
  if (arduinoStatus === "verbinden") {
    return `<span class="pill pill--gepland"><span class="dot"></span>Verbinden…</span>`;
  }
  if (arduinoStatus === "verbonden") {
    return `<span class="pill pill--loopt"><span class="dot"></span>Arduino verbonden</span>`;
  }
  if (arduinoStatus === "fout") {
    return `<span class="pill pill--fout"><span class="dot"></span>Verbindingsfout</span>`;
  }
  return `<span class="pill pill--rust"><span class="dot"></span>Niet verbonden</span>`;
}

function arduinoPaneel() {
  const ondersteund = serieelOndersteund();
  return `<div class="arduino">
    <div class="arduino-kop">
      <div><strong>Arduino-knop</strong><span>USB · 9600 baud · één knop</span></div>
      ${
        ondersteund
          ? `<button class="btn btn--ghost btn--klein" data-action="arduino-verbind">${
              arduinoStatus === "verbonden" ? "Verbreken" : "Verbinden"
            }</button>`
          : `<span class="pill pill--rust">Niet beschikbaar</span>`
      }
    </div>
    ${
      ondersteund
        ? `<p class="hint">Sluit de Arduino aan en druk op verbinden. De knop start en stopt de tijd; de poging wordt direct opgeslagen.</p>`
        : `<p class="hint">Web Serial werkt alleen in Chrome of Edge op een computer. Gebruik in de tussentijd de spatiebalk of handmatige invoer.</p>`
    }
    ${arduinoFout ? `<p class="hint hint--fout">${esc(arduinoFout)}</p>` : ""}
  </div>`;
}

function laatstePogingVan(klimmerId, klimId) {
  const pogingen = staat.pogingen
    .filter((poging) => poging.klimmerId === Number(klimmerId) && poging.klimId === Number(klimId))
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)));
  return pogingen[0] ?? null;
}

function recentePogingen(limiet = 10) {
  return [...staat.pogingen]
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)) || b.id - a.id)
    .slice(0, limiet);
}

function recentePogingenKaart() {
  const pogingen = recentePogingen();
  return `<h2>Recente pogingen</h2>
    ${
      pogingen.length
        ? `<table class="tabel">
            <thead><tr><th>Tijd</th><th>Klimmer</th><th>Route</th><th>Bron</th><th></th></tr></thead>
            <tbody>${pogingen
              .map(
                (poging) => `<tr>
                  <td class="tijd-cel">${formatteerTijd(poging.tijdMs)}</td>
                  <td>${esc(klimmerNaam(poging.klimmerId))}</td>
                  <td>${esc(klimNaam(poging.klimId))}</td>
                  <td class="meta">${bronLabel(poging.bron)}</td>
                  <td><button class="knop-icoon" data-action="verwijder-poging" data-id="${poging.id}" aria-label="Poging verwijderen">×</button></td>
                </tr>`
              )
              .join("")}</tbody>
          </table>`
        : leeg("Nog geen pogingen gelogd.")
    }`;
}

function handmatigForm() {
  return `<h2>Handmatig loggen</h2>
    <p>Geen Arduino bij de hand? Voer de tijd in als <code>12.45</code> of <code>1:04.37</code>.</p>
    <form id="handmatig-form" class="form-grid">
      <label>Klimmer<select name="klimmerId">${klimmerOpties()}</select></label>
      <label>Route<select name="klimId">${klimOpties()}</select></label>
      <label>Tijd<input name="tijd" required placeholder="12.45"></label>
      <button type="submit" class="btn btn--accent">Poging loggen</button>
    </form>`;
}

function viewTimer() {
  const bezig = Boolean(staat.lopendeTimer);
  const klimmer = gekozenKlimmerId ? vindKlimmer(staat, gekozenKlimmerId) : null;
  const klim = gekozenKlimId ? vindKlim(staat, gekozenKlimId) : null;
  const circuit = klim ? circuitVan(klim.circuitId) : null;
  const record = klimmer && klim ? besteTijd(staat, klim.id, { klimmerId: klimmer.id }) : null;
  const laatste = klimmer && klim ? laatstePogingVan(klimmer.id, klim.id) : null;

  return `<section class="card timer-kaart">
      <div class="card-kop"><h2>Timer</h2>${arduinoPill()}</div>
      <div class="timer-paneel ${bezig ? "is-bezig" : ""}" style="--c:${circuit?.kleur ?? "#e8542a"};--ct:${circuit?.tekst ?? "#fff"}">
        <div class="timer-status"><span class="dot"></span>${bezig ? "Bezig met klimmen" : "Klaar voor de start"}</div>
        <div id="timer-display" class="timer-tijd">${formatteerTijd(bezig ? lopendeTijd(staat) : 0)}</div>
        <div class="timer-doel">
          <strong>${klimmer ? esc(klimmer.naam) : "Kies een klimmer"}</strong>
          <span>${klim ? `${esc(klim.naam)} · ${esc(klim.graad)}` : "Kies een route"}</span>
        </div>
        <button class="timer-knop ${bezig ? "is-stop" : ""}" data-action="timer-toggle">${
          bezig ? "Stop" : "Start"
        }</button>
        <p class="timer-hint">Druk op de Arduino-knop of de <kbd>spatiebalk</kbd>.</p>
      </div>
      <div class="timer-velden">
        <label>Klimmer<select id="timer-klimmer">${klimmerOpties()}</select></label>
        <label>Route<select id="timer-klim">${klimOpties()}</select></label>
      </div>
      <div class="timer-records">
        <span>Persoonlijk record: <strong>${record ? formatteerTijd(record) : "—"}</strong></span>
        <span>Laatste poging: <strong>${laatste ? formatteerTijd(laatste.tijdMs) : "—"}</strong></span>
      </div>
      ${arduinoPaneel()}
    </section>
    <div class="dash-grid dash-grid--breed">
      <section class="card">${recentePogingenKaart()}</section>
      <section class="card">${handmatigForm()}</section>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Ranking                                                             */
/* ------------------------------------------------------------------ */

function ranglijstTabel() {
  const rijen = ranglijst(staat, { circuitId: filterCircuit === "alle" ? null : filterCircuit });
  if (!rijen.length) return leeg("Nog geen klimmers.");
  return `<table class="tabel">
    <thead><tr><th>#</th><th>Klimmer</th><th>Niveau</th><th>Toppen</th><th>Routes</th><th>Snelste</th><th>Punten</th></tr></thead>
    <tbody>${rijen
      .map(
        (rij) => `<tr class="${rij.positie === 1 ? "is-eerste" : ""}">
          <td class="positie-cel">${rij.positie}</td>
          <td><strong>${esc(rij.klimmer.naam)}</strong></td>
          <td>${circuitChip(rij.klimmer.circuitId)}</td>
          <td>${rij.toppen}</td>
          <td>${rij.uniekeKlimmen}</td>
          <td class="tijd-cel">${rij.besteTijd ? formatteerTijd(rij.besteTijd) : "—"}</td>
          <td class="punten-cel">${rij.punten}</td>
        </tr>`
      )
      .join("")}</tbody>
  </table>`;
}

function recordsTabel() {
  const rijen = recordsPerKlim(staat).filter(
    (rij) => filterCircuit === "alle" || rij.klim.circuitId === filterCircuit
  );
  if (!rijen.length) return leeg("Nog geen records.");
  return `<table class="tabel">
    <thead><tr><th>Route</th><th>Graad</th><th>Circuit</th><th>Record</th><th>Houder</th><th>Toppen</th></tr></thead>
    <tbody>${rijen
      .map(
        ({ klim, stats }) => `<tr>
          <td><strong>${esc(klim.naam)}</strong></td>
          <td class="graad-cel">${esc(klim.graad)}</td>
          <td>${circuitChip(klim.circuitId)}</td>
          <td class="tijd-cel">${stats.beste ? formatteerTijd(stats.beste.tijdMs) : "—"}</td>
          <td>${stats.beste?.klimmer ? esc(stats.beste.klimmer.naam) : "—"}</td>
          <td>${stats.pogingen}</td>
        </tr>`
      )
      .join("")}</tbody>
  </table>`;
}

function viewRanking() {
  return `<section class="card">
      <div class="card-kop">
        <h2>Ranking</h2>
        <span class="teller">${filterCircuit === "alle" ? "Alle circuits" : circuitNaam(filterCircuit)}</span>
      </div>
      <p>Punten voor elke unieke route die je topt. Bij een gelijke stand wint de snelste tijd.</p>
      ${filterBalk()}
      ${ranglijstTabel()}
    </section>
    <section class="card">
      <h2>Records per route</h2>
      ${recordsTabel()}
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Uitdagingen                                                         */
/* ------------------------------------------------------------------ */

function uitdagingKaart(uitdaging) {
  const status = uitdagingStatus(uitdaging);
  const stand = uitdagingStand(staat, uitdaging);
  const klim = vindKlim(staat, uitdaging.klimId);
  const circuit = klim ? circuitVan(klim.circuitId) : null;

  return `<article class="uitdaging" style="--c:${circuit?.kleur ?? "#999"};--ct:${circuit?.tekst ?? "#fff"}">
    <div class="uitdaging-kop">
      <span class="eyebrow">${esc(UITDAGING_TYPES[uitdaging.type] ?? "Uitdaging")}</span>
      ${statusPill(status)}
    </div>
    <h3>${esc(uitdaging.titel)}</h3>
    <p class="uitdaging-meta">${klim ? `${esc(klim.naam)} · ${esc(klim.graad)}` : "Route verwijderd"} · ${periodeKort(
      uitdaging.start,
      uitdaging.eind
    )}</p>
    ${uitdaging.beschrijving ? `<p class="uitdaging-tekst">${esc(uitdaging.beschrijving)}</p>` : ""}
    ${
      stand.rijen.length
        ? `<ol class="ranglijst-mini">${stand.rijen
            .slice(0, 5)
            .map(
              (rij) => `<li class="${rij.positie === 1 ? "is-eerste" : ""}">
                <span class="positie">${rij.positie}</span>
                <span class="naam">${esc(rij.klimmer.naam)}</span>
                <span class="waarde">${
                  uitdaging.type === "meeste" ? `${rij.toppen}×` : formatteerTijd(rij.besteTijd)
                }</span>
              </li>`
            )
            .join("")}</ol>`
        : `<p class="hint">Nog geen pogingen in deze periode.</p>`
    }
    <div class="uitdaging-acties">
      <button class="btn btn--accent btn--klein" data-action="uitdaging-timer" data-id="${uitdaging.id}">Doe mee</button>
      <button class="knop-icoon" data-action="verwijder-uitdaging" data-id="${uitdaging.id}" aria-label="Uitdaging verwijderen">×</button>
    </div>
  </article>`;
}

function uitdagingForm() {
  return `<form id="uitdaging-form" class="form-grid">
    <label>Titel<input name="titel" required placeholder="Snelste top van de maand"></label>
    <label>Route<select name="klimId">${klimOpties()}</select></label>
    <label>Type
      <select name="type">
        <option value="snelste">Snelste tijd</option>
        <option value="meeste">Meeste toppen</option>
      </select>
    </label>
    <label>Start<input type="date" name="start" value="${vandaagIso()}" required></label>
    <label>Eind<input type="date" name="eind" value="${datumPlus(14)}" required></label>
    <label class="form-breed">Beschrijving<input name="beschrijving" placeholder="Wat valt er te winnen?"></label>
    <button type="submit" class="btn btn--accent">Uitdaging starten</button>
  </form>`;
}

function viewUitdagingen() {
  const volgorde = { loopt: 0, gepland: 1, afgelopen: 2 };
  const lijst = [...staat.uitdagingen].sort(
    (a, b) =>
      (volgorde[uitdagingStatus(a)] ?? 3) - (volgorde[uitdagingStatus(b)] ?? 3) ||
      String(a.eind).localeCompare(String(b.eind))
  );

  return `<section class="card">
      <div class="card-kop"><h2>Uitdagingen</h2><span class="teller">${lijst.length}</span></div>
      <p>Korte challenges op één route. De stand wordt automatisch bijgewerkt zodra er een tijd binnenkomt.</p>
      ${lijst.length ? `<div class="uitdaging-grid">${lijst.map(uitdagingKaart).join("")}</div>` : leeg("Nog geen uitdagingen.")}
    </section>
    <section class="card">
      <details class="disclosure">
        <summary>Nieuwe uitdaging</summary>
        ${uitdagingForm()}
      </details>
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Competities                                                         */
/* ------------------------------------------------------------------ */

function competitieRij(competitie) {
  const actief = competitie.id === gekozenCompetitieId;
  return `<button class="comp-rij ${actief ? "is-actief" : ""}" data-action="open-competitie" data-id="${competitie.id}">
    <span class="comp-naam">${esc(competitie.naam)}</span>
    <span class="comp-meta">${periodeKort(competitie.start, competitie.eind)} · ${competitie.deelnemers.length} deelnemers</span>
    ${statusPill(competitieStatus(competitie))}
  </button>`;
}

function competitieDetail(competitie) {
  const stand = competitieStand(staat, competitie);
  const nietDeelnemers = staat.klimmers.filter((klimmer) => !competitie.deelnemers.includes(klimmer.id));

  return `<section class="card">
    <div class="card-kop">
      <h2>${esc(competitie.naam)}</h2>
      ${statusPill(competitieStatus(competitie))}
    </div>
    <p class="meta">${periodeKort(competitie.start, competitie.eind)} · ${competitie.klimIds.length} routes · ${
      competitie.deelnemers.length
    } deelnemers</p>
    ${competitie.beschrijving ? `<p>${esc(competitie.beschrijving)}</p>` : ""}
    <h3>Stand</h3>
    ${
      stand.length
        ? `<table class="tabel">
            <thead><tr><th>#</th><th>Klimmer</th><th>Toppen</th><th>Routes</th><th>Snelste</th><th>Punten</th></tr></thead>
            <tbody>${stand
              .map(
                (rij) => `<tr class="${rij.positie === 1 ? "is-eerste" : ""}">
                  <td class="positie-cel">${rij.positie}</td>
                  <td><strong>${esc(rij.klimmer.naam)}</strong></td>
                  <td>${rij.toppen}</td>
                  <td>${rij.uniekeKlimmen}</td>
                  <td class="tijd-cel">${rij.besteTijd ? formatteerTijd(rij.besteTijd) : "—"}</td>
                  <td class="punten-cel">${rij.punten}</td>
                </tr>`
              )
              .join("")}</tbody>
          </table>`
        : leeg("Nog geen deelnemers of pogingen in deze periode.")
    }
    <h3>Deelnemers</h3>
    <div class="deelnemers">
      ${
        competitie.deelnemers
          .map(
            (id) => `<span class="deelnemer">${esc(klimmerNaam(id))}
              <button class="knop-icoon" data-action="competitie-afmelden" data-competitie="${competitie.id}" data-id="${id}" aria-label="Afmelden">×</button>
            </span>`
          )
          .join("") || `<span class="hint">Nog niemand aangemeld.</span>`
      }
    </div>
    ${
      nietDeelnemers.length
        ? `<form id="aanmeld-form" class="aanmeld">
            <select name="klimmerId">${nietDeelnemers
              .map((klimmer) => `<option value="${klimmer.id}">${esc(klimmer.naam)}</option>`)
              .join("")}</select>
            <button type="submit" class="btn btn--ghost btn--klein">Aanmelden</button>
          </form>`
        : ""
    }
    <div class="gevaar-rij">
      <button class="link link--gevaar" data-action="verwijder-competitie" data-id="${competitie.id}">Competitie verwijderen</button>
    </div>
  </section>`;
}

function competitieForm() {
  return `<form id="competitie-form" class="form-grid">
    <label>Naam<input name="naam" required placeholder="Herfstcup 2026"></label>
    <label>Start<input type="date" name="start" value="${vandaagIso()}" required></label>
    <label>Eind<input type="date" name="eind" value="${datumPlus(28)}" required></label>
    <label class="form-breed">Beschrijving<input name="beschrijving" placeholder="Korte omschrijving"></label>
    <fieldset class="form-breed route-keuze">
      <legend>Routes</legend>
      ${staat.klimmen
        .map(
          (klim) => `<label class="check">
            <input type="checkbox" name="klimIds" value="${klim.id}">
            <span>${esc(klim.naam)} <em>${esc(klim.graad)}</em></span>
          </label>`
        )
        .join("")}
    </fieldset>
    <button type="submit" class="btn btn--accent">Competitie starten</button>
  </form>`;
}

function viewCompetities() {
  const volgorde = { loopt: 0, gepland: 1, afgelopen: 2 };
  const lijst = [...staat.competities].sort(
    (a, b) =>
      (volgorde[competitieStatus(a)] ?? 3) - (volgorde[competitieStatus(b)] ?? 3) ||
      String(a.start).localeCompare(String(b.start))
  );

  if (!vindCompetitie(staat, gekozenCompetitieId)) {
    gekozenCompetitieId = lijst[0]?.id ?? null;
  }
  const gekozen = gekozenCompetitieId ? vindCompetitie(staat, gekozenCompetitieId) : null;

  return `<section class="card">
      <div class="card-kop"><h2>Competities</h2><span class="teller">${lijst.length}</span></div>
      <p>Een competitie bundelt een set routes en een periode. Alleen pogingen binnen die periode tellen mee.</p>
      ${lijst.length ? `<div class="comp-lijst">${lijst.map(competitieRij).join("")}</div>` : leeg("Nog geen competities.")}
    </section>
    ${gekozen ? competitieDetail(gekozen) : ""}
    <section class="card">
      <details class="disclosure">
        <summary>Nieuwe competitie</summary>
        ${competitieForm()}
      </details>
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Klimmers                                                            */
/* ------------------------------------------------------------------ */

function viewKlimmers() {
  const rang = new Map(ranglijst(staat).map((rij) => [rij.klimmer.id, rij]));

  return `<section class="card">
      <div class="card-kop"><h2>Klimmers</h2><span class="teller">${staat.klimmers.length}</span></div>
      <p>Voeg klimmers toe met hun circuitniveau. Nieuwe klimmers kun je direct selecteren in de timer.</p>
      <form id="klimmer-form" class="form-grid form-grid--sm">
        <label>Naam<input name="naam" required minlength="2" placeholder="Voor- en achternaam"></label>
        <label>Niveau
          <select name="circuitId">
            ${CIRCUITS.map((circuit) => `<option value="${circuit.id}">${circuit.naam} (${circuit.van}–${circuit.tot})</option>`).join("")}
          </select>
        </label>
        <button type="submit" class="btn btn--accent">Toevoegen</button>
      </form>
      ${
        staat.klimmers.length
          ? `<table class="tabel">
              <thead><tr><th>Klimmer</th><th>Niveau</th><th>Toppen</th><th>Routes</th><th>Snelste</th><th></th></tr></thead>
              <tbody>${staat.klimmers
                .map((klimmer) => {
                  const rij = rang.get(klimmer.id);
                  return `<tr>
                    <td><strong>${esc(klimmer.naam)}</strong></td>
                    <td>${circuitChip(klimmer.circuitId)}</td>
                    <td>${rij?.toppen ?? 0}</td>
                    <td>${rij?.uniekeKlimmen ?? 0}</td>
                    <td class="tijd-cel">${rij?.besteTijd ? formatteerTijd(rij.besteTijd) : "—"}</td>
                    <td><button class="knop-icoon" data-action="verwijder-klimmer" data-id="${klimmer.id}" aria-label="Klimmer verwijderen">×</button></td>
                  </tr>`;
                })
                .join("")}</tbody>
            </table>`
          : leeg("Nog geen klimmers.")
      }
    </section>
    <section class="card">
      <h2>Beheer</h2>
      <p>De app bewaart alles lokaal in deze browser. Gebruik de voorbeelddata om de werking te bekijken.</p>
      <div class="btn-rij">
        <button class="btn btn--ghost" data-action="demo">Voorbeelddata laden</button>
        <button class="btn btn--ghost btn--gevaar" data-action="wis-alles">Alles wissen</button>
      </div>
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Render & events                                                     */
/* ------------------------------------------------------------------ */

const views = {
  vandaag: viewVandaag,
  klimmen: viewKlimmen,
  timer: viewTimer,
  ranking: viewRanking,
  uitdagingen: viewUitdagingen,
  competities: viewCompetities,
  klimmers: viewKlimmers,
};

function accountHtml() {
  if (!gebruiker) return "";
  const rol = gebruiker.rol === "admin" ? "Beheerder" : "Speler";
  const beheer =
    gebruiker.rol === "admin" ? `<a class="account-link" href="admin.html">Beheer</a>` : "";
  return `
    <span class="account-naam">${esc(gebruiker.gebruikersnaam)}</span>
    <span class="account-rol">${rol}</span>
    ${beheer}
    <button type="button" data-action="uitloggen">Uitloggen</button>
  `;
}

function render() {
  for (const knop of document.querySelectorAll("#tabs button")) {
    knop.classList.toggle("active", knop.dataset.tab === tab);
  }

  const account = document.getElementById("account");
  if (account) account.innerHTML = accountHtml();

  app.innerHTML = meldingHtml() + views[tab]();
}

function schakelTimer(bron = "handmatig") {
  if (!staat.lopendeTimer) {
    if (!gekozenKlimmerId || !gekozenKlimId) {
      tab = "timer";
      zetMelding("Kies eerst een klimmer en een route.", "fout");
      render();
      return;
    }
    const uitkomst = startTimer(staat, gekozenKlimmerId, gekozenKlimId);
    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
      render();
      return;
    }
    zetMelding(null);
    bewaar();
    render();
    return;
  }

  const gestopt = stopTimer(staat);
  if (!gestopt.ok) {
    zetMelding(gestopt.fout, "fout");
    bewaar();
    render();
    return;
  }

  const uitkomst = registreerPoging(staat, {
    klimmerId: gestopt.klimmerId,
    klimId: gestopt.klimId,
    tijdMs: gestopt.tijdMs,
    bron,
  });

  if (!uitkomst.ok) {
    zetMelding(uitkomst.fout, "fout");
  } else {
    const record = isPersoonlijkRecord(staat, uitkomst.poging);
    zetMelding(
      `${record ? "Nieuw persoonlijk record! " : ""}${klimmerNaam(gestopt.klimmerId)} topte ${klimNaam(
        gestopt.klimId
      )} in ${formatteerTijd(gestopt.tijdMs)}.`,
      "ok"
    );
  }
  bewaar();
  render();
}

function verwerkKnop(bron = "arduino") {
  const nu = Date.now();
  if (isDubbelklik(laatsteKnop, nu)) return;
  laatsteKnop = nu;
  schakelTimer(bron);
}

async function verbindOfVerbreek() {
  if (arduinoStatus === "verbonden") {
    await stopVerbinding();
    arduinoStatus = "los";
    arduinoFout = null;
    zetMelding("Arduino losgekoppeld.", "ok");
    render();
    return;
  }

  arduinoStatus = "verbinden";
  arduinoFout = null;
  render();

  try {
    await verbindArduino((regel) => {
      const commando = leesCommando(regel);
      if (!commando) return;
      if (commando === "toggle") verwerkKnop("arduino");
      else if (commando === "start" && !staat.lopendeTimer) verwerkKnop("arduino");
      else if (commando === "stop" && staat.lopendeTimer) verwerkKnop("arduino");
    });
    arduinoStatus = "verbonden";
    zetMelding("Arduino verbonden. De fysieke knop is actief.", "ok");
  } catch (fout) {
    if (fout?.name === "NotFoundError") {
      arduinoStatus = "los";
      arduinoFout = null;
      zetMelding("Geen Arduino gekozen.");
    } else {
      arduinoStatus = "fout";
      arduinoFout = fout?.message ?? "Kon geen verbinding maken.";
      zetMelding(arduinoFout, "fout");
    }
  }
  render();
}

function wisSelecties() {
  gekozenKlimmerId = staat.klimmers[0]?.id ?? null;
  gekozenKlimId = staat.klimmen[0]?.id ?? null;
  gekozenCompetitieId = staat.competities[0]?.id ?? null;
  filterCircuit = "alle";
}

document.getElementById("tabs")?.addEventListener("click", (event) => {
  const knop = event.target.closest?.("button[data-tab]");
  if (!knop) return;
  tab = knop.dataset.tab;
  melding = null;
  render();
});

app.addEventListener("change", (event) => {
  const doel = event.target;
  if (doel.id === "timer-klimmer") {
    gekozenKlimmerId = Number(doel.value) || null;
    render();
  } else if (doel.id === "timer-klim") {
    gekozenKlimId = Number(doel.value) || null;
    render();
  }
});

app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;

  if (form.id === "klimmer-form") {
    const uitkomst = registreerKlimmer(staat, {
      naam: form.naam.value,
      circuitId: form.circuitId.value,
    });
    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      gekozenKlimmerId = uitkomst.klimmer.id;
      zetMelding(`${uitkomst.klimmer.naam} is toegevoegd.`);
      bewaar();
    }
    render();
    return;
  }

  if (form.id === "klim-form") {
    const uitkomst = voegKlimToe(staat, {
      naam: form.naam.value,
      graad: form.graad.value,
      circuitId: form.circuitId.value,
      wand: form.wand.value,
      setter: form.setter.value,
      beschrijving: form.beschrijving.value,
    });
    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      gekozenKlimId = uitkomst.klim.id;
      zetMelding(`${uitkomst.klim.naam} is toegevoegd.`);
      bewaar();
    }
    render();
    return;
  }

  if (form.id === "handmatig-form") {
    const tijdMs = parseTijd(form.tijd.value);
    if (tijdMs === null) {
      zetMelding("Gebruik een tijd als 12.45 of 1:04.37.", "fout");
      render();
      return;
    }
    const uitkomst = registreerPoging(staat, {
      klimmerId: form.klimmerId.value,
      klimId: form.klimId.value,
      tijdMs,
      bron: "handmatig",
    });
    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      gekozenKlimmerId = uitkomst.poging.klimmerId;
      gekozenKlimId = uitkomst.poging.klimId;
      const record = isPersoonlijkRecord(staat, uitkomst.poging);
      zetMelding(
        `${record ? "Nieuw persoonlijk record! " : ""}Poging opgeslagen: ${formatteerTijd(uitkomst.poging.tijdMs)}.`,
        "ok"
      );
      bewaar();
    }
    render();
    return;
  }

  if (form.id === "uitdaging-form") {
    const uitkomst = maakUitdaging(staat, {
      titel: form.titel.value,
      klimId: form.klimId.value,
      type: form.type.value,
      start: form.start.value,
      eind: form.eind.value,
      beschrijving: form.beschrijving.value,
    });
    zetMelding(uitkomst.ok ? "Uitdaging gestart." : uitkomst.fout, uitkomst.ok ? "ok" : "fout");
    if (uitkomst.ok) bewaar();
    render();
    return;
  }

  if (form.id === "competitie-form") {
    const vakjes = form.querySelectorAll ? [...form.querySelectorAll('input[name="klimIds"]:checked')] : [];
    const uitkomst = maakCompetitie(staat, {
      naam: form.naam.value,
      start: form.start.value,
      eind: form.eind.value,
      beschrijving: form.beschrijving.value,
      klimIds: vakjes.map((vakje) => Number(vakje.value)),
    });
    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      gekozenCompetitieId = uitkomst.competitie.id;
      zetMelding(`${uitkomst.competitie.naam} is gestart.`);
      bewaar();
    }
    render();
    return;
  }

  if (form.id === "aanmeld-form") {
    const uitkomst = meldAanVoorCompetitie(staat, gekozenCompetitieId, form.klimmerId.value);
    zetMelding(uitkomst.ok ? "Klimmer aangemeld." : uitkomst.fout, uitkomst.ok ? "ok" : "fout");
    if (uitkomst.ok) bewaar();
    render();
  }
});

app.addEventListener("click", (event) => {
  const knop = event.target.closest?.("[data-action]");
  if (!knop) return;
  const actie = knop.dataset.action;

  if (actie === "uitloggen") {
    api
      .uitloggen()
      .catch(() => {})
      .finally(() => window.location.replace("login.html"));
    return;
  }

  if (actie === "tab") {
    tab = knop.dataset.tab;
    melding = null;
    render();
    return;
  }

  if (actie === "filter") {
    filterCircuit = knop.dataset.circuit;
    render();
    return;
  }

  if (actie === "timer-toggle") {
    schakelTimer("handmatig");
    return;
  }

  if (actie === "klim-timer") {
    gekozenKlimId = Number(knop.dataset.id);
    tab = "timer";
    melding = null;
    render();
    return;
  }

  if (actie === "klim-van-maand") {
    const klim = vindKlim(staat, knop.dataset.id);
    if (!klim) return;
    const maand = maandVan();
    const wasGemarkeerd = klim.vanDeMaand === maand;
    zetKlimVanDeMaand(staat, wasGemarkeerd ? null : klim.id, maand);
    zetMelding(
      wasGemarkeerd ? "Markering van de maand verwijderd." : `${klim.naam} is nu klim van de maand.`,
      "ok"
    );
    bewaar();
    render();
    return;
  }

  if (actie === "verwijder-klim") {
    const klim = vindKlim(staat, knop.dataset.id);
    if (!klim) return;
    if (typeof confirm === "function" && !confirm(`Route "${klim.naam}" en alle pogingen verwijderen?`)) return;
    verwijderKlim(staat, klim.id);
    zetMelding(`${klim.naam} is verwijderd.`);
    bewaar();
    render();
    return;
  }

  if (actie === "verwijder-poging") {
    verwijderPoging(staat, knop.dataset.id);
    zetMelding("Poging verwijderd.");
    bewaar();
    render();
    return;
  }

  if (actie === "uitdaging-timer") {
    const uitdaging = staat.uitdagingen.find((item) => item.id === Number(knop.dataset.id));
    if (!uitdaging) return;
    gekozenKlimId = uitdaging.klimId;
    tab = "timer";
    melding = null;
    render();
    return;
  }

  if (actie === "verwijder-uitdaging") {
    verwijderUitdaging(staat, knop.dataset.id);
    zetMelding("Uitdaging verwijderd.");
    bewaar();
    render();
    return;
  }

  if (actie === "open-competitie") {
    gekozenCompetitieId = Number(knop.dataset.id);
    render();
    return;
  }

  if (actie === "competitie-afmelden") {
    meldAfVanCompetitie(staat, knop.dataset.competitie, knop.dataset.id);
    zetMelding("Klimmer afgemeld.");
    bewaar();
    render();
    return;
  }

  if (actie === "verwijder-competitie") {
    const competitie = vindCompetitie(staat, knop.dataset.id);
    if (!competitie) return;
    if (typeof confirm === "function" && !confirm(`Competitie "${competitie.naam}" verwijderen?`)) return;
    verwijderCompetitie(staat, competitie.id);
    gekozenCompetitieId = staat.competities[0]?.id ?? null;
    zetMelding("Competitie verwijderd.");
    bewaar();
    render();
    return;
  }

  if (actie === "verwijder-klimmer") {
    const klimmer = vindKlimmer(staat, knop.dataset.id);
    if (!klimmer) return;
    if (typeof confirm === "function" && !confirm(`Klimmer "${klimmer.naam}" en alle pogingen verwijderen?`)) return;
    verwijderKlimmer(staat, klimmer.id);
    wisSelecties();
    zetMelding("Klimmer verwijderd.");
    bewaar();
    render();
    return;
  }

  if (actie === "demo") {
    if (staat.klimmers.length || staat.klimmen.length) {
      zetMelding("Er staan al gegevens in de app. Wis eerst alles om de voorbeelddata te laden.", "fout");
      render();
      return;
    }
    maakDemoData(staat);
    wisSelecties();
    zetMelding("Voorbeelddata geladen.");
    bewaar();
    render();
    return;
  }

  if (actie === "wis-alles") {
    if (typeof confirm === "function" && !confirm("Alle klimmers, routes en tijden wissen?")) return;
    wisAlles(staat);
    wisSelecties();
    zetMelding("Alle gegevens gewist.");
    bewaar();
    render();
    return;
  }  if (actie === "arduino-verbind") {
    verbindOfVerbreek();
  }
});

if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space" && event.key !== " ") return;
    const doel = event.target;
    const tag = doel?.tagName?.toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea" || doel?.isContentEditable) return;
    if (tab !== "timer") return;
    event.preventDefault();
    verwerkKnop("toetsenbord");
  });
}

if (typeof window !== "undefined" && typeof window.setInterval === "function") {
  window.setInterval(() => {
    if (!staat.lopendeTimer) return;
    const element = document.getElementById("timer-display");
    if (element) element.textContent = formatteerTijd(lopendeTijd(staat));
  }, 50);
}

render();

function normaliseerStaat(waarde) {
  const resultaat = {
    klimmers: [],
    klimmen: [],
    pogingen: [],
    uitdagingen: [],
    competities: [],
    lopendeTimer: null,
    volgendeId: 1,
  };

  if (!waarde || typeof waarde !== "object") return resultaat;

  for (const veld of ["klimmers", "klimmen", "pogingen", "uitdagingen", "competities"]) {
    if (Array.isArray(waarde[veld])) resultaat[veld] = waarde[veld];
  }
  resultaat.lopendeTimer = waarde.lopendeTimer ?? null;
  resultaat.volgendeId = waarde.volgendeId ?? 1;

  return resultaat;
}

async function startSessie() {
  try {
    const { gebruiker: ingelogde } = await api.huidigeGebruiker();
    gebruiker = ingelogde;

    const { staat: serverStaat } = await api.haalStaat();
    if (serverStaat && (serverStaat.klimmers?.length || serverStaat.klimmen?.length)) {
      staat = normaliseerStaat(serverStaat);
      opslaan(staat);
      wisSelecties();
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
