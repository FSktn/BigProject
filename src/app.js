import { LOCATIES, maandVan } from "./model.js";
import {
  registreerKlimmer,
  wijzigKlimmer,
  verwijderKlimmer,
  vindKlimmer,
  voegKlimToe,
  wijzigKlim,
  verwijderKlim,
  vindKlim,
  zetKlimVanDeMaand,
  registreerPoging,
  verwijderPoging,
  maakUitdaging,
  wijzigUitdaging,
  verwijderUitdaging,
  maakCompetitie,
  wijzigCompetitie,
  verwijderCompetitie,
  meldAanVoorCompetitie,
  meldAfVanCompetitie,
  vindCompetitie,
  wisAlles,
  maakStaat,
  normaliseerStaat,
  maakDemoData,
} from "./model.js";
import { laadStaatVanServer, bewaarStaatOpServer, logUit, haalHuidigeGebruiker } from "./model.js";
import {
  esc,
  formulierId,
  circuitChip,
  statusPill,
  bronLabel,
  leeg,
  datumPlus,
  huidigeLocatieId as locatieIdVanStaat,
  hoortBijHuidigeLocatie as hoortBijLocatie,
  klimmerNaam as klimmerNaamVanStaat,
  klimNaam as klimNaamVanStaat,
  filterBalk as filterBalkVoorCircuit,
  klimmerOpties as klimmerOptiesVoorStaat,
  klimOpties as klimOptiesVoorStaat,
  renderVandaag,
  renderKlimmen,
  renderTimer,
  renderRanking,
  renderUitdagingen,
  renderCompetities,
  renderKlimmers,
  renderKaart,
  renderNeoCity,
  startNeoCity,
  stopNeoCity,
} from "./views.js";
import { isPersoonlijkRecord } from "./model.js";
import { formatteerTijd, parseTijd, startTimer, stopTimer, lopendeTijd, isDubbelklik, verbindArduino, stopVerbinding, leesCommando } from "./model.js";

const isBrowser = typeof window !== "undefined";

let staat = maakStaat();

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
let bewerkKlimId = null;
let bewerkKlimmerId = null;
let bewerkUitdagingId = null;
let bewerkCompetitieId = null;
let arduinoStatus = "los";
let arduinoFout = null;
let laatsteKnop = 0;
let gebruiker = null;
let online = false;
let syncTimer = null;

// korte namen voor de helpers, zodat de rest van dit bestand leesbaar blijft
const huidigeLocatieId = () => locatieIdVanStaat(staat);
const hoortBijHuidigeLocatie = (klim) => hoortBijLocatie(staat, klim);
const klimmerNaam = (id) => klimmerNaamVanStaat(staat, id);
const klimNaam = (id) => klimNaamVanStaat(staat, id);
const filterBalk = () => filterBalkVoorCircuit(filterCircuit);
const klimmerOpties = (geselecteerd = gekozenKlimmerId) => klimmerOptiesVoorStaat(staat, geselecteerd);
const klimOpties = (geselecteerd = gekozenKlimId) =>
  klimOptiesVoorStaat(staat, geselecteerd, huidigeLocatieId());

const app = document.getElementById("app");

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

// plant opslaan op de server
function bewaar() {
  planServerSync();
}

// plant het opslaan op de server met een korte vertraging
function planServerSync() {
  if (!isBrowser || !online) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      await bewaarStaatOpServer(staat);
    } catch (fout) {
      zetMelding(`Niet op de server opgeslagen: ${fout.message}`, "fout");
      render();
    }
  }, 400);
}

// zet een melding klaar
function zetMelding(tekst, type = "ok") {
  melding = tekst ? { tekst, type } : null;
}

// maakt de html voor een melding
function meldingHtml() {
  if (!melding) return "";
  return `<div class="melding ${melding.type}" role="status">${esc(melding.tekst)}</div>`;
}

/* ------------------------------------------------------------------ */
/* Render & events                                                     */
/* ------------------------------------------------------------------ */

const views = {
  vandaag: renderVandaag,
  klimmen: renderKlimmen,
  timer: renderTimer,
  ranking: renderRanking,
  uitdagingen: renderUitdagingen,
  competities: renderCompetities,
  klimmers: renderKlimmers,
  neocity: renderNeoCity,
  kaart: renderKaart,
};

// maakt het accountblok in de topbalk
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

// zorgt dat de gekozen klimmer route en competitie nog bestaan
function zorgVoorGeldigeSelectie() {
  const gekozenKlim = vindKlim(staat, gekozenKlimId);
  if (!gekozenKlim || !hoortBijHuidigeLocatie(gekozenKlim)) {
    gekozenKlimId = staat.klimmen.find(hoortBijHuidigeLocatie)?.id ?? null;
  }
  if (!vindKlimmer(staat, gekozenKlimmerId)) gekozenKlimmerId = staat.klimmers[0]?.id ?? null;
  if (!vindCompetitie(staat, gekozenCompetitieId)) {
    gekozenCompetitieId = staat.competities[0]?.id ?? null;
  }
}

// tekent het scherm opnieuw
function render() {
  zorgVoorGeldigeSelectie();

  for (const knop of document.querySelectorAll("#tabs button")) {
    knop.classList.toggle("active", knop.dataset.tab === tab);
  }

  const account = document.getElementById("account");
  if (account) account.innerHTML = accountHtml();

  const locatieSelect = document.getElementById("locatie");
  if (locatieSelect) {
    locatieSelect.innerHTML = LOCATIES.map(
      (locatie) =>
        `<option value="${locatie.id}" ${locatie.id === huidigeLocatieId() ? "selected" : ""}>${esc(locatie.naam)}</option>`
    ).join("");
    locatieSelect.value = huidigeLocatieId();
  }

  const ctx = {
    staat,
    filterCircuit,
    gekozenKlimmerId,
    gekozenKlimId,
    gekozenCompetitieId,
    bewerkKlimId,
    bewerkKlimmerId,
    bewerkUitdagingId,
    bewerkCompetitieId,
    arduinoStatus,
    arduinoFout,
    esc,
    circuitChip,
    statusPill,
    bronLabel,
    leeg,
    datumPlus,
    huidigeLocatieId,
    hoortBijHuidigeLocatie,
    klimmerNaam,
    klimNaam,
    filterBalk,
    klimmerOpties,
    klimOpties,
    planServerSync,
  };

  // Ruim de 3d-scene op zodra we de NeoCity-tab verlaten.
  if (tab !== "neocity") stopNeoCity();

  app.innerHTML = meldingHtml() + views[tab](ctx);
  if (tab === "neocity") startNeoCity(ctx);
}

// start of stopt de timer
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

// verwerkt een druk op de knop
function verwerkKnop(bron = "arduino") {
  const nu = Date.now();
  if (isDubbelklik(laatsteKnop, nu)) return;
  laatsteKnop = nu;
  schakelTimer(bron);
}

// verbindt of verbreekt de arduino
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

// zet de keuzes terug naar de standaard
function wisSelecties() {
  gekozenKlimmerId = staat.klimmers[0]?.id ?? null;
  gekozenKlimId = staat.klimmen.find(hoortBijHuidigeLocatie)?.id ?? null;
  gekozenCompetitieId = staat.competities[0]?.id ?? null;
  filterCircuit = "alle";
  bewerkKlimId = null;
  bewerkKlimmerId = null;
  bewerkUitdagingId = null;
  bewerkCompetitieId = null;
}

// wisselt van tab
document.getElementById("tabs")?.addEventListener("click", (event) => {
  const knop = event.target.closest?.("button[data-tab]");
  if (!knop) return;
  tab = knop.dataset.tab;
  melding = null;
  render();
});

// verwerkt een keuze uit een keuzelijst
// De locatiekeuze staat in de header, buiten #app, dus luister op document.
document.addEventListener("change", (event) => {
  const doel = event.target;
  if (doel.id === "locatie") {
    staat.locatieId = doel.value;
    bewaar();
    render();
  } else if (doel.id === "timer-klimmer") {
    gekozenKlimmerId = Number(doel.value) || null;
    render();
  } else if (doel.id === "timer-klim") {
    gekozenKlimId = Number(doel.value) || null;
    render();
  }
});

// verwerkt de formulieren
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  // form.id wordt in browsers overschaduwd door <input name="id">, dus lees
  // het id-attribuut rechtstreeks.
  const formId = form.getAttribute?.("id") ?? "";

  if (formId === "klimmer-form") {
    const bestaandId = formulierId(form);
    const gegevens = {
      naam: form.naam.value,
      circuitId: form.circuitId.value,
    };
    const uitkomst = bestaandId
      ? wijzigKlimmer(staat, bestaandId, gegevens)
      : registreerKlimmer(staat, gegevens);

    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      gekozenKlimmerId = uitkomst.klimmer.id;
      bewerkKlimmerId = null;
      zetMelding(
        bestaandId
          ? `${uitkomst.klimmer.naam} is aangepast.`
          : `${uitkomst.klimmer.naam} is toegevoegd.`
      );
      bewaar();
    }
    render();
    return;
  }

  if (formId === "klim-form") {
    const bestaandId = formulierId(form);
    const gegevens = {
      naam: form.naam.value,
      graad: form.graad.value,
      circuitId: form.circuitId.value,
      locatieId: form.locatieId?.value ?? huidigeLocatieId(),
      wand: form.wand.value,
      setter: form.setter.value,
      beschrijving: form.beschrijving.value,
    };
    const uitkomst = bestaandId
      ? wijzigKlim(staat, bestaandId, gegevens)
      : voegKlimToe(staat, gegevens);

    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      gekozenKlimId = uitkomst.klim.id;
      bewerkKlimId = null;
      zetMelding(
        bestaandId
          ? `${uitkomst.klim.naam} is aangepast.`
          : `${uitkomst.klim.naam} is toegevoegd.`
      );
      bewaar();
    }
    render();
    return;
  }

  if (formId === "handmatig-form") {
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

  if (formId === "uitdaging-form") {
    const bestaandId = formulierId(form);
    const gegevens = {
      titel: form.titel.value,
      klimId: form.klimId.value,
      type: form.type.value,
      start: form.start.value,
      eind: form.eind.value,
      beschrijving: form.beschrijving.value,
    };
    const uitkomst = bestaandId
      ? wijzigUitdaging(staat, bestaandId, gegevens)
      : maakUitdaging(staat, gegevens);

    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      bewerkUitdagingId = null;
      zetMelding(bestaandId ? "Uitdaging aangepast." : "Uitdaging gestart.", "ok");
      bewaar();
    }
    render();
    return;
  }

  if (formId === "competitie-form") {
    const bestaandId = formulierId(form);
    const vakjes = form.querySelectorAll ? [...form.querySelectorAll('input[name="klimIds"]:checked')] : [];
    const gegevens = {
      naam: form.naam.value,
      start: form.start.value,
      eind: form.eind.value,
      beschrijving: form.beschrijving.value,
      klimIds: vakjes.map((vakje) => Number(vakje.value)),
    };
    const uitkomst = bestaandId
      ? wijzigCompetitie(staat, bestaandId, gegevens)
      : maakCompetitie(staat, gegevens);

    if (!uitkomst.ok) {
      zetMelding(uitkomst.fout, "fout");
    } else {
      gekozenCompetitieId = uitkomst.competitie.id;
      bewerkCompetitieId = null;
      zetMelding(
        bestaandId
          ? `${uitkomst.competitie.naam} is aangepast.`
          : `${uitkomst.competitie.naam} is gestart.`
      );
      bewaar();
    }
    render();
    return;
  }

  if (formId === "aanmeld-form") {
    const uitkomst = meldAanVoorCompetitie(staat, gekozenCompetitieId, form.klimmerId.value);
    zetMelding(uitkomst.ok ? "Klimmer aangemeld." : uitkomst.fout, uitkomst.ok ? "ok" : "fout");
    if (uitkomst.ok) bewaar();
    render();
  }
});

// verwerkt alle knoppen in het scherm
// Ook de accountknoppen in de header vallen buiten #app.
document.addEventListener("click", (event) => {
  const knop = event.target.closest?.("[data-action]");
  if (!knop) return;
  const actie = knop.dataset.action;

  if (actie === "uitloggen") {
    logUit()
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

  if (actie === "bewerk-klim") {
    bewerkKlimId = Number(knop.dataset.id);
    tab = "klimmen";
    melding = null;
    render();
    const formulier = document.getElementById("klim-form");
    formulier?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    return;
  }

  if (actie === "bewerk-klimmer") {
    bewerkKlimmerId = Number(knop.dataset.id);
    tab = "klimmers";
    melding = null;
    render();
    return;
  }

  if (actie === "bewerk-uitdaging") {
    bewerkUitdagingId = Number(knop.dataset.id);
    tab = "uitdagingen";
    melding = null;
    render();
    return;
  }

  if (actie === "bewerk-competitie") {
    bewerkCompetitieId = Number(knop.dataset.id);
    gekozenCompetitieId = Number(knop.dataset.id);
    tab = "competities";
    melding = null;
    render();
    return;
  }

  if (actie === "annuleer-bewerken") {
    bewerkKlimId = null;
    bewerkKlimmerId = null;
    bewerkUitdagingId = null;
    bewerkCompetitieId = null;
    melding = null;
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
  }

  if (actie === "arduino-verbind") {
    verbindOfVerbreek();
  }
});

// start of stopt de timer met de spatiebalk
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

// werkt de timerweergave steeds bij
if (typeof window !== "undefined" && typeof window.setInterval === "function") {
  window.setInterval(() => {
    if (!staat.lopendeTimer) return;
    const element = document.getElementById("timer-display");
    if (element) element.textContent = formatteerTijd(lopendeTijd(staat));
  }, 50);
}

render();

// haalt de gebruiker en de staat van de server op
async function startSessie() {
  try {
    const { gebruiker: ingelogde } = await haalHuidigeGebruiker();
    gebruiker = ingelogde;

    const serverStaat = await laadStaatVanServer();
    if (serverStaat && (serverStaat.klimmers?.length || serverStaat.klimmen?.length)) {
      staat = normaliseerStaat(serverStaat);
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
