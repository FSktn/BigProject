// Klimmen en de plattegrond.

import {
  CIRCUITS,
  LOCATIES,
  circuitIndex,
  circuitVan,
  formatteerTijdKort,
  klimStats,
  locatieNaam,
  maandVan,
  vindKlim,
} from "../model.js";

// Scherm: klimmen (alle routes).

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

// Scherm: kaart (2d-plattegrond van de hal).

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
