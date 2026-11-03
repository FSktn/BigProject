import { login, registreer, huidigeGebruiker } from "./api.js";

const formulier = document.getElementById("auth-form");
const melding = document.getElementById("auth-melding");
const knop = document.getElementById("auth-knop");
const tabs = document.querySelector(".auth-tabs");

let modus = "login";

function toonMelding(tekst) {
  if (!tekst) {
    melding.hidden = true;
    melding.textContent = "";
    return;
  }
  melding.hidden = false;
  melding.textContent = tekst;
}

function zetModus(nieuw) {
  modus = nieuw;
  toonMelding(null);
  document.querySelectorAll(".auth-tabs button").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.modus === modus);
  });
  knop.textContent = modus === "login" ? "Inloggen" : "Account maken";
}

tabs.addEventListener("click", (event) => {
  const gekozen = event.target.closest("button[data-modus]");
  if (!gekozen) return;
  zetModus(gekozen.dataset.modus);
});

formulier.addEventListener("submit", async (event) => {
  event.preventDefault();

  const gebruikersnaam = formulier.gebruikersnaam.value.trim();
  const wachtwoord = formulier.wachtwoord.value;

  knop.disabled = true;
  toonMelding(null);

  try {
    if (modus === "login") {
      await login(gebruikersnaam, wachtwoord);
    } else {
      await registreer(gebruikersnaam, wachtwoord);
    }
    window.location.replace("index.html");
  } catch (fout) {
    toonMelding(fout.message);
    knop.disabled = false;
  }
});

// Wie al ingelogd is, gaat direct door naar de app.
huidigeGebruiker()
  .then(() => window.location.replace("index.html"))
  .catch(() => {});
