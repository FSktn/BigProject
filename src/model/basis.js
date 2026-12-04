// Constanten, locaties, circuits, tijdnotatie en de Arduino-koppeling.
// Dit is de onderste laag: andere modelbestanden importeren hieruit.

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

// Web Serial-koppeling met de Arduino.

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
