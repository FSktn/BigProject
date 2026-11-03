import {
  haalBeheerOverzicht,
  beeindigSessies,
  wijzigWachtwoord,
  uitloggen,
} from "./api.js";

const root = document.getElementById("beheer");
const naamVeld = document.getElementById("beheer-naam");

let melding = null;

function esc(waarde) {
  return String(waarde).replace(/[&<>"']/g, (teken) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[teken]));
}

function zetMelding(tekst, type = "ok") {
  melding = tekst ? { tekst, type } : null;
}

function meldingHtml() {
  if (!melding) return "";
  return `<div class="melding ${melding.type}">${esc(melding.tekst)}</div>`;
}

function datum(waarde) {
  if (!waarde) return "&ndash;";
  const moment = new Date(waarde);
  if (Number.isNaN(moment.getTime())) return "&ndash;";
  return moment.toLocaleString("nl-NL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function cijferKaart(label, waarde) {
  return `
    <div class="cijfer">
      <span class="cijfer-waarde">${esc(waarde)}</span>
      <span class="cijfer-label">${esc(label)}</span>
    </div>
  `;
}

function toernooiCel(toernooi) {
  if (!toernooi) return `<span class="leeg">nog geen toernooi</span>`;

  const status = toernooi.finaleKlaar
    ? "finale gespeeld"
    : toernooi.finaleBepaald
      ? "finale bepaald"
      : toernooi.spelers === 0
        ? "leeg"
        : "bezig";

  return `
    ${toernooi.spelers} spelers &middot; ${toernooi.gespeeld}/${toernooi.wedstrijden} gespeeld
    <br><span class="tag">${status}</span>
  `;
}

function render(overzicht) {
  const { cijfers, gebruikers, beheerder } = overzicht;
  naamVeld.textContent = beheerder.gebruikersnaam;

  const rijen = gebruikers
    .map(
      (gebruiker) => `
        <tr>
          <td>${gebruiker.id}</td>
          <td>${esc(gebruiker.gebruikersnaam)}</td>
          <td><span class="tag ${gebruiker.rol === "admin" ? "tag-admin" : ""}">${
            gebruiker.rol === "admin" ? "beheerder" : "speler"
          }</span></td>
          <td>${gebruiker.actieveSessies}</td>
          <td>${toernooiCel(gebruiker.toernooi)}</td>
          <td>${datum(gebruiker.aangemaaktOp)}</td>
          <td>${
            gebruiker.id === beheerder.id
              ? ""
              : `<button type="button" data-actie="uitloggen" data-id="${gebruiker.id}">Sessies be&euml;indigen</button>`
          }</td>
        </tr>
      `,
    )
    .join("");

  root.innerHTML = `
    ${meldingHtml()}

    <section class="cijfers">
      ${cijferKaart("accounts", cijfers.gebruikers)}
      ${cijferKaart("beheerders", cijfers.beheerders)}
      ${cijferKaart("actieve sessies", cijfers.actieveSessies)}
      ${cijferKaart("toernooien", cijfers.toernooien)}
    </section>

    <section class="card">
      <h2>Accounts</h2>
      <p class="hint">Accounts staan in MySQL, de toernooistand van elke speler in MongoDB.</p>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Gebruikersnaam</th>
            <th>Rol</th>
            <th>Sessies</th>
            <th>Toernooi</th>
            <th>Aangemaakt</th>
            <th></th>
          </tr>
        </thead>
        <tbody>${rijen || `<tr><td colspan="7">Nog geen accounts.</td></tr>`}</tbody>
      </table>
    </section>

    <section class="card">
      <h2>Wachtwoord wijzigen</h2>
      <p class="hint">Alleen voor je eigen beheerdersaccount.</p>
      <form id="wachtwoord-form" class="wachtwoord-form">
        <label>
          Huidig wachtwoord
          <input name="huidig" type="password" required autocomplete="current-password">
        </label>
        <label>
          Nieuw wachtwoord
          <input name="nieuw" type="password" required minlength="8" autocomplete="new-password">
        </label>
        <button type="submit">Opslaan</button>
      </form>
    </section>
  `;
}

async function laad() {
  try {
    render(await haalBeheerOverzicht());
  } catch (fout) {
    if (fout.status === 401 || fout.status === 403) {
      window.location.replace("admin-login.html");
      return;
    }
    root.innerHTML = `<p class="melding fout">${esc(fout.message)}</p>`;
  }
}

root.addEventListener("click", async (event) => {
  const knop = event.target.closest("[data-actie]");
  if (!knop || knop.dataset.actie !== "uitloggen") return;

  knop.disabled = true;
  try {
    const { beeindigd } = await beeindigSessies(Number(knop.dataset.id));
    zetMelding(`${beeindigd} sessie(s) beëindigd.`);
  } catch (fout) {
    zetMelding(fout.message, "fout");
  }
  laad();
});

root.addEventListener("submit", async (event) => {
  if (event.target.id !== "wachtwoord-form") return;
  event.preventDefault();

  const formulier = event.target;
  const knop = formulier.querySelector('button[type="submit"]');
  knop.disabled = true;

  try {
    await wijzigWachtwoord(formulier.huidig.value, formulier.nieuw.value);
    zetMelding("Wachtwoord gewijzigd.");
  } catch (fout) {
    zetMelding(fout.message, "fout");
  }
  laad();
});

document.getElementById("uitlog-knop").addEventListener("click", () => {
  uitloggen()
    .catch(() => {})
    .finally(() => window.location.replace("admin-login.html"));
});

laad();
