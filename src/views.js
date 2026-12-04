// alle schermen en gedeelde hulpfuncties
import {
  CIRCUITS,
  LOCATIES,
  STANDAARD_LOCATIE,
  UITDAGING_TYPES,
  circuitIndex,
  circuitNaam,
  circuitVan,
  datumKort,
  datumTijdKort,
  formatteerTijd,
  formatteerTijdKort,
  locatieNaam,
  locatieVan,
  lopendeTijd,
  maandNaam,
  maandVan,
  periodeKort,
  serieelOndersteund,
  vandaagIso,
} from "./model.js";
import {
  besteTijd,
  competitieStand,
  competitieStatus,
  klimStats,
  klimVanDeMaandStats,
  laatsteToppen,
  ranglijst,
  recordsPerKlim,
  statistieken,
  uitdagingStand,
  uitdagingStatus,
} from "./model.js";
import { vindCompetitie, vindKlim, vindKlimmer } from "./model.js";

/* ------------------------------------------------------------------ */
/* Hulpfuncties                                                        */
/* ------------------------------------------------------------------ */

// maakt tekst veilig voor in html
export function esc(waarde) {
  return String(waarde ?? "").replace(/[&<>"']/g, (teken) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[teken]));
}

// leest het id uit een formulier
export function formulierId(form) {
  return form.querySelector?.('input[name="id"]')?.value || "";
}

// geeft de locatie die nu gekozen is
export function huidigeLocatieId(staat) {
  return locatieVan(staat.locatieId) ? staat.locatieId : STANDAARD_LOCATIE;
}

// kijkt of een route bij de gekozen locatie hoort
export function hoortBijHuidigeLocatie(staat, klim) {
  return !klim?.locatieId || klim.locatieId === huidigeLocatieId(staat);
}

// zoekt de naam van een klimmer
export function klimmerNaam(staat, id) {
  return vindKlimmer(staat, id)?.naam ?? "Onbekende klimmer";
}

// zoekt de naam van een route
export function klimNaam(staat, id) {
  return vindKlim(staat, id)?.naam ?? "Onbekende route";
}

// maakt een klein label voor een circuit
export function circuitChip(id, extra = "") {
  const circuit = circuitVan(id);
  if (!circuit) return "";
  return `<span class="circuit ${extra}" style="--c:${circuit.kleur};--ct:${circuit.tekst}">${esc(circuit.naam)}</span>`;
}

// maakt een label voor de status
export function statusPill(status) {
  const labels = { loopt: "Loopt", afgelopen: "Afgelopen", gepland: "Gepland" };
  return `<span class="pill pill--${status}">${labels[status] ?? status}</span>`;
}

// maakt een label voor de bron van een poging
export function bronLabel(bron) {
  if (bron === "arduino") return "Arduino";
  if (bron === "toetsenbord") return "Spatiebalk";
  return "Handmatig";
}

// maakt een lege melding
export function leeg(tekst) {
  return `<p class="leeg">${esc(tekst)}</p>`;
}

// telt dagen op bij de datum van vandaag
export function datumPlus(dagen) {
  const datum = new Date();
  datum.setDate(datum.getDate() + dagen);
  return vandaagIso(datum);
}

// maakt de filterbalk voor circuits
export function filterBalk(filterCircuit) {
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

// maakt de opties voor een klimmer-keuzelijst
export function klimmerOpties(staat, geselecteerd) {
  return staat.klimmers
    .map(
      (klimmer) =>
        `<option value="${klimmer.id}" ${klimmer.id === Number(geselecteerd) ? "selected" : ""}>${esc(
          klimmer.naam
        )}</option>`
    )
    .join("");
}

// maakt de opties voor een route-keuzelijst
export function klimOpties(staat, geselecteerd, gekozenLocatieId) {
  return staat.klimmen
    .filter((klim) => !klim.locatieId || klim.locatieId === gekozenLocatieId)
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

/* ------------------------------------------------------------------ */
/* Klimmen                                                             */
/* ------------------------------------------------------------------ */

// maakt het scherm met alle routes
export function renderKlimmen(ctx) {
  const { staat, filterCircuit, bewerkKlimId, esc, circuitChip, leeg, huidigeLocatieId, hoortBijHuidigeLocatie, filterBalk } =
    ctx;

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
        <p class="klim-meta">${esc(locatieNaam(klim.locatieId))} · ${esc(klim.wand || "Wand onbekend")}${klim.setter ? ` · door ${esc(klim.setter)}` : ""}</p>
        ${vanMaand ? `<span class="badge badge--maand">Klim van de maand</span>` : ""}
        <dl class="klim-stats">
          <div><dt>Toppen</dt><dd>${stats.pogingen}</dd></div>
          <div><dt>Snelste</dt><dd>${stats.beste ? formatteerTijdKort(stats.beste.tijdMs) : "—"}</dd></div>
          <div><dt>Record</dt><dd class="klein">${stats.beste?.klimmer ? esc(stats.beste.klimmer.naam) : "—"}</dd></div>
        </dl>
        <div class="klim-acties">
          <button class="btn btn--accent btn--klein" data-action="klim-timer" data-id="${klim.id}">Timer</button>
          <button class="btn btn--ghost btn--klein" data-action="bewerk-klim" data-id="${klim.id}">Bewerken</button>
          <button class="btn btn--ghost btn--klein" data-action="klim-van-maand" data-id="${klim.id}">${
            vanMaand ? "Markering weg" : "Van de maand"
          }</button>
          <button class="knop-icoon" data-action="verwijder-klim" data-id="${klim.id}" title="Route verwijderen" aria-label="Route verwijderen">×</button>
        </div>
      </div>
    </article>`;
  }

  function klimForm(klim = null) {
    const gekozenLocatie = klim?.locatieId ?? huidigeLocatieId();
    return `<form id="klim-form" class="form-grid">
      <input type="hidden" name="id" value="${klim?.id ?? ""}">
      <label>Naam<input name="naam" required minlength="2" placeholder="Chalk Dust" value="${esc(klim?.naam ?? "")}"></label>
      <label>Graad<input name="graad" required placeholder="6A+" value="${esc(klim?.graad ?? "")}"></label>
      <label>Circuit
        <select name="circuitId">
          ${CIRCUITS.map(
            (circuit) =>
              `<option value="${circuit.id}" ${circuit.id === klim?.circuitId ? "selected" : ""}>${circuit.naam} (${circuit.van}–${circuit.tot})</option>`
          ).join("")}
        </select>
      </label>
      <label>Locatie
        <select name="locatieId">
          ${LOCATIES.map(
            (locatie) =>
              `<option value="${locatie.id}" ${locatie.id === gekozenLocatie ? "selected" : ""}>${esc(locatie.naam)}</option>`
          ).join("")}
        </select>
      </label>
      <label>Wand<input name="wand" placeholder="Blok A" value="${esc(klim?.wand ?? "")}"></label>
      <label>Setter<input name="setter" placeholder="Naam" value="${esc(klim?.setter ?? "")}"></label>
      <label class="form-breed">Beschrijving<input name="beschrijving" placeholder="Korte omschrijving" value="${esc(klim?.beschrijving ?? "")}"></label>
      <button type="submit" class="btn btn--accent">${klim ? "Wijzigingen opslaan" : "Route toevoegen"}</button>
      ${klim ? `<button type="button" class="btn btn--ghost" data-action="annuleer-bewerken">Annuleren</button>` : ""}
    </form>`;
  }

  const klimmen = [...staat.klimmen]
    .filter(hoortBijHuidigeLocatie)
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
      ${
        bewerkKlimId && vindKlim(staat, bewerkKlimId)
          ? `<div class="card-kop"><h2>Route aanpassen</h2></div>
             <p class="hint">De gegevens van <strong>${esc(vindKlim(staat, bewerkKlimId).naam)}</strong> staan al ingevuld.</p>
             ${klimForm(vindKlim(staat, bewerkKlimId))}`
          : `<details class="disclosure">
               <summary>Nieuwe route toevoegen</summary>
               ${klimForm()}
             </details>`
      }
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Kaart                                                               */
/* ------------------------------------------------------------------ */

// maakt een schematische 2d-plattegrond van de gekozen locatie
export function renderKaart(ctx) {
  const {
    staat,
    filterCircuit,
    esc,
    leeg,
    huidigeLocatieId,
    hoortBijHuidigeLocatie,
    filterBalk,
  } = ctx;

  const locatieId = huidigeLocatieId();
  const alleKlimmen = staat.klimmen.filter(hoortBijHuidigeLocatie);
  const klimmen = alleKlimmen
    .filter((klim) => filterCircuit === "alle" || klim.circuitId === filterCircuit)
    .sort(
      (a, b) =>
        String(a.wand || "Wand onbekend").localeCompare(String(b.wand || "Wand onbekend")) ||
        circuitIndex(a.circuitId) - circuitIndex(b.circuitId) ||
        String(a.graad).localeCompare(String(b.graad))
    );

  const wanden = new Map();
  for (const klim of klimmen) {
    const wand = String(klim.wand || "Wand onbekend").trim() || "Wand onbekend";
    if (!wanden.has(wand)) wanden.set(wand, []);
    wanden.get(wand).push(klim);
  }
  const wandNamen = [...wanden.keys()].sort((a, b) => a.localeCompare(b));

  const perCircuit = CIRCUITS.map((circuit) => ({
    circuit,
    aantal: klimmen.filter((klim) => klim.circuitId === circuit.id).length,
  })).filter((rij) => rij.aantal > 0);

  // Vaste plekken op de plattegrond. Elke wand krijgt een eigen segment.
  const SLOTS = [
    { x1: 130, y1: 100, x2: 470, y2: 100, lx: 300, ly: 82, anchor: "middle" },
    { x1: 490, y1: 100, x2: 830, y2: 100, lx: 660, ly: 82, anchor: "middle" },
    { x1: 860, y1: 120, x2: 860, y2: 270, lx: 846, ly: 195, anchor: "end" },
    { x1: 860, y1: 290, x2: 860, y2: 440, lx: 846, ly: 365, anchor: "end" },
    { x1: 830, y1: 460, x2: 490, y2: 460, lx: 660, ly: 484, anchor: "middle" },
    { x1: 470, y1: 460, x2: 130, y2: 460, lx: 300, ly: 484, anchor: "middle" },
    { x1: 100, y1: 440, x2: 100, y2: 290, lx: 114, ly: 365, anchor: "start" },
    { x1: 100, y1: 270, x2: 100, y2: 120, lx: 114, ly: 195, anchor: "start" },
  ];

  function routetag(klim, slot, index, aantal) {
    const circuit = circuitVan(klim.circuitId);
    const t = (index + 1) / (aantal + 1);
    const cx = slot.x1 + (slot.x2 - slot.x1) * t;
    const cy = slot.y1 + (slot.y2 - slot.y1) * t;
    const lengte = Math.hypot(slot.x2 - slot.x1, slot.y2 - slot.y1);
    const stap = lengte / (aantal + 1);
    const breedte = Math.min(56, Math.max(34, stap - 6));
    const hoogte = 22;
    const stats = klimStats(staat, klim.id);
    const titel = `${klim.naam} · ${klim.graad} · ${circuit?.naam ?? "Onbekend circuit"}${
      stats.beste ? ` · snelste ${formatteerTijdKort(stats.beste.tijdMs)}` : ""
    }`;

    return `<g class="kaart-route" data-action="klim-timer" data-id="${klim.id}" role="button" tabindex="0"
        aria-label="${esc(titel)}">
      <title>${esc(titel)}</title>
      <rect x="${(cx - breedte / 2).toFixed(1)}" y="${(cy - hoogte / 2).toFixed(1)}"
        width="${breedte.toFixed(1)}" height="${hoogte}" rx="7"
        fill="${circuit?.kleur ?? "#6a746e"}" stroke="rgba(255,255,255,.75)" stroke-width="1"></rect>
      <text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" text-anchor="middle" dominant-baseline="middle"
        font-size="10" font-weight="700" fill="${circuit?.tekst ?? "#ffffff"}">${esc(klim.graad)}</text>
    </g>`;
  }

  const wandSvg = wandNamen
    .map((naam, index) => {
      const slot = SLOTS[index];
      if (!slot) return "";
      const routes = wanden.get(naam);
      return `<g>
        <line class="kaart-wand" x1="${slot.x1}" y1="${slot.y1}" x2="${slot.x2}" y2="${slot.y2}"></line>
        <text class="kaart-wand-label" x="${slot.lx}" y="${slot.ly}" text-anchor="${slot.anchor}">${esc(naam)}</text>
        ${routes.map((klim, i) => routetag(klim, slot, i, routes.length)).join("")}
      </g>`;
    })
    .join("");

  const nietOpKaart = wandNamen.slice(SLOTS.length);

  const legenda = perCircuit
    .map(
      ({ circuit, aantal }) =>
        `<span class="kaart-legenda-item"><span class="kaart-dot" style="background:${circuit.kleur}"></span>${esc(
          circuit.naam
        )} <strong>${aantal}</strong></span>`
    )
    .join("");

  const lijst = wandNamen
    .map((naam) => {
      const routes = wanden.get(naam);
      return `<div class="kaart-groep">
        <h3>${esc(naam)} <span class="teller">${routes.length}</span></h3>
        <div class="kaart-chips">
          ${routes
            .map((klim) => {
              const circuit = circuitVan(klim.circuitId);
              const stats = klimStats(staat, klim.id);
              return `<button type="button" class="kaart-chip" data-action="klim-timer" data-id="${klim.id}"
                style="--c:${circuit?.kleur ?? "#6a746e"};--ct:${circuit?.tekst ?? "#ffffff"}"
                title="${esc(klim.naam)} · ${esc(klim.graad)}${
                  stats.beste ? ` · snelste ${esc(formatteerTijdKort(stats.beste.tijdMs))}` : ""
                }">
                <span>${esc(klim.naam)}</span><em>${esc(klim.graad)}</em>
              </button>`;
            })
            .join("")}
        </div>
      </div>`;
    })
    .join("");

  return `<section class="card">
    <div class="card-kop">
      <h2>Kaart · plattegrond</h2>
      <span class="teller">${esc(locatieNaam(locatieId))}</span>
    </div>
    <p>Een schematische plattegrond van de hal. Klik op een routetag om die route in de timer te zetten.</p>
    ${filterBalk()}
    ${
      klimmen.length
        ? `<div class="kaart-wrap">
            <svg class="kaart-svg" viewBox="0 0 960 560" role="img" aria-label="Plattegrond van ${esc(
              locatieNaam(locatieId)
            )}">
              <rect class="kaart-vloer" x="40" y="40" width="880" height="480" rx="28"></rect>
              <text class="kaart-noord" x="480" y="70" text-anchor="middle">NOORD</text>
              ${wandSvg}
            </svg>
          </div>
          <div class="kaart-legenda">${legenda}</div>
          ${
            nietOpKaart.length
              ? `<p class="hint">Deze wanden staan niet op de plattegrond: ${nietOpKaart
                  .map(esc)
                  .join(", ")}.</p>`
              : ""
          }
          <div class="kaart-lijst">${lijst}</div>`
        : leeg("Geen routes in dit circuit.")
    }
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Timer                                                               */
/* ------------------------------------------------------------------ */

// maakt het scherm met de timer
export function renderTimer(ctx) {
  const {
    staat,
    gekozenKlimmerId,
    gekozenKlimId,
    arduinoStatus,
    arduinoFout,
    esc,
    bronLabel,
    leeg,
    klimmerNaam,
    klimNaam,
    klimmerOpties,
    klimOpties,
  } = ctx;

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

/* ------------------------------------------------------------------ */
/* Uitdagingen                                                         */
/* ------------------------------------------------------------------ */

// maakt het scherm met uitdagingen
export function renderUitdagingen(ctx) {
  const { staat, bewerkUitdagingId, esc, statusPill, leeg, datumPlus, klimOpties } = ctx;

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
      <p class="uitdaging-meta">${klim ? `${esc(klim.naam)} · ${esc(klim.graad)} · ${esc(locatieNaam(klim.locatieId))}` : "Route verwijderd"} · ${periodeKort(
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
        <button class="btn btn--ghost btn--klein" data-action="bewerk-uitdaging" data-id="${uitdaging.id}">Bewerken</button>
        <button class="knop-icoon" data-action="verwijder-uitdaging" data-id="${uitdaging.id}" aria-label="Uitdaging verwijderen">×</button>
      </div>
    </article>`;
  }

  function uitdagingForm(uitdaging = null) {
    return `<form id="uitdaging-form" class="form-grid">
      <input type="hidden" name="id" value="${uitdaging?.id ?? ""}">
      <label>Titel<input name="titel" required placeholder="Snelste top van de maand" value="${esc(uitdaging?.titel ?? "")}"></label>
      <label>Route<select name="klimId">${klimOpties(uitdaging?.klimId)}</select></label>
      <label>Type
        <select name="type">
          <option value="snelste" ${uitdaging?.type === "snelste" ? "selected" : ""}>Snelste tijd</option>
          <option value="meeste" ${uitdaging?.type === "meeste" ? "selected" : ""}>Meeste toppen</option>
        </select>
      </label>
      <label>Start<input type="date" name="start" value="${esc(uitdaging?.start ?? vandaagIso())}" required></label>
      <label>Eind<input type="date" name="eind" value="${esc(uitdaging?.eind ?? datumPlus(14))}" required></label>
      <label class="form-breed">Beschrijving<input name="beschrijving" placeholder="Wat valt er te winnen?" value="${esc(uitdaging?.beschrijving ?? "")}"></label>
      <button type="submit" class="btn btn--accent">${uitdaging ? "Wijzigingen opslaan" : "Uitdaging starten"}</button>
      ${uitdaging ? `<button type="button" class="btn btn--ghost" data-action="annuleer-bewerken">Annuleren</button>` : ""}
    </form>`;
  }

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
      ${
        bewerkUitdagingId && staat.uitdagingen.some((item) => item.id === bewerkUitdagingId)
          ? `<div class="card-kop"><h2>Uitdaging aanpassen</h2></div>
             ${uitdagingForm(staat.uitdagingen.find((item) => item.id === bewerkUitdagingId))}`
          : `<details class="disclosure">
               <summary>Nieuwe uitdaging</summary>
               ${uitdagingForm()}
             </details>`
      }
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Competities                                                         */
/* ------------------------------------------------------------------ */

// maakt het scherm met competities
export function renderCompetities(ctx) {
  const { staat, gekozenCompetitieId, bewerkCompetitieId, esc, statusPill, leeg, datumPlus, klimmerNaam } = ctx;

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
        <button class="link" data-action="bewerk-competitie" data-id="${competitie.id}">Competitie bewerken</button>
        <button class="link link--gevaar" data-action="verwijder-competitie" data-id="${competitie.id}">Competitie verwijderen</button>
      </div>
    </section>`;
  }

  function competitieForm(competitie = null) {
    const gekozen = new Set((competitie?.klimIds ?? []).map(Number));
    return `<form id="competitie-form" class="form-grid">
      <input type="hidden" name="id" value="${competitie?.id ?? ""}">
      <label>Naam<input name="naam" required placeholder="Herfstcup 2026" value="${esc(competitie?.naam ?? "")}"></label>
      <label>Start<input type="date" name="start" value="${esc(competitie?.start ?? vandaagIso())}" required></label>
      <label>Eind<input type="date" name="eind" value="${esc(competitie?.eind ?? datumPlus(28))}" required></label>
      <label class="form-breed">Beschrijving<input name="beschrijving" placeholder="Korte omschrijving" value="${esc(competitie?.beschrijving ?? "")}"></label>
      <fieldset class="form-breed route-keuze">
        <legend>Routes</legend>
        ${staat.klimmen
          .map(
            (klim) => `<label class="check">
              <input type="checkbox" name="klimIds" value="${klim.id}" ${gekozen.has(klim.id) ? "checked" : ""}>
              <span>${esc(klim.naam)} <em>${esc(klim.graad)}</em> <small>${esc(locatieNaam(klim.locatieId))}</small></span>
            </label>`
          )
          .join("")}
      </fieldset>
      <button type="submit" class="btn btn--accent">${competitie ? "Wijzigingen opslaan" : "Competitie starten"}</button>
      ${competitie ? `<button type="button" class="btn btn--ghost" data-action="annuleer-bewerken">Annuleren</button>` : ""}
    </form>`;
  }

  const volgorde = { loopt: 0, gepland: 1, afgelopen: 2 };
  const lijst = [...staat.competities].sort(
    (a, b) =>
      (volgorde[competitieStatus(a)] ?? 3) - (volgorde[competitieStatus(b)] ?? 3) ||
      String(a.start).localeCompare(String(b.start))
  );

  const gekozen = gekozenCompetitieId ? vindCompetitie(staat, gekozenCompetitieId) : null;

  return `<section class="card">
      <div class="card-kop"><h2>Competities</h2><span class="teller">${lijst.length}</span></div>
      <p>Een competitie bundelt een set routes en een periode. Alleen pogingen binnen die periode tellen mee.</p>
      ${lijst.length ? `<div class="comp-lijst">${lijst.map(competitieRij).join("")}</div>` : leeg("Nog geen competities.")}
    </section>
    ${gekozen ? competitieDetail(gekozen) : ""}
    <section class="card">
      ${
        bewerkCompetitieId && vindCompetitie(staat, bewerkCompetitieId)
          ? `<div class="card-kop"><h2>Competitie aanpassen</h2></div>
             ${competitieForm(vindCompetitie(staat, bewerkCompetitieId))}`
          : `<details class="disclosure">
               <summary>Nieuwe competitie</summary>
               ${competitieForm()}
             </details>`
      }
    </section>`;
}

/* ------------------------------------------------------------------ */
/* Klimmers                                                            */
/* ------------------------------------------------------------------ */

// maakt het scherm met klimmers
export function renderKlimmers(ctx) {
  const { staat, bewerkKlimmerId, esc, circuitChip, leeg, huidigeLocatieId } = ctx;

  function klimmerForm(klimmer = null) {
    return `<form id="klimmer-form" class="form-grid form-grid--sm">
      <input type="hidden" name="id" value="${klimmer?.id ?? ""}">
      <label>Naam<input name="naam" required minlength="2" placeholder="Voor- en achternaam" value="${esc(klimmer?.naam ?? "")}"></label>
      <label>Niveau
        <select name="circuitId">
          ${CIRCUITS.map(
            (circuit) =>
              `<option value="${circuit.id}" ${circuit.id === klimmer?.circuitId ? "selected" : ""}>${circuit.naam} (${circuit.van}–${circuit.tot})</option>`
          ).join("")}
        </select>
      </label>
      <button type="submit" class="btn btn--accent">${klimmer ? "Wijzigingen opslaan" : "Toevoegen"}</button>
      ${klimmer ? `<button type="button" class="btn btn--ghost" data-action="annuleer-bewerken">Annuleren</button>` : ""}
    </form>`;
  }

  const rang = new Map(
    ranglijst(staat, { locatieId: huidigeLocatieId() }).map((rij) => [rij.klimmer.id, rij])
  );
  const bewerkteKlimmer = bewerkKlimmerId ? vindKlimmer(staat, bewerkKlimmerId) : null;

  return `<section class="card">
      <div class="card-kop"><h2>Klimmers</h2><span class="teller">${staat.klimmers.length}</span></div>
      <p>Voeg klimmers toe met hun circuitniveau. Nieuwe klimmers kun je direct selecteren in de timer.</p>
      ${
        bewerkteKlimmer
          ? `<div class="card-kop"><h3>Klimmer aanpassen</h3></div>
             <p class="hint">De gegevens van <strong>${esc(bewerkteKlimmer.naam)}</strong> staan al ingevuld.</p>
             ${klimmerForm(bewerkteKlimmer)}`
          : klimmerForm()
      }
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
                    <td class="cel-acties">
                      <button class="btn btn--ghost btn--klein" data-action="bewerk-klimmer" data-id="${klimmer.id}">Bewerken</button>
                      <button class="knop-icoon" data-action="verwijder-klimmer" data-id="${klimmer.id}" aria-label="Klimmer verwijderen">×</button>
                    </td>
                  </tr>`;
                })
                .join("")}</tbody>
            </table>`
          : leeg("Nog geen klimmers.")
      }
    </section>
    <section class="card">
      <h2>Beheer</h2>
      <p>De app bewaart alles op de server. Gebruik de voorbeelddata om de werking te bekijken.</p>
      <div class="btn-rij">
        <button class="btn btn--ghost" data-action="demo">Voorbeelddata laden</button>
        <button class="btn btn--ghost btn--gevaar" data-action="wis-alles">Alles wissen</button>
      </div>
    </section>`;
}

/* ------------------------------------------------------------------ */
/* NeoCity                                                             */
/* ------------------------------------------------------------------ */

// maakt het scherm voor de 3d-hal
export function renderNeoCity() {
  return `<section class="card neocity-shell">
    <div class="card-kop">
      <h2>NeoCity · 3D-boulderhal</h2>
      <span class="teller">React · Three.js · GSAP</span>
    </div>
    <p>Een interactieve 3D-hal. Kies een locatie en een circuit; de blokken in de scene en de routelijst bewegen mee.</p>
    <div id="neocity-root" class="neocity-root">
      <p class="hint">3D-scene laden…</p>
    </div>
  </section>`;
}

let neoCityBezig = false;
let neoCityModule = null;

// stopt en ruimt de 3d-scene op
export function stopNeoCity() {
  neoCityModule?.unmountNeoCity?.();
  neoCityModule = null;
}

// laadt de 3d-scene als dat nodig is
export async function startNeoCity(ctx) {
  const { staat, huidigeLocatieId, planServerSync } = ctx;
  if (typeof window === "undefined" || neoCityBezig) return;
  const root = document.getElementById("neocity-root");
  if (!root || root.dataset.mounted === "ja") return;

  neoCityBezig = true;
  root.dataset.mounted = "bezig";
  try {
    neoCityModule = await import("./neocity/index.js");
    // De gebruiker kan intussen van tab zijn gewisseld; dan is de container weg.
    if (!root.isConnected || document.getElementById("neocity-root") !== root) return;
    neoCityModule.mountNeoCity(root, {
      locaties: LOCATIES,
      circuits: CIRCUITS,
      routes: staat.klimmen.map((klim) => ({
        id: klim.id,
        naam: klim.naam,
        graad: klim.graad,
        circuitId: klim.circuitId,
        locatieId: klim.locatieId,
        setter: klim.setter,
      })),
      locatieId: huidigeLocatieId(),
      onLocatie: (id) => {
        staat.locatieId = id;
        planServerSync();
        const select = document.getElementById("locatie");
        if (select) select.value = id;
      },
    });
    root.dataset.mounted = "ja";
  } catch (fout) {
    root.dataset.mounted = "fout";
    root.innerHTML = `<div class="melding fout">
      3D-scene kon niet laden. Controleer je internetverbinding (React, Three.js en GSAP komen via esm.sh).
      <br><small>${esc(fout?.message ?? "Onbekende fout")}</small>
    </div>`;
  } finally {
    neoCityBezig = false;
  }
}
