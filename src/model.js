// Gedeelde kern: constanten, tijd, opslag, ranking en datalaag.
// Alle modules die deze functies nodig hebben, importeren uit dit bestand.

// constanten, opslag, ranking, tijd en de arduino
export const CONFIG = {
  merk: "Boulder Kingz",
  ondertitel: "Klimmen, tijden en uitdagingen",
  minTijdMs: 1000,
  maxTijdMs: 30 * 60 * 1000,
  knopDebounceMs: 450,
  baudrate: 9600,
};

/**
 * De app is niet aan één hal gebonden. Elke hal heeft een eigen set routes.
 * De gekozen locatie wordt in de staat bewaard en filtert routes, ranking en timer.
 */
export const LOCATIES = [
  { id: "noord", naam: "Boulder Kingz Noord", plaats: "Noord", adres: "Havenstraat 12" },
  { id: "zuid", naam: "Boulder Kingz Zuid", plaats: "Zuid", adres: "Parklaan 4" },
  { id: "centrum", naam: "Boulder Kingz Centrum", plaats: "Centrum", adres: "Marktplein 8" },
];

export const STANDAARD_LOCATIE = LOCATIES[0].id;

// zoekt een locatie op id
export function locatieVan(id) {
  return LOCATIES.find((locatie) => locatie.id === id) ?? null;
}

// geeft de naam van een locatie
export function locatieNaam(id) {
  return locatieVan(id)?.naam ?? "Onbekende locatie";
}

export const CIRCUITS = [
  { id: "groen", naam: "Groen", kleur: "#2f9e6a", tekst: "#05301d", van: "3", tot: "4", punten: 10 },
  { id: "blauw", naam: "Blauw", kleur: "#2f6fd0", tekst: "#ffffff", van: "4+", tot: "5", punten: 20 },
  { id: "geel", naam: "Geel", kleur: "#f2c230", tekst: "#3a2b00", van: "5+", tot: "6A", punten: 30 },
  { id: "oranje", naam: "Oranje", kleur: "#ef7b32", tekst: "#3a1a00", van: "6A+", tot: "6B", punten: 40 },
  { id: "rood", naam: "Rood", kleur: "#cf3b2f", tekst: "#ffffff", van: "6B+", tot: "6C", punten: 50 },
  { id: "zwart", naam: "Zwart", kleur: "#23282c", tekst: "#f3f1ec", van: "7A", tot: "7C", punten: 60 },
];

export const UITDAGING_TYPES = {
  snelste: "Snelste tijd",
  meeste: "Meeste toppen",
};

export const MAANDEN = [
  "januari", "februari", "maart", "april", "mei", "juni",
  "juli", "augustus", "september", "oktober", "november", "december",
];

export const MAANDEN_KORT = [
  "jan", "feb", "mrt", "apr", "mei", "jun",
  "jul", "aug", "sep", "okt", "nov", "dec",
];

// zoekt een circuit op id
export function circuitVan(id) {
  return CIRCUITS.find((circuit) => circuit.id === id) ?? null;
}

// geeft de plek van een circuit in de lijst
export function circuitIndex(id) {
  return CIRCUITS.findIndex((circuit) => circuit.id === id);
}

// geeft de naam van een circuit
export function circuitNaam(id) {
  return circuitVan(id)?.naam ?? "Onbekend";
}

// geeft de datum van vandaag als jjjj-mm-dd
export function vandaagIso(nu = new Date()) {
  const jaar = nu.getFullYear();
  const maand = String(nu.getMonth() + 1).padStart(2, "0");
  const dag = String(nu.getDate()).padStart(2, "0");
  return `${jaar}-${maand}-${dag}`;
}

// geeft de maand van een datum als jjjj-mm
export function maandVan(datum = new Date()) {
  const d = datum instanceof Date ? datum : new Date(`${String(datum).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return vandaagIso().slice(0, 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// maakt van 2026-03 de tekst maart 2026
export function maandNaam(maand) {
  const [jaar, nummer] = String(maand).split("-").map(Number);
  const naam = MAANDEN[nummer - 1];
  return naam ? `${naam} ${jaar}` : String(maand);
}

// splitst een datum in jaar maand dag uur en minuut
function datumDelen(datum) {
  if (typeof datum === "string") {
    // Alleen een kale datum (jjjj-mm-dd) heeft geen tijd. Een volledige
    // ISO-datum wordt hieronder als Date geparsed, zodat de tijd zichtbaar is.
    const match = datum.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) return { jaar: +match[1], maand: +match[2], dag: +match[3], uur: null, minuut: null };
  }
  const d = datum instanceof Date ? datum : new Date(datum);
  if (Number.isNaN(d.getTime())) return null;
  return { jaar: d.getFullYear(), maand: d.getMonth() + 1, dag: d.getDate(), uur: d.getHours(), minuut: d.getMinutes() };
}

// toont een datum kort zoals 4 dec
export function datumKort(datum) {
  const delen = datumDelen(datum);
  if (!delen) return "—";
  return `${delen.dag} ${MAANDEN_KORT[delen.maand - 1]}`;
}

// toont datum en tijd kort
export function datumTijdKort(datum) {
  const delen = datumDelen(datum);
  if (!delen) return "—";
  const basis = `${delen.dag} ${MAANDEN_KORT[delen.maand - 1]}`;
  if (delen.uur === null) return basis;
  return `${basis} ${String(delen.uur).padStart(2, "0")}:${String(delen.minuut).padStart(2, "0")}`;
}

// toont een periode van start tot eind
export function periodeKort(start, eind) {
  return `${datumKort(start)} – ${datumKort(eind)}`;
}

/**
 * Formatteert milliseconden als m:ss.cc (bijv. 1:04.37).
 */
export function formatteerTijd(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return "—";
  const totaal = Math.max(0, Math.round(Number(ms)));
  const minuten = Math.floor(totaal / 60000);
  const seconden = Math.floor((totaal % 60000) / 1000);
  const centiseconden = Math.floor((totaal % 1000) / 10);
  return `${minuten}:${String(seconden).padStart(2, "0")}.${String(centiseconden).padStart(2, "0")}`;
}

/**
 * Korte weergave zonder minuten als de tijd onder een minuut blijft (bijv. 12.43).
 */
export function formatteerTijdKort(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return "—";
  const totaal = Math.max(0, Math.round(Number(ms)));
  if (totaal < 60000) {
    const seconden = Math.floor(totaal / 1000);
    const centiseconden = Math.floor((totaal % 1000) / 10);
    return `${seconden}.${String(centiseconden).padStart(2, "0")}`;
  }
  return formatteerTijd(totaal);
}

/**
 * Leest "12.4", "12,4", "1:04.37" of "64" als milliseconden.
 * Geeft null terug bij ongeldige invoer.
 */
export function parseTijd(tekst) {
  const schoon = String(tekst ?? "").trim().replace(",", ".");
  if (!schoon) return null;
  if (!/^\d+(?::\d+)?(?:\.\d+)?$/.test(schoon)) return null;

  const delen = schoon.split(":");
  let seconden;
  if (delen.length === 1) {
    seconden = Number(delen[0]);
  } else if (delen.length === 2) {
    seconden = Number(delen[0]) * 60 + Number(delen[1]);
  } else {
    return null;
  }
  if (!Number.isFinite(seconden) || seconden < 0) return null;
  return Math.round(seconden * 1000);
}

// kijkt of een tijd binnen de toegestane range valt
export function tijdIsGeldig(ms) {
  return (
    Number.isFinite(Number(ms)) &&
    Number(ms) >= CONFIG.minTijdMs &&
    Number(ms) <= CONFIG.maxTijdMs
  );
}

// start de timer voor een klimmer en een route
export function startTimer(staat, klimmerId, klimId, nu = Date.now()) {
  if (staat.lopendeTimer) return { ok: false, fout: "Er loopt al een timer." };
  if (!klimmerId) return { ok: false, fout: "Kies eerst een klimmer." };
  if (!klimId) return { ok: false, fout: "Kies eerst een route." };

  staat.lopendeTimer = {
    klimmerId: Number(klimmerId),
    klimId: Number(klimId),
    gestartOp: Number(nu),
  };
  return { ok: true, timer: staat.lopendeTimer };
}

// stopt de timer en geeft de tijd terug
export function stopTimer(staat, nu = Date.now()) {
  if (!staat.lopendeTimer) return { ok: false, fout: "Er loopt geen timer." };

  const timer = staat.lopendeTimer;
  const tijdMs = Math.max(0, Number(nu) - timer.gestartOp);
  staat.lopendeTimer = null;

  if (!tijdIsGeldig(tijdMs)) {
    return {
      ok: false,
      tijdMs,
      fout: `Deze tijd (${formatteerTijdKort(tijdMs)}) valt buiten de geldige range van ${formatteerTijd(
        CONFIG.minTijdMs
      )} tot ${formatteerTijd(CONFIG.maxTijdMs)}.`,
    };
  }
  return {
    ok: true,
    tijdMs,
    klimmerId: timer.klimmerId,
    klimId: timer.klimId,
  };
}

// geeft hoeveel tijd de timer al loopt
export function lopendeTijd(staat, nu = Date.now()) {
  if (!staat.lopendeTimer) return 0;
  return Math.max(0, Number(nu) - staat.lopendeTimer.gestartOp);
}

// kijkt of er te snel opnieuw is gedrukt
export function isDubbelklik(laatsteDruk, nu = Date.now(), drempel = CONFIG.knopDebounceMs) {
  if (!laatsteDruk) return false;
  return Number(nu) - Number(laatsteDruk) < drempel;
}

let poort = null;
let lezer = null;
let verbonden = false;

// kijkt of de browser een seriële poort ondersteunt
export function serieelOndersteund() {
  return typeof navigator !== "undefined" && Boolean(navigator.serial);
}

/**
 * Zet een regel uit de seriële poort om in een commando.
 * De Arduino stuurt "START" of "STOP"; "PRESS"/"KNOP"/"TOGGLE" wisselt.
 */
export function leesCommando(regel) {
  const schoon = String(regel ?? "").trim().toUpperCase();
  if (!schoon) return null;
  if (schoon === "START") return "start";
  if (schoon === "STOP") return "stop";
  if (schoon === "PRESS" || schoon === "KNOP" || schoon === "TOGGLE") return "toggle";
  if (schoon.includes("START")) return "start";
  if (schoon.includes("STOP")) return "stop";
  return null;
}

// opent de gekozen poort en start met lezen
async function openPoort(gekozenPoort, onRegel) {
  poort = gekozenPoort;
  await poort.open({ baudRate: CONFIG.baudrate });
  verbonden = true;

  try {
    const schrijver = poort.writable.getWriter();
    await schrijver.write(new TextEncoder().encode("RESET\n"));
    schrijver.releaseLock();
  } catch {
    // De Arduino hoeft geen commando's te ontvangen; negeren mag.
  }

  leesLus(onRegel).catch(() => {
    verbonden = false;
  });

  return { poort, stop: stopVerbinding };
}

// leest regels uit de seriële poort
async function leesLus(onRegel) {
  const decoder = new TextDecoderStream();
  const afsluiten = poort.readable.pipeTo(decoder.writable).catch(() => {});
  lezer = decoder.readable.getReader();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await lezer.read();
      if (done) break;
      buffer += value;
      let index;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const regel = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (regel) onRegel(regel);
      }
    }
  } finally {
    try {
      lezer.releaseLock();
    } catch {
      // al vrijgegeven
    }
    await afsluiten;
  }
}

/**
 * Vraagt de gebruiker om een seriële poort (Arduino) en start met lezen.
 * Moet vanuit een klik/handeling worden aangeroepen.
 */
export async function verbindArduino(onRegel) {
  if (!serieelOndersteund()) {
    throw new Error(
      "Web Serial wordt niet ondersteund. Gebruik Chrome of Edge op een computer met een USB-kabel."
    );
  }
  if (verbonden) return { poort, stop: stopVerbinding };

  const gekozen = await navigator.serial.requestPort();
  return openPoort(gekozen, onRegel);
}

// stopt de verbinding met de arduino
export async function stopVerbinding() {
  verbonden = false;
  try {
    await lezer?.cancel();
  } catch {
    // al gestopt
  }
  try {
    await poort?.close();
  } catch {
    // poort was al dicht
  }
  poort = null;
  lezer = null;
}

// maakt een lege klimstaat
export function maakStaat() {
  return {
    locatieId: STANDAARD_LOCATIE,
    klimmers: [],
    klimmen: [],
    pogingen: [],
    uitdagingen: [],
    competities: [],
    lopendeTimer: null,
    volgendeId: 1,
  };
}

// geeft een nieuw id
function nieuweId(staat) {
  const id = staat.volgendeId;
  staat.volgendeId += 1;
  return id;
}

// kijkt of tekst een geldige datum is
function isDatum(tekst) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(tekst ?? "")) && !Number.isNaN(new Date(`${tekst}T12:00:00`).getTime());
}

// controleert de naam en het circuit van een klimmer
function controleerKlimmer(staat, gegevens, bestaandId = null) {
  const naam = String(gegevens.naam ?? "").trim();
  if (!naam) return { fout: "Vul een naam in." };
  if (naam.length < 2) return { fout: "Een naam moet minimaal 2 tekens zijn." };
  const dubbel = staat.klimmers.some(
    (klimmer) => klimmer.id !== bestaandId && klimmer.naam.toLowerCase() === naam.toLowerCase()
  );
  if (dubbel) return { fout: "Deze klimmer staat al in de lijst." };
  if (!circuitVan(gegevens.circuitId)) return { fout: "Kies een circuit." };
  return { naam };
}

// controleert een start- en einddatum
function controleerPeriode(start, eind) {
  if (!isDatum(start) || !isDatum(eind)) {
    return { fout: "Vul een geldige start- en einddatum in." };
  }
  if (String(start) > String(eind)) {
    return { fout: "De einddatum moet na de startdatum liggen." };
  }
  return { start: String(start).slice(0, 10), eind: String(eind).slice(0, 10) };
}

// controleert de gegevens van een uitdaging
function controleerUitdaging(staat, gegevens) {
  const titel = String(gegevens.titel ?? "").trim();
  if (!titel) return { fout: "Vul een titel in." };
  if (!vindKlim(staat, gegevens.klimId)) return { fout: "Kies een route." };
  if (!["snelste", "meeste"].includes(gegevens.type)) return { fout: "Kies een uitdagingstype." };

  const periode = controleerPeriode(gegevens.start, gegevens.eind);
  if (periode.fout) return { fout: periode.fout };

  return {
    titel,
    klimId: Number(gegevens.klimId),
    type: gegevens.type,
    start: periode.start,
    eind: periode.eind,
    beschrijving: String(gegevens.beschrijving ?? "").trim(),
  };
}

// controleert de gegevens van een competitie
function controleerCompetitie(staat, gegevens) {
  const naam = String(gegevens.naam ?? "").trim();
  if (!naam) return { fout: "Vul een naam in." };

  const periode = controleerPeriode(gegevens.start, gegevens.eind);
  if (periode.fout) return { fout: periode.fout };

  const klimIds = [...new Set((gegevens.klimIds ?? []).map(Number))].filter((id) => vindKlim(staat, id));
  if (!klimIds.length) return { fout: "Kies minimaal één route." };

  return {
    naam,
    start: periode.start,
    eind: periode.eind,
    klimIds,
    beschrijving: String(gegevens.beschrijving ?? "").trim(),
  };
}

/* ------------------------------------------------------------------ */
/* Klimmers                                                            */
/* ------------------------------------------------------------------ */

// voegt een klimmer toe
export function registreerKlimmer(staat, gegevens) {
  const controle = controleerKlimmer(staat, gegevens);
  if (controle.fout) return { ok: false, fout: controle.fout };

  const klimmer = {
    id: nieuweId(staat),
    naam: controle.naam,
    circuitId: gegevens.circuitId,
    sinds: isDatum(gegevens.sinds) ? gegevens.sinds : vandaagIso(),
  };
  staat.klimmers.push(klimmer);
  return { ok: true, klimmer };
}

// wijzigt een klimmer
export function wijzigKlimmer(staat, id, gegevens) {
  const klimmer = vindKlimmer(staat, id);
  if (!klimmer) return { ok: false, fout: "Klimmer niet gevonden." };

  const controle = controleerKlimmer(staat, gegevens, klimmer.id);
  if (controle.fout) return { ok: false, fout: controle.fout };

  klimmer.naam = controle.naam;
  klimmer.circuitId = gegevens.circuitId;
  if (isDatum(gegevens.sinds)) klimmer.sinds = gegevens.sinds;
  return { ok: true, klimmer };
}

// verwijdert een klimmer en zijn pogingen
export function verwijderKlimmer(staat, id) {
  const klimmerId = Number(id);
  const index = staat.klimmers.findIndex((klimmer) => klimmer.id === klimmerId);
  if (index === -1) return false;

  staat.klimmers.splice(index, 1);
  staat.pogingen = staat.pogingen.filter((poging) => poging.klimmerId !== klimmerId);
  for (const competitie of staat.competities) {
    competitie.deelnemers = (competitie.deelnemers ?? []).filter(
      (deelnemer) => deelnemer !== klimmerId
    );
  }
  if (staat.lopendeTimer?.klimmerId === klimmerId) staat.lopendeTimer = null;
  return true;
}

// zoekt een klimmer op id
export function vindKlimmer(staat, id) {
  return staat.klimmers.find((klimmer) => klimmer.id === Number(id)) ?? null;
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

// controleert de gegevens van een route
function controleerRoute(staat, gegevens, bestaandId = null) {
  const naam = String(gegevens.naam ?? "").trim();
  const graad = String(gegevens.graad ?? "").trim();
  const locatieId = gegevens.locatieId ?? staat.locatieId ?? STANDAARD_LOCATIE;

  if (!naam) return { fout: "Vul een routenaam in." };
  if (!graad) return { fout: "Vul een graad in, bijvoorbeeld 6A+." };
  if (!circuitVan(gegevens.circuitId)) return { fout: "Kies een circuitkleur." };
  if (!locatieVan(locatieId)) return { fout: "Kies een bestaande locatie." };

  const dubbel = staat.klimmen.some(
    (klim) =>
      klim.id !== bestaandId &&
      (klim.locatieId ?? STANDAARD_LOCATIE) === locatieId &&
      klim.naam.toLowerCase() === naam.toLowerCase()
  );
  if (dubbel) return { fout: "Er bestaat al een route met deze naam op deze locatie." };

  return { naam, graad, locatieId };
}

// voegt een route toe
export function voegKlimToe(staat, gegevens) {
  const controle = controleerRoute(staat, gegevens);
  if (controle.fout) return { ok: false, fout: controle.fout };

  const klim = {
    id: nieuweId(staat),
    naam: controle.naam,
    graad: controle.graad,
    circuitId: gegevens.circuitId,
    locatieId: controle.locatieId,
    wand: String(gegevens.wand ?? "").trim(),
    setter: String(gegevens.setter ?? "").trim(),
    beschrijving: String(gegevens.beschrijving ?? "").trim(),
    datum: isDatum(gegevens.datum) ? gegevens.datum : vandaagIso(),
    vanDeMaand: null,
  };
  staat.klimmen.push(klim);
  return { ok: true, klim };
}

// wijzigt een route
export function wijzigKlim(staat, id, gegevens) {
  const klim = vindKlim(staat, id);
  if (!klim) return { ok: false, fout: "Route niet gevonden." };

  const controle = controleerRoute(staat, gegevens, klim.id);
  if (controle.fout) return { ok: false, fout: controle.fout };

  klim.naam = controle.naam;
  klim.graad = controle.graad;
  klim.circuitId = gegevens.circuitId;
  klim.locatieId = controle.locatieId;
  klim.wand = String(gegevens.wand ?? "").trim();
  klim.setter = String(gegevens.setter ?? "").trim();
  klim.beschrijving = String(gegevens.beschrijving ?? "").trim();
  if (isDatum(gegevens.datum)) klim.datum = gegevens.datum;

  return { ok: true, klim };
}

// verwijdert een route en de bijbehorende gegevens
export function verwijderKlim(staat, id) {
  const klimId = Number(id);
  const index = staat.klimmen.findIndex((klim) => klim.id === klimId);
  if (index === -1) return false;

  staat.klimmen.splice(index, 1);
  staat.pogingen = staat.pogingen.filter((poging) => poging.klimId !== klimId);
  staat.uitdagingen = staat.uitdagingen.filter((uitdaging) => uitdaging.klimId !== klimId);
  for (const competitie of staat.competities) {
    competitie.klimIds = (competitie.klimIds ?? []).filter((klim) => klim !== klimId);
  }
  if (staat.lopendeTimer?.klimId === klimId) staat.lopendeTimer = null;
  return true;
}

// zoekt een route op id
export function vindKlim(staat, id) {
  return staat.klimmen.find((klim) => klim.id === Number(id)) ?? null;
}

// markeert een route als klim van de maand
export function zetKlimVanDeMaand(staat, klimId, maand = maandVan()) {
  for (const klim of staat.klimmen) {
    if (klim.vanDeMaand === maand) klim.vanDeMaand = null;
  }
  if (klimId === null || klimId === undefined) return true;

  const klim = vindKlim(staat, klimId);
  if (!klim) return false;
  klim.vanDeMaand = maand;
  return true;
}

/* ------------------------------------------------------------------ */
/* Pogingen                                                            */
/* ------------------------------------------------------------------ */

// voegt een poging toe
export function registreerPoging(staat, gegevens) {
  const klimmer = vindKlimmer(staat, gegevens.klimmerId);
  const klim = vindKlim(staat, gegevens.klimId);
  if (!klimmer) return { ok: false, fout: "Kies een klimmer." };
  if (!klim) return { ok: false, fout: "Kies een route." };

  const tijdMs = Math.round(Number(gegevens.tijdMs));
  if (!Number.isFinite(tijdMs)) return { ok: false, fout: "Vul een geldige tijd in." };
  if (tijdMs < CONFIG.minTijdMs || tijdMs > CONFIG.maxTijdMs) {
    return { ok: false, fout: "De tijd valt buiten de geldige range (1 seconde tot 30 minuten)." };
  }

  const bron = ["arduino", "toetsenbord", "handmatig"].includes(gegevens.bron)
    ? gegevens.bron
    : "handmatig";

  const poging = {
    id: nieuweId(staat),
    klimmerId: klimmer.id,
    klimId: klim.id,
    tijdMs,
    bron,
    datum: gegevens.datum ?? new Date().toISOString(),
  };
  staat.pogingen.push(poging);
  return { ok: true, poging };
}

// verwijdert een poging
export function verwijderPoging(staat, id) {
  const pogingId = Number(id);
  const index = staat.pogingen.findIndex((poging) => poging.id === pogingId);
  if (index === -1) return false;
  staat.pogingen.splice(index, 1);
  return true;
}

/* ------------------------------------------------------------------ */
/* Uitdagingen                                                         */
/* ------------------------------------------------------------------ */

// maakt een nieuwe uitdaging
export function maakUitdaging(staat, gegevens) {
  const controle = controleerUitdaging(staat, gegevens);
  if (controle.fout) return { ok: false, fout: controle.fout };

  const uitdaging = { id: nieuweId(staat), ...controle };
  staat.uitdagingen.push(uitdaging);
  return { ok: true, uitdaging };
}

// wijzigt een uitdaging
export function wijzigUitdaging(staat, id, gegevens) {
  const uitdaging = staat.uitdagingen.find((item) => item.id === Number(id));
  if (!uitdaging) return { ok: false, fout: "Uitdaging niet gevonden." };

  const controle = controleerUitdaging(staat, gegevens);
  if (controle.fout) return { ok: false, fout: controle.fout };

  Object.assign(uitdaging, controle);
  return { ok: true, uitdaging };
}

// verwijdert een uitdaging
export function verwijderUitdaging(staat, id) {
  const uitdagingId = Number(id);
  const index = staat.uitdagingen.findIndex((uitdaging) => uitdaging.id === uitdagingId);
  if (index === -1) return false;
  staat.uitdagingen.splice(index, 1);
  return true;
}

/* ------------------------------------------------------------------ */
/* Competities                                                         */
/* ------------------------------------------------------------------ */

// maakt een nieuwe competitie
export function maakCompetitie(staat, gegevens) {
  const controle = controleerCompetitie(staat, gegevens);
  if (controle.fout) return { ok: false, fout: controle.fout };

  const competitie = { id: nieuweId(staat), ...controle, deelnemers: [] };
  staat.competities.push(competitie);
  return { ok: true, competitie };
}

// wijzigt een competitie
export function wijzigCompetitie(staat, id, gegevens) {
  const competitie = staat.competities.find((item) => item.id === Number(id));
  if (!competitie) return { ok: false, fout: "Competitie niet gevonden." };

  const controle = controleerCompetitie(staat, gegevens);
  if (controle.fout) return { ok: false, fout: controle.fout };

  Object.assign(competitie, controle);
  return { ok: true, competitie };
}

// verwijdert een competitie
export function verwijderCompetitie(staat, id) {
  const competitieId = Number(id);
  const index = staat.competities.findIndex((competitie) => competitie.id === competitieId);
  if (index === -1) return false;
  staat.competities.splice(index, 1);
  return true;
}

// meldt een klimmer aan voor een competitie
export function meldAanVoorCompetitie(staat, competitieId, klimmerId) {
  const competitie = staat.competities.find((item) => item.id === Number(competitieId));
  const klimmer = vindKlimmer(staat, klimmerId);
  if (!competitie) return { ok: false, fout: "Competitie niet gevonden." };
  if (!klimmer) return { ok: false, fout: "Klimmer niet gevonden." };
  competitie.deelnemers = competitie.deelnemers ?? [];
  if (competitie.deelnemers.includes(klimmer.id)) {
    return { ok: false, fout: `${klimmer.naam} doet al mee.` };
  }
  competitie.deelnemers.push(klimmer.id);
  return { ok: true, competitie };
}

// meldt een klimmer af voor een competitie
export function meldAfVanCompetitie(staat, competitieId, klimmerId) {
  const competitie = staat.competities.find((item) => item.id === Number(competitieId));
  if (!competitie) return false;
  const voor = (competitie.deelnemers ?? []).length;
  competitie.deelnemers = (competitie.deelnemers ?? []).filter(
    (id) => id !== Number(klimmerId)
  );
  return competitie.deelnemers.length !== voor;
}

// zoekt een competitie op id
export function vindCompetitie(staat, id) {
  return staat.competities.find((competitie) => competitie.id === Number(id)) ?? null;
}

/* ------------------------------------------------------------------ */
/* Opslag                                                              */
/* ------------------------------------------------------------------ */

// zoekt het hoogste id en geeft het volgende vrije id
function volgendeVrijeId(staat) {
  const ids = [
    ...staat.klimmers,
    ...staat.klimmen,
    ...staat.pogingen,
    ...staat.uitdagingen,
    ...staat.competities,
  ].map((item) => Number(item?.id) || 0);
  return (ids.length ? Math.max(...ids) : 0) + 1;
}

// maakt een oude staat weer compleet
export function normaliseerStaat(ruw) {
  const basis = maakStaat();
  if (!ruw || typeof ruw !== "object") return basis;

  const staat = {
    locatieId: locatieVan(ruw.locatieId) ? ruw.locatieId : STANDAARD_LOCATIE,
    klimmers: Array.isArray(ruw.klimmers) ? ruw.klimmers : [],
    klimmen: Array.isArray(ruw.klimmen) ? ruw.klimmen : [],
    pogingen: Array.isArray(ruw.pogingen) ? ruw.pogingen : [],
    uitdagingen: Array.isArray(ruw.uitdagingen) ? ruw.uitdagingen : [],
    competities: Array.isArray(ruw.competities) ? ruw.competities : [],
    lopendeTimer: ruw.lopendeTimer ?? null,
    volgendeId: 1,
  };
  staat.klimmen = staat.klimmen.map((klim) => ({
    ...(klim ?? {}),
    locatieId: locatieVan(klim?.locatieId) ? klim.locatieId : STANDAARD_LOCATIE,
  }));
  staat.competities = staat.competities.map((competitie) => ({
    ...(competitie ?? {}),
    klimIds: Array.isArray(competitie?.klimIds)
      ? competitie.klimIds.map(Number).filter(Number.isFinite)
      : [],
    deelnemers: Array.isArray(competitie?.deelnemers)
      ? competitie.deelnemers.map(Number).filter(Number.isFinite)
      : [],
  }));

  const opgegevenVolgendeId = Number(ruw.volgendeId);
  staat.volgendeId = Math.max(
    Number.isInteger(opgegevenVolgendeId) && opgegevenVolgendeId > 0 ? opgegevenVolgendeId : 1,
    volgendeVrijeId(staat)
  );
  return staat;
}

// wist alle gegevens van de staat
export function wisAlles(staat) {
  Object.assign(staat, maakStaat());
}

/* ------------------------------------------------------------------ */
/* Voorbeelddata                                                       */
/* ------------------------------------------------------------------ */

const DEMO_KLIMMERS = [
  ["Sanne de Vries", "rood"],
  ["Daan Bakker", "zwart"],
  ["Emma Visser", "oranje"],
  ["Lucas Smit", "geel"],
  ["Julia Meijer", "rood"],
  ["Bram de Boer", "blauw"],
  ["Lotte Jansen", "oranje"],
  ["Thijs Mulder", "zwart"],
  ["Fleur Bos", "geel"],
  ["Ruben Vos", "rood"],
  ["Anna Peters", "blauw"],
  ["Milan Hendriks", "geel"],
  ["Eva Dekker", "oranje"],
  ["Noah Brouwer", "blauw"],
  ["Tess Dijkstra", "rood"],
  ["Finn van Leeuwen", "geel"],
];

const DEMO_ROUTES = [
  ["Eerste Golf", "3", "groen", "Blok A", "Elvis", "Vriendelijke lijnen op grote grepen."],
  ["Kleine Beer", "4", "groen", "Blok A", "Elvis", "Korte traverse met een makkelijke top."],
  ["Blauwe Maandag", "4+", "blauw", "Slab", "Mila", "Balans en rustige voeten."],
  ["Zachte Landing", "5", "blauw", "Blok B", "Mila", "Overhang met goede rustpunten."],
  ["Zonnebrand", "5+", "geel", "Zuidwand", "Raf", "Zonovergoten diagonaal."],
  ["Chalk Dust", "6A", "geel", "Kantje", "Elvis", "Technische grepen en een lange move."],
  ["Oranje Boven", "6A+", "oranje", "Overhang", "Raf", "Krachtige start, technische top."],
  ["Knetter", "6B", "oranje", "Blok C", "Mila", "Dynamische move naar een kleine greep."],
  ["Rode Lantaarn", "6B+", "rood", "Kantje", "Elvis", "Lange traverse met een verraderlijke slotmove."],
  ["Diepe Haak", "6C", "rood", "Overhang", "Raf", "Haken en blijven hangen."],
  ["Midnight Oil", "7A", "zwart", "Overhang", "Mila", "Compressie en precieze voeten."],
  ["Zwarte Magie", "7B", "zwart", "Blok C", "Elvis", "Voor de liefhebbers van kleine grepen."],
  ["Boterham", "5", "blauw", "Blok B", "Raf", "Snel en vriendelijk."],
  ["Slab City", "6A", "geel", "Slab", "Mila", "Techniek boven kracht."],
];
// vult de staat met voorbeelddata
export function maakDemoData(staat, nu = new Date()) {
  if (staat.klimmers.length || staat.klimmen.length) return staat;

  const vandaag = new Date(nu);
  const dag = (verschil) => {
    const d = new Date(vandaag);
    d.setDate(d.getDate() + verschil);
    return d;
  };
  const isoDag = (d) => vandaagIso(d);

  DEMO_KLIMMERS.forEach(([naam, circuitId], index) => {
    registreerKlimmer(staat, {
      naam,
      circuitId,
      sinds: isoDag(dag(-30 - index * 5)),
    });
  });

  DEMO_ROUTES.forEach(([naam, graad, circuitId, wand, setter, beschrijving], index) => {
    const locatieId = index < 7 ? LOCATIES[0].id : index < 11 ? LOCATIES[1].id : LOCATIES[2].id;
    voegKlimToe(staat, {
      naam,
      graad,
      circuitId,
      locatieId,
      wand,
      setter,
      beschrijving,
      datum: isoDag(dag(-20 - index)),
    });
  });

  for (const klim of staat.klimmen) {
    const klimmer = staat.klimmers[klim.id % staat.klimmers.length];
    if (!klimmer) continue;
    registreerPoging(staat, {
      klimmerId: klimmer.id,
      klimId: klim.id,
      tijdMs: 6000 + (klim.id % 10) * 900,
      datum: dag(-(klim.id % 14)).toISOString(),
      bron: "arduino",
    });
  }

  const maandKlim = staat.klimmen.find((klim) => klim.naam === "Chalk Dust") ?? staat.klimmen[0];
  if (maandKlim) zetKlimVanDeMaand(staat, maandKlim.id, maandVan(vandaag));

  const snelsteKlim = staat.klimmen.find((klim) => klim.naam === "Zonnebrand") ?? staat.klimmen[0];
  if (snelsteKlim) {
    maakUitdaging(staat, {
      titel: `Snelste top: ${snelsteKlim.naam}`,
      klimId: snelsteKlim.id,
      type: "snelste",
      start: isoDag(dag(-7)),
      eind: isoDag(dag(14)),
      beschrijving: "Snelste beklimming van deze maand wint een chalkbag.",
    });
  }

  const meesteKlim = staat.klimmen.find((klim) => klim.naam === "Slab City") ?? staat.klimmen[1];
  if (meesteKlim) {
    maakUitdaging(staat, {
      titel: `Meeste toppen: ${meesteKlim.naam}`,
      klimId: meesteKlim.id,
      type: "meeste",
      start: isoDag(dag(-10)),
      eind: isoDag(dag(10)),
      beschrijving: "Elke top telt. Wie klimt hem het vaakst?",
    });
  }

  const herfst = maakCompetitie(staat, {
    naam: "Herfstcup 2026",
    start: isoDag(dag(-12)),
    eind: isoDag(dag(18)),
    klimIds: staat.klimmen.slice(1, 8).map((klim) => klim.id),
    beschrijving: "Vijf weken, zeven routes, één cup.",
  });
  if (herfst.ok) {
    for (const klimmer of staat.klimmers.slice(0, 12)) {
      meldAanVoorCompetitie(staat, herfst.competitie.id, klimmer.id);
    }
  }

  return staat;
}

// pakt alleen het datumdeel uit een datum
export function datumDeel(datum) {
  return String(datum ?? "").slice(0, 10);
}

/**
 * Oude routes hebben nog geen locatie. Die tellen mee voor elke locatie, zodat
 * bestaande gegevens na de overstap naar locaties niet verdwijnen.
 */
function hoortBijLocatie(klim, locatieId) {
  return !locatieId || !klim?.locatieId || klim.locatieId === locatieId;
}

// kijkt of een datum binnen een periode valt
export function datumInPeriode(datum, start, eind) {
  const d = datumDeel(datum);
  if (!d) return false;
  if (start && d < datumDeel(start)) return false;
  if (eind && d > datumDeel(eind)) return false;
  return true;
}

// geeft alle pogingen op een route
export function pogingenVoorKlim(staat, klimId) {
  return staat.pogingen.filter((poging) => poging.klimId === Number(klimId));
}

// zoekt de snelste poging op een route
export function bestePoging(staat, klimId, opties = {}) {
  const { klimmerId = null, start = null, eind = null, excludeId = null } = opties;
  let beste = null;
  for (const poging of staat.pogingen) {
    if (poging.klimId !== Number(klimId)) continue;
    if (excludeId !== null && poging.id === Number(excludeId)) continue;
    if (klimmerId !== null && poging.klimmerId !== Number(klimmerId)) continue;
    if (!datumInPeriode(poging.datum, start, eind)) continue;
    if (!beste || poging.tijdMs < beste.tijdMs) beste = poging;
  }
  return beste;
}

// geeft de snelste tijd op een route
export function besteTijd(staat, klimId, opties) {
  return bestePoging(staat, klimId, opties)?.tijdMs ?? null;
}

// zoekt het persoonlijk record van een klimmer
export function persoonlijkRecord(staat, klimmerId, klimId, excludeId = null) {
  return bestePoging(staat, klimId, { klimmerId, start: null, eind: null, excludeId });
}

// kijkt of een poging een persoonlijk record is
export function isPersoonlijkRecord(staat, poging) {
  return !staat.pogingen.some(
    (andere) =>
      andere.id !== poging.id &&
      andere.klimmerId === poging.klimmerId &&
      andere.klimId === poging.klimId &&
      andere.tijdMs < poging.tijdMs
  );
}

// verzamelt cijfers over een route
export function klimStats(staat, klimId) {
  const pogingen = pogingenVoorKlim(staat, klimId);
  if (!pogingen.length) {
    return { pogingen: 0, klimmers: 0, beste: null, gemiddelde: null };
  }
  const beste = pogingen.reduce((a, b) => (b.tijdMs < a.tijdMs ? b : a));
  const gemiddelde = Math.round(pogingen.reduce((som, p) => som + p.tijdMs, 0) / pogingen.length);
  return {
    pogingen: pogingen.length,
    klimmers: new Set(pogingen.map((p) => p.klimmerId)).size,
    beste: { ...beste, klimmer: vindKlimmer(staat, beste.klimmerId) },
    gemiddelde,
  };
}

// maakt de ranglijst op punten
export function ranglijst(staat, opties = {}) {
  const { circuitId = null, locatieId = null } = opties;
  const rijen = new Map();

  for (const klimmer of staat.klimmers) {
    rijen.set(klimmer.id, {
      klimmer,
      toppen: 0,
      uniekeKlimmen: 0,
      besteTijd: null,
      punten: 0,
      _klimmen: new Set(),
    });
  }

  for (const poging of staat.pogingen) {
    const klim = vindKlim(staat, poging.klimId);
    if (!klim) continue;
    if (circuitId && klim.circuitId !== circuitId) continue;
    if (!hoortBijLocatie(klim, locatieId)) continue;
    const rij = rijen.get(poging.klimmerId);
    if (!rij) continue;

    rij.toppen += 1;
    if (!rij._klimmen.has(klim.id)) {
      rij._klimmen.add(klim.id);
      rij.punten += circuitVan(klim.circuitId)?.punten ?? 0;
    }
    if (rij.besteTijd === null || poging.tijdMs < rij.besteTijd) {
      rij.besteTijd = poging.tijdMs;
    }
  }

  return [...rijen.values()]
    .map(({ _klimmen, ...rij }) => ({ ...rij, uniekeKlimmen: _klimmen.size }))
    .sort(
      (a, b) =>
        b.punten - a.punten ||
        b.uniekeKlimmen - a.uniekeKlimmen ||
        (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
        a.klimmer.naam.localeCompare(b.klimmer.naam)
    )
    .map((rij, index) => ({ ...rij, positie: index + 1 }));
}

// geeft de records per route
export function recordsPerKlim(staat, opties = {}) {
  const { locatieId = null } = opties;
  return staat.klimmen
    .filter((klim) => hoortBijLocatie(klim, locatieId))
    .map((klim) => ({
      klim,
      stats: klimStats(staat, klim.id),
    }))
    .sort(
      (a, b) =>
        circuitIndex(a.klim.circuitId) - circuitIndex(b.klim.circuitId) ||
        String(a.klim.graad).localeCompare(String(b.klim.graad)) ||
        a.klim.naam.localeCompare(b.klim.naam)
    );
}

// zoekt de klim van de maand
export function klimVanDeMaand(staat, maand = maandVan(), locatieId = null) {
  const kandidaten = staat.klimmen.filter((klim) => hoortBijLocatie(klim, locatieId));
  const gemarkeerd = kandidaten.find((klim) => klim.vanDeMaand === maand);
  if (gemarkeerd) return gemarkeerd;

  let beste = null;
  let besteAantal = 0;
  for (const klim of kandidaten) {
    const aantal = staat.pogingen.filter(
      (poging) => poging.klimId === klim.id && datumDeel(poging.datum).startsWith(maand)
    ).length;
    if (aantal > besteAantal) {
      beste = klim;
      besteAantal = aantal;
    }
  }
  return beste;
}

// verzamelt cijfers over de klim van de maand
export function klimVanDeMaandStats(staat, maand = maandVan(), locatieId = null) {
  const klim = klimVanDeMaand(staat, maand, locatieId);
  if (!klim) return null;

  const pogingen = staat.pogingen.filter(
    (poging) => poging.klimId === klim.id && datumDeel(poging.datum).startsWith(maand)
  );
  const perKlimmer = new Map();
  for (const poging of pogingen) {
    const huidig = perKlimmer.get(poging.klimmerId);
    if (!huidig || poging.tijdMs < huidig.tijdMs) {
      perKlimmer.set(poging.klimmerId, { ...poging, klimmer: vindKlimmer(staat, poging.klimmerId) });
    }
  }
  const top = [...perKlimmer.values()]
    .filter((poging) => poging.klimmer)
    .sort((a, b) => a.tijdMs - b.tijdMs)
    .slice(0, 3)
    .map((poging, index) => ({ ...poging, positie: index + 1 }));

  return {
    klim,
    pogingen: pogingen.length,
    klimmers: perKlimmer.size,
    beste: top[0] ?? null,
    top,
  };
}

// kijkt of een uitdaging loopt, gepland is of afgelopen is
export function uitdagingStatus(uitdaging, vandaag = vandaagIso()) {
  if (datumDeel(vandaag) < datumDeel(uitdaging.start)) return "gepland";
  if (datumDeel(vandaag) > datumDeel(uitdaging.eind)) return "afgelopen";
  return "loopt";
}

// maakt de stand van een uitdaging
export function uitdagingStand(staat, uitdaging) {
  const rijen = new Map();
  for (const poging of staat.pogingen) {
    if (poging.klimId !== uitdaging.klimId) continue;
    if (!datumInPeriode(poging.datum, uitdaging.start, uitdaging.eind)) continue;

    const rij = rijen.get(poging.klimmerId) ?? {
      klimmer: vindKlimmer(staat, poging.klimmerId),
      toppen: 0,
      besteTijd: null,
    };
    rij.toppen += 1;
    if (rij.besteTijd === null || poging.tijdMs < rij.besteTijd) rij.besteTijd = poging.tijdMs;
    rijen.set(poging.klimmerId, rij);
  }

  const lijst = [...rijen.values()].filter((rij) => rij.klimmer);
  lijst.sort((a, b) => {
    if (uitdaging.type === "meeste") {
      return (
        b.toppen - a.toppen ||
        (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
        a.klimmer.naam.localeCompare(b.klimmer.naam)
      );
    }
    return (
      (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
      b.toppen - a.toppen ||
      a.klimmer.naam.localeCompare(b.klimmer.naam)
    );
  });

  const metPositie = lijst.map((rij, index) => ({
    ...rij,
    positie: index + 1,
    waarde: uitdaging.type === "meeste" ? rij.toppen : rij.besteTijd,
  }));

  return { rijen: metPositie, winnaar: metPositie[0] ?? null };
}

// kijkt of een competitie loopt, gepland is of afgelopen is
export function competitieStatus(competitie, vandaag = vandaagIso()) {
  if (datumDeel(vandaag) < datumDeel(competitie.start)) return "gepland";
  if (datumDeel(vandaag) > datumDeel(competitie.eind)) return "afgelopen";
  return "loopt";
}

// maakt de stand van een competitie
export function competitieStand(staat, competitie) {
  const klimIds = new Set((competitie.klimIds ?? []).map(Number));
  const rijen = new Map();

  for (const id of competitie.deelnemers ?? []) {
    const klimmer = vindKlimmer(staat, id);
    if (!klimmer) continue;
    rijen.set(id, {
      klimmer,
      toppen: 0,
      uniekeKlimmen: 0,
      besteTijd: null,
      punten: 0,
      _klimmen: new Set(),
    });
  }

  for (const poging of staat.pogingen) {
    if (!klimIds.has(poging.klimId)) continue;
    if (!datumInPeriode(poging.datum, competitie.start, competitie.eind)) continue;
    const rij = rijen.get(poging.klimmerId);
    if (!rij) continue;

    rij.toppen += 1;
    if (!rij._klimmen.has(poging.klimId)) {
      rij._klimmen.add(poging.klimId);
      const klim = vindKlim(staat, poging.klimId);
      rij.punten += circuitVan(klim?.circuitId)?.punten ?? 0;
    }
    if (rij.besteTijd === null || poging.tijdMs < rij.besteTijd) {
      rij.besteTijd = poging.tijdMs;
    }
  }

  return [...rijen.values()]
    .map(({ _klimmen, ...rij }) => ({ ...rij, uniekeKlimmen: _klimmen.size }))
    .sort(
      (a, b) =>
        b.punten - a.punten ||
        b.uniekeKlimmen - a.uniekeKlimmen ||
        (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
        a.klimmer.naam.localeCompare(b.klimmer.naam)
    )
    .map((rij, index) => ({ ...rij, positie: index + 1 }));
}

// verzamelt de cijfers voor het dashboard
export function statistieken(staat, nu = new Date(), locatieId = null) {
  const maand = maandVan(nu);
  const klimmen = staat.klimmen.filter((klim) => hoortBijLocatie(klim, locatieId));
  const zichtbareIds = new Set(klimmen.map((klim) => klim.id));
  const pogingen = staat.pogingen.filter((poging) => zichtbareIds.has(poging.klimId));
  const toppenDezeMaand = pogingen.filter((poging) =>
    datumDeel(poging.datum).startsWith(maand)
  );
  const beste = pogingen.reduce(
    (top, poging) => (!top || poging.tijdMs < top.tijdMs ? poging : top),
    null
  );

  return {
    klimmers: staat.klimmers.length,
    klimmen: klimmen.length,
    toppen: pogingen.length,
    toppenDezeMaand: toppenDezeMaand.length,
    beste: beste
      ? {
          ...beste,
          klimmer: vindKlimmer(staat, beste.klimmerId),
          klim: vindKlim(staat, beste.klimId),
        }
      : null,
    actieveUitdagingen: staat.uitdagingen.filter((u) => uitdagingStatus(u, vandaagIso(nu)) === "loopt")
      .length,
    actieveCompetities: staat.competities.filter(
      (c) => competitieStatus(c, vandaagIso(nu)) === "loopt"
    ).length,
  };
}

// geeft de laatste toppen terug
export function laatsteToppen(staat, aantal = 8, locatieId = null) {
  return [...staat.pogingen]
    .filter((poging) => hoortBijLocatie(vindKlim(staat, poging.klimId), locatieId))
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)) || b.id - a.id)
    .slice(0, aantal)
    .map((poging) => ({
      ...poging,
      klimmer: vindKlimmer(staat, poging.klimmerId),
      klim: vindKlim(staat, poging.klimId),
      record: isPersoonlijkRecord(staat, poging),
    }));
}

// telt de routes per circuit
export function circuitTelling(staat, locatieId = null) {
  return CIRCUITS.map((circuit) => ({
    ...circuit,
    aantal: staat.klimmen.filter(
      (klim) => klim.circuitId === circuit.id && hoortBijLocatie(klim, locatieId)
    ).length,
  }));
}

// datalaag en communicatie met de server
const BASIS = "/api";

// doet een verzoek naar de server en leest de json
async function verzoek(pad, { method = "GET", body, ...rest } = {}) {
  const antwoord = await fetch(`${BASIS}${pad}`, {
    method,
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...rest,
  });

  let gegevens = null;
  try {
    gegevens = await antwoord.json();
  } catch {
    gegevens = null;
  }

  if (!antwoord.ok) {
    const fout = new Error(gegevens?.fout ?? "Er ging iets mis op de server.");
    fout.status = antwoord.status;
    throw fout;
  }

  return gegevens;
}

// logt een gebruiker in
export function login(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/login", { method: "POST", body: { gebruikersnaam, wachtwoord } });
}

// maakt een nieuw account aan
export function registreer(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/registreer", { method: "POST", body: { gebruikersnaam, wachtwoord } });
}

// logt de gebruiker uit
export function uitloggen() {
  return verzoek("/auth/uitloggen", { method: "POST" });
}

// haalt de ingelogde gebruiker op
export function huidigeGebruiker() {
  return verzoek("/auth/mij");
}

// haalt de klimstaat op
export function haalStaat() {
  return verzoek("/staat");
}

// bewaart de klimstaat
export function bewaarStaat(staat) {
  return verzoek("/staat", { method: "PUT", body: { staat } });
}

// wist de klimstaat
export function wisStaat() {
  return verzoek("/staat", { method: "DELETE" });
}

// logt een beheerder in
export function adminLogin(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/admin-login", {
    method: "POST",
    body: { gebruikersnaam, wachtwoord },
  });
}

// wijzigt het wachtwoord
export function wijzigWachtwoord(huidigWachtwoord, nieuwWachtwoord) {
  return verzoek("/auth/wachtwoord", {
    method: "PUT",
    body: { huidigWachtwoord, nieuwWachtwoord },
  });
}

// haalt het overzicht voor de beheerder op
export function haalBeheerOverzicht() {
  return verzoek("/admin/overzicht");
}

// beëindigt de sessies van een gebruiker
export function beeindigSessies(gebruikerId) {
  return verzoek(`/admin/gebruikers/${gebruikerId}/uitloggen`, { method: "POST" });
}

// haalt het rapport uit mysql op
export function haalRapport() {
  return verzoek("/admin/rapport");
}

// haalt een lijst uit een collectie op
export function haalCollectie(soort) {
  return verzoek(`/data/${soort}`);
}

// maakt een nieuw item in een collectie
export function maakItem(soort, gegevens) {
  return verzoek(`/data/${soort}`, { method: "POST", body: gegevens });
}

// wijzigt een item in een collectie
export function wijzigItem(soort, id, gegevens) {
  return verzoek(`/data/${soort}/${id}`, { method: "PUT", body: gegevens });
}

// verwijdert een item uit een collectie
export function verwijderItem(soort, id) {
  return verzoek(`/data/${soort}/${id}`, { method: "DELETE" });
}

// datalaag voor login en accounts
// logt een gebruiker in via de datalaag
export async function logIn(gebruikersnaam, wachtwoord) {
  return login(gebruikersnaam, wachtwoord);
}

// maakt een account aan via de datalaag
export async function registreerAccount(gebruikersnaam, wachtwoord) {
  return registreer(gebruikersnaam, wachtwoord);
}

// logt de gebruiker uit
export async function logUit() {
  return uitloggen();
}

// haalt de ingelogde gebruiker op
export async function haalHuidigeGebruiker() {
  return huidigeGebruiker();
}

// logt een beheerder in
export async function logInAlsBeheerder(gebruikersnaam, wachtwoord) {
  return adminLogin(gebruikersnaam, wachtwoord);
}

// wijzigt het eigen wachtwoord
export async function wijzigEigenWachtwoord(huidigWachtwoord, nieuwWachtwoord) {
  return wijzigWachtwoord(huidigWachtwoord, nieuwWachtwoord);
}

// datalaag voor de klimstaat
export async function laadStaatVanServer() {
  const { staat } = await haalStaat();
  return staat;
}

// bewaart de staat op de server
export async function bewaarStaatOpServer(staat) {
  return bewaarStaat(staat);
}

// wist de staat op de server
export async function wisStaatOpServer() {
  return wisStaat();
}

// datalaag voor de beheeromgeving
// haalt het beheerdersoverzicht op
export async function laadOverzicht() {
  return haalBeheerOverzicht();
}

// beëindigt de sessies van een gebruiker
export async function beeindigSessiesVan(gebruikerId) {
  return beeindigSessies(gebruikerId);
}

// haalt het mysql-rapport op
export async function laadRapport() {
  return haalRapport();
}
