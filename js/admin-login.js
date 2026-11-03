import { adminLogin, huidigeGebruiker } from "./api.js";

const formulier = document.getElementById("beheer-form");
const melding = document.getElementById("auth-melding");
const knop = document.getElementById("beheer-knop");

function toonMelding(tekst) {
  if (!tekst) {
    melding.hidden = true;
    melding.textContent = "";
    return;
  }
  melding.hidden = false;
  melding.textContent = tekst;
}

formulier.addEventListener("submit", async (event) => {
  event.preventDefault();

  const gebruikersnaam = formulier.gebruikersnaam.value.trim();
  const wachtwoord = formulier.wachtwoord.value;

  knop.disabled = true;
  toonMelding(null);

  try {
    await adminLogin(gebruikersnaam, wachtwoord);
    window.location.replace("admin.html");
  } catch (fout) {
    toonMelding(fout.message);
    knop.disabled = false;
  }
});

// Een beheerder die al is ingelogd gaat direct door.
huidigeGebruiker()
  .then(({ gebruiker }) => {
    if (gebruiker?.rol === "admin") window.location.replace("admin.html");
  })
  .catch(() => {});
