// Klimmers, NeoCity en gedeelde hulpfuncties.

import {
  CIRCUITS,
  LOCATIES,
  STANDAARD_LOCATIE,
  circuitVan,
  formatteerTijd,
  locatieVan,
  ranglijst,
  vandaagIso,
  vindKlim,
  vindKlimmer,
} from "../model.js";

// Gedeelde hulpfuncties voor alle schermen.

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

// Scherm: klimmers.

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

// Scherm: NeoCity (3d-boulderhal).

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
    neoCityModule = await import("../neocity/index.js");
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
