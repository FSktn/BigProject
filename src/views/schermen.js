// Dashboard en ranking.

import {
  circuitNaam,
  circuitVan,
  competitieStatus,
  datumKort,
  datumTijdKort,
  formatteerTijd,
  klimVanDeMaandStats,
  laatsteToppen,
  locatieNaam,
  lopendeTijd,
  maandNaam,
  maandVan,
  periodeKort,
  ranglijst,
  recordsPerKlim,
  statistieken,
  uitdagingStand,
  uitdagingStatus,
  vindKlim,
} from "../model.js";

// Scherm: vandaag (dashboard).

// maakt het scherm vandaag
export function renderVandaag(ctx) {
  const { staat, esc, circuitChip, bronLabel, leeg, statusPill, huidigeLocatieId, klimmerNaam, klimNaam } = ctx;

  function heroKaart() {
    const data = klimVanDeMaandStats(staat, maandVan(), huidigeLocatieId());
    if (!data) {
      return `<section class="hero hero--leeg">
        <div class="hero-body">
          <p class="eyebrow">Klim van de maand</p>
          <h2>Nog geen route uitgelicht</h2>
          <p class="hero-meta">
            Markeer een route bij <strong>Routes</strong> als klim van de maand, of laad
            voorbeelddata via <strong>Klimmers</strong>.
          </p>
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
          <span>${esc(locatieNaam(klim.locatieId))}</span>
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

  const stats = statistieken(staat, new Date(), huidigeLocatieId());
  const toppen = laatsteToppen(staat, 7, huidigeLocatieId());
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

// Scherm: ranking en records.

// maakt het scherm met de ranking
export function renderRanking(ctx) {
  const { staat, filterCircuit, esc, circuitChip, leeg, huidigeLocatieId, filterBalk } = ctx;

  function ranglijstTabel() {
    const rijen = ranglijst(staat, {
      circuitId: filterCircuit === "alle" ? null : filterCircuit,
      locatieId: huidigeLocatieId(),
    });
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
    const rijen = recordsPerKlim(staat, { locatieId: huidigeLocatieId() }).filter(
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

  return `<section class="card">
      <div class="card-kop">
        <h2>Ranking</h2>
        <span class="teller">${esc(locatieNaam(huidigeLocatieId()))} · ${
          filterCircuit === "alle" ? "Alle circuits" : circuitNaam(filterCircuit)
        }</span>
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
