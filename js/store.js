import { CONFIG } from "./config.js";

const OPSLAG_SLEUTEL = "kotc-staat";

export function maakStaat() {
  return {
    spelers: [],
    toernooi: null,
    volgendeId: 1,
  };
}

export function maakSpeler(gegevens, id) {
  return {
    id,
    naam: String(gegevens.naam ?? "").trim(),
    leeftijd: Number(gegevens.leeftijd),
    geslacht: gegevens.geslacht,
    niveau: Number(gegevens.niveau),
  };
}

export function valideerInschrijving(staat, gegevens) {
  const naam = String(gegevens.naam ?? "").trim();
  const leeftijd = Number(gegevens.leeftijd);
  const niveau = Number(gegevens.niveau);

  if (!naam) return "Vul een naam in.";
  if (naam.length < 2) return "Een naam moet minimaal 2 tekens zijn.";
  if (staat.spelers.some((s) => s.naam.toLowerCase() === naam.toLowerCase()))
    return "Deze naam is al ingeschreven.";
  if (!Number.isInteger(leeftijd) || leeftijd < 8 || leeftijd > 99)
    return "Leeftijd moet een getal tussen 8 en 99 zijn.";
  if (!["m", "v", "x"].includes(gegevens.geslacht))
    return "Kies een geslacht.";
  if (!Number.isInteger(niveau) || niveau < 1 || niveau > 5)
    return "Kies een speelniveau.";
  if (staat.spelers.length >= CONFIG.maxSpelers + CONFIG.maxReserves)
    return "Het toernooi zit vol (48 deelnemers + 2 reserves).";
  return null;
}

export function registreer(staat, gegevens) {
  const fout = valideerInschrijving(staat, gegevens);
  if (fout) return { ok: false, fout };

  const speler = maakSpeler(gegevens, staat.volgendeId);
  staat.volgendeId += 1;
  staat.spelers.push(speler);
  return { ok: true, speler };
}

export function verwijderSpeler(staat, id) {
  const index = staat.spelers.findIndex((s) => s.id === id);
  if (index === -1) return false;
  staat.spelers.splice(index, 1);
  return true;
}

export function vindSpeler(staat, id) {
  return staat.spelers.find((s) => s.id === id) ?? null;
}

export function actieveSpelers(staat) {
  return staat.spelers.slice(0, CONFIG.maxSpelers);
}

export function reserveSpelers(staat) {
  return staat.spelers.slice(CONFIG.maxSpelers);
}

export function isReserve(staat, id) {
  return reserveSpelers(staat).some((s) => s.id === id);
}

export function isVol(staat) {
  return staat.spelers.length >= CONFIG.maxSpelers + CONFIG.maxReserves;
}

export function kanLoten(staat) {
  return actieveSpelers(staat).length === CONFIG.maxSpelers;
}

export function resetToernooi(staat) {
  staat.toernooi = null;
}

export function wisAlles(staat) {
  staat.spelers = [];
  staat.toernooi = null;
  staat.volgendeId = 1;
}

export function opslaan(staat, opslag) {
  const opslagplek = opslag ?? (typeof localStorage !== "undefined" ? localStorage : null);
  if (!opslagplek) return;
  opslagplek.setItem(OPSLAG_SLEUTEL, JSON.stringify(staat));
}

export function laden(opslag) {
  const opslagplek = opslag ?? (typeof localStorage !== "undefined" ? localStorage : null);
  if (!opslagplek) return maakStaat();
  const ruw = opslagplek.getItem(OPSLAG_SLEUTEL);
  if (!ruw) return maakStaat();
  try {
    const staat = JSON.parse(ruw);
    if (!Array.isArray(staat.spelers)) return maakStaat();
    staat.toernooi = staat.toernooi ?? null;
    staat.volgendeId = staat.volgendeId ?? staat.spelers.length + 1;
    return staat;
  } catch {
    return maakStaat();
  }
}

export function maakDemoSpelers(aantal = CONFIG.maxSpelers) {
  const namen = [
    "Sanne de Vries", "Daan Bakker", "Emma Visser", "Lucas Smit", "Julia Meijer",
    "Bram de Boer", "Lotte Jansen", "Thijs Mulder", "Fleur Bos", "Ruben Vos",
    "Anna Peters", "Milan Hendriks", "Eva Dekker", "Jesse Brouwer", "Tess Dijkstra",
    "Noah van Leeuwen", "Sara Vermeer", "Levi Kok", "Mila Prins", "Finn Huisman",
    "Zoë Kramer", "Max Willems", "Nina Bakker", "Boaz Visser", "Yara Smit",
    "Sam de Graaf", "Femke Meijer", "Luuk Bos", "Iris Vos", "Tim Jansen",
    "Nora Mulder", "Jens Dekker", "Roos Peters", "Stijn Hendriks", "Sofia Brouwer",
    "Tijn Dijkstra", "Meike van Leeuwen", "Raf Vermeer", "Lisa Kok", "Dean Prins",
    "Cato Huisman", "Pieter Kramer", "Vera Willems", "Gijs Bakker", "Nina Vos",
    "Tom de Boer", "Suus Meijer", "Kees Jansen", "Ans Smit", "Wout Bos",
  ];
  const geslachten = ["m", "v", "v", "m"];
  const spelers = [];
  for (let i = 0; i < aantal; i++) {
    spelers.push({
      naam: namen[i % namen.length],
      leeftijd: 18 + (i * 7) % 45,
      geslacht: geslachten[i % geslachten.length],
      niveau: (i % 5) + 1,
    });
  }
  return spelers;
}
