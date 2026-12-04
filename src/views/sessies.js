// Timer, uitdagingen en competities.

import {
  UITDAGING_TYPES,
  besteTijd,
  circuitVan,
  competitieStand,
  competitieStatus,
  formatteerTijd,
  locatieNaam,
  lopendeTijd,
  periodeKort,
  serieelOndersteund,
  uitdagingStand,
  uitdagingStatus,
  vandaagIso,
  vindCompetitie,
  vindKlim,
  vindKlimmer,
} from "../model.js";

// Scherm: timer.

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

// Scherm: uitdagingen.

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

// Scherm: competities.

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
