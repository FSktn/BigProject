export const CONFIG = {
  merk: "Boulder Kingz",
  ondertitel: "Boulderhal",
  locatie: "Regio Gooi",
  opslagSleutel: "boulder-kingz-staat",
  minTijdMs: 1000,
  maxTijdMs: 30 * 60 * 1000,
  knopDebounceMs: 450,
  baudrate: 9600,
};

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

export function circuitVan(id) {
  return CIRCUITS.find((circuit) => circuit.id === id) ?? null;
}

export function circuitIndex(id) {
  return CIRCUITS.findIndex((circuit) => circuit.id === id);
}

export function circuitNaam(id) {
  return circuitVan(id)?.naam ?? "Onbekend";
}

export function vandaagIso(nu = new Date()) {
  const jaar = nu.getFullYear();
  const maand = String(nu.getMonth() + 1).padStart(2, "0");
  const dag = String(nu.getDate()).padStart(2, "0");
  return `${jaar}-${maand}-${dag}`;
}

export function maandVan(datum = new Date()) {
  const d = datum instanceof Date ? datum : new Date(`${String(datum).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return vandaagIso().slice(0, 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function maandNaam(maand) {
  const [jaar, nummer] = String(maand).split("-").map(Number);
  const naam = MAANDEN[nummer - 1];
  return naam ? `${naam} ${jaar}` : String(maand);
}

function datumDelen(datum) {
  if (typeof datum === "string") {
    const match = datum.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) return { jaar: +match[1], maand: +match[2], dag: +match[3], uur: null, minuut: null };
  }
  const d = datum instanceof Date ? datum : new Date(datum);
  if (Number.isNaN(d.getTime())) return null;
  return { jaar: d.getFullYear(), maand: d.getMonth() + 1, dag: d.getDate(), uur: d.getHours(), minuut: d.getMinutes() };
}

export function datumKort(datum) {
  const delen = datumDelen(datum);
  if (!delen) return "—";
  return `${delen.dag} ${MAANDEN_KORT[delen.maand - 1]}`;
}

export function datumTijdKort(datum) {
  const delen = datumDelen(datum);
  if (!delen) return "—";
  const basis = `${delen.dag} ${MAANDEN_KORT[delen.maand - 1]}`;
  if (delen.uur === null) return basis;
  return `${basis} ${String(delen.uur).padStart(2, "0")}:${String(delen.minuut).padStart(2, "0")}`;
}

export function periodeKort(start, eind) {
  return `${datumKort(start)} – ${datumKort(eind)}`;
}

