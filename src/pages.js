// login- en beheerdersloginpagina
import {
  logIn,
  registreerAccount,
  haalHuidigeGebruiker,
  logInAlsBeheerder,
  laadOverzicht,
  beeindigSessiesVan,
  laadRapport,
  wijzigEigenWachtwoord,
  logUit,
} from "./model.js";

const melding = document.getElementById("auth-melding");

// toont of verbergt een melding
function toonMelding(tekst) {
  if (!melding) return;
  if (!tekst) {
    melding.hidden = true;
    melding.textContent = "";
    return;
  }
  melding.hidden = false;
  melding.textContent = tekst;
}

const loginFormulier = document.getElementById("auth-form");

if (loginFormulier) {
  const knop = document.getElementById("auth-knop");
  const tabs = document.querySelector(".auth-tabs");
  let modus = "login";

  // wisselt tussen inloggen en een account maken
  function zetModus(nieuw) {
    modus = nieuw;
    toonMelding(null);
    document.querySelectorAll(".auth-tabs button").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.modus === modus);
    });
    knop.textContent = modus === "login" ? "Inloggen" : "Account maken";
  }

  // wisselt tussen inloggen en registreren
  tabs.addEventListener("click", (event) => {
    const gekozen = event.target.closest("button[data-modus]");
    if (!gekozen) return;
    zetModus(gekozen.dataset.modus);
  });

  // verstuurt het inlog- of registratieformulier
  loginFormulier.addEventListener("submit", async (event) => {
    event.preventDefault();

    const gebruikersnaam = loginFormulier.gebruikersnaam.value.trim();
    const wachtwoord = loginFormulier.wachtwoord.value;

    knop.disabled = true;
    toonMelding(null);

    try {
      if (modus === "login") {
        await logIn(gebruikersnaam, wachtwoord);
      } else {
        await registreerAccount(gebruikersnaam, wachtwoord);
      }
      window.location.replace("index.html");
    } catch (fout) {
      toonMelding(fout.message);
      knop.disabled = false;
    }
  });

  // wie al ingelogd is, gaat direct door naar de app
  haalHuidigeGebruiker()
    .then(() => window.location.replace("index.html"))
    .catch(() => {});
}

const beheerFormulier = document.getElementById("beheer-form");

if (beheerFormulier) {
  const knop = document.getElementById("beheer-knop");

  // verstuurt het beheerdersformulier
  beheerFormulier.addEventListener("submit", async (event) => {
    event.preventDefault();

    const gebruikersnaam = beheerFormulier.gebruikersnaam.value.trim();
    const wachtwoord = beheerFormulier.wachtwoord.value;

    knop.disabled = true;
    toonMelding(null);

    try {
      await logInAlsBeheerder(gebruikersnaam, wachtwoord);
      window.location.replace("admin.html");
    } catch (fout) {
      toonMelding(fout.message);
      knop.disabled = false;
    }
  });

  // een beheerder die al is ingelogd gaat direct door
  haalHuidigeGebruiker()
    .then(({ gebruiker }) => {
      if (gebruiker?.rol === "admin") window.location.replace("admin.html");
    })
    .catch(() => {});
}


// beheeromgeving (alleen actief op admin.html)
if (document.getElementById("beheer")) {
const root = document.getElementById("beheer");
const naamVeld = document.getElementById("beheer-naam");

let melding = null;

// maakt tekst veilig voor in html
function esc(waarde) {
  return String(waarde).replace(/[&<>"']/g, (teken) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[teken]));
}

// zet een melding klaar
function zetMelding(tekst, type = "ok") {
  melding = tekst ? { tekst, type } : null;
}

// maakt de html voor een melding
function meldingHtml() {
  if (!melding) return "";
  return `<div class="melding ${melding.type}">${esc(melding.tekst)}</div>`;
}

// toont een datum en tijd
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

// maakt een kaartje met een cijfer
function cijferKaart(label, waarde) {
  return `
    <div class="cijfer">
      <span class="cijfer-waarde">${esc(waarde)}</span>
      <span class="cijfer-label">${esc(label)}</span>
    </div>
  `;
}

// toont de bouldercijfers van een gebruiker
function klimCel(gegevens) {
  if (!gegevens) return `<span class="leeg">nog geen gegevens</span>`;

  const status = gegevens.pogingen === 0 ? "leeg" : "bezig";

  return `
    ${gegevens.klimmers} klimmers &middot; ${gegevens.klimmen} routes
    <br><span class="tag">${status}</span>
    <span class="leeg">${gegevens.pogingen} pogingen</span>
  `;
}

// tekent het hele beheerscherm
function render(overzicht, rapport = null) {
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
          <td>${klimCel(gebruiker.gegevens)}</td>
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
      ${cijferKaart("klimmers", cijfers.klimmers)}
      ${cijferKaart("pogingen", cijfers.pogingen)}
    </section>

    <section class="card">
      <h2>Accounts</h2>
      <p class="hint">Accounts staan in MySQL, de bouldergegevens van elke gebruiker in MongoDB.</p>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Gebruikersnaam</th>
            <th>Rol</th>
            <th>Sessies</th>
            <th>Boulderen</th>
            <th>Aangemaakt</th>
            <th></th>
          </tr>
        </thead>
        <tbody>${rijen || `<tr><td colspan="7">Nog geen accounts.</td></tr>`}</tbody>
      </table>
    </section>

    ${rapportHtml(rapport)}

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

// maakt een tabel voor het rapport
function rapportTabel(titel, kolommen, rijen, uitleg) {
  if (!rijen?.length) {
    return `<div class="rapport-blok">
      <h3>${esc(titel)}</h3>
      <p class="hint">${esc(uitleg)}</p>
      <p class="hint">Nog geen gegevens. Sla eerst een klimstaat op.</p>
    </div>`;
  }

  return `<div class="rapport-blok">
    <h3>${esc(titel)}</h3>
    <p class="hint">${esc(uitleg)}</p>
    <div class="tabel-scroll">
      <table>
        <thead><tr>${kolommen.map((kolom) => `<th>${esc(kolom)}</th>`).join("")}</tr></thead>
        <tbody>${rijen
          .map(
            (rij) =>
              `<tr>${kolommen
                .map((kolom) => `<td>${esc(rij[kolom] ?? "—")}</td>`)
                .join("")}</tr>`
          )
          .join("")}</tbody>
      </table>
    </div>
  </div>`;
}

// maakt het blok met het mysql-rapport
function rapportHtml(rapport) {
  if (!rapport) return "";

  return `<section class="card">
    <h2>Rapport uit MySQL</h2>
    <p class="hint">
      Deze tabellen komen uit complexe SELECT-query's over meerdere relationele
      tabellen (JOIN, GROUP BY, HAVING en subquery's). De documentopslag in
      MongoDB blijft de snelle kopie; MySQL is de genormaliseerde rapportage.
    </p>
    <div class="rapport-grid">
      ${rapportTabel(
        "Ranglijst per locatie",
        ["locatie", "klimmer", "toppen", "snelste_ms"],
        rapport.ranglijstPerLocatie,
        "Pogingen gecombineerd over routes, locaties en klimmers; alleen klimmers met minimaal twee toppen."
      )}
      ${rapportTabel(
        "Drukste routes",
        ["locatie", "route", "graad", "pogingen"],
        rapport.druksteRoutes,
        "Routes met meer pogingen dan het gemiddelde aantal pogingen per route (subquery)."
      )}
      ${rapportTabel(
        "Competities",
        ["competitie", "deelnemers", "routes", "pogingen"],
        rapport.competitieOverzicht,
        "Competities met hun deelnemers (koppeltabel), routes (koppeltabel) en pogingen binnen de periode."
      )}
      ${rapportTabel(
        "Topklimmer per locatie",
        ["locatie", "topklimmer", "toppen", "snelste_ms"],
        rapport.topKlimmerPerLocatie,
        "Per locatie de klimmer met de meeste toppen via een gecorreleerde subquery."
      )}
    </div>
  </section>`;
}

// haalt het overzicht en het rapport op
async function laad() {
  try {
    const [overzicht, rapport] = await Promise.all([
      laadOverzicht(),
      laadRapport().catch(() => null),
    ]);
    render(overzicht, rapport);
  } catch (fout) {
    if (fout.status === 401 || fout.status === 403) {
      window.location.replace("admin-login.html");
      return;
    }
    root.innerHTML = `<p class="melding fout">${esc(fout.message)}</p>`;
  }
}

// beëindigt sessies via de knoppen
root.addEventListener("click", async (event) => {
  const knop = event.target.closest("[data-actie]");
  if (!knop || knop.dataset.actie !== "uitloggen") return;

  knop.disabled = true;
  try {
    const { beeindigd } = await beeindigSessiesVan(Number(knop.dataset.id));
    zetMelding(`${beeindigd} sessie(s) beëindigd.`);
  } catch (fout) {
    zetMelding(fout.message, "fout");
  }
  laad();
});

// wijzigt het wachtwoord via het formulier
root.addEventListener("submit", async (event) => {
  if (event.target.getAttribute?.("id") !== "wachtwoord-form") return;
  event.preventDefault();

  const formulier = event.target;
  const knop = formulier.querySelector('button[type="submit"]');
  knop.disabled = true;

  try {
    await wijzigEigenWachtwoord(formulier.huidig.value, formulier.nieuw.value);
    zetMelding("Wachtwoord gewijzigd.");
  } catch (fout) {
    zetMelding(fout.message, "fout");
  }
  laad();
});

// logt de beheerder uit
document.getElementById("uitlog-knop").addEventListener("click", () => {
  logUit()
    .catch(() => {})
    .finally(() => window.location.replace("admin-login.html"));
});

laad();

}
