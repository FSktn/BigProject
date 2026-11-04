import { CONFIG, CIRCUITS, circuitVan, circuitIndex, vandaagIso, maandVan } from "./config.js";

export const OPSLAG_SLEUTEL = CONFIG.opslagSleutel;

export function maakStaat() {
  return {
    klimmers: [],
    klimmen: [],
    pogingen: [],
    uitdagingen: [],
    competities: [],
    lopendeTimer: null,
    volgendeId: 1,
  };
}

function nieuweId(staat) {
  const id = staat.volgendeId;
  staat.volgendeId += 1;
  return id;
}

function opslagplek(opslag) {
  if (opslag) return opslag;
  return typeof localStorage !== "undefined" ? localStorage : null;
}

function isDatum(tekst) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(tekst ?? "")) && !Number.isNaN(new Date(`${tekst}T12:00:00`).getTime());
}

/* ------------------------------------------------------------------ */
/* Klimmers                                                            */
/* ------------------------------------------------------------------ */

export function registreerKlimmer(staat, gegevens) {
  const naam = String(gegevens.naam ?? "").trim();
  if (!naam) return { ok: false, fout: "Vul een naam in." };
  if (naam.length < 2) return { ok: false, fout: "Een naam moet minimaal 2 tekens zijn." };
  if (staat.klimmers.some((klimmer) => klimmer.naam.toLowerCase() === naam.toLowerCase())) {
    return { ok: false, fout: "Deze klimmer staat al in de lijst." };
  }
  if (!circuitVan(gegevens.circuitId)) return { ok: false, fout: "Kies een circuit." };

  const klimmer = {
    id: nieuweId(staat),
    naam,
    circuitId: gegevens.circuitId,
    sinds: isDatum(gegevens.sinds) ? gegevens.sinds : vandaagIso(),
  };
  staat.klimmers.push(klimmer);
  return { ok: true, klimmer };
}

export function verwijderKlimmer(staat, id) {
  const klimmerId = Number(id);
  const index = staat.klimmers.findIndex((klimmer) => klimmer.id === klimmerId);
  if (index === -1) return false;

  staat.klimmers.splice(index, 1);
  staat.pogingen = staat.pogingen.filter((poging) => poging.klimmerId !== klimmerId);
  for (const competitie of staat.competities) {
    competitie.deelnemers = competitie.deelnemers.filter((deelnemer) => deelnemer !== klimmerId);
  }
  if (staat.lopendeTimer?.klimmerId === klimmerId) staat.lopendeTimer = null;
  return true;
}

export function vindKlimmer(staat, id) {
  return staat.klimmers.find((klimmer) => klimmer.id === Number(id)) ?? null;
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

export function voegKlimToe(staat, gegevens) {
  const naam = String(gegevens.naam ?? "").trim();
  const graad = String(gegevens.graad ?? "").trim();
  if (!naam) return { ok: false, fout: "Vul een routenaam in." };
  if (staat.klimmen.some((klim) => klim.naam.toLowerCase() === naam.toLowerCase())) {
    return { ok: false, fout: "Er bestaat al een route met deze naam." };
  }
  if (!graad) return { ok: false, fout: "Vul een graad in, bijvoorbeeld 6A+." };
  if (!circuitVan(gegevens.circuitId)) return { ok: false, fout: "Kies een circuitkleur." };

  const klim = {
    id: nieuweId(staat),
    naam,
    graad,
    circuitId: gegevens.circuitId,
    wand: String(gegevens.wand ?? "").trim(),
    setter: String(gegevens.setter ?? "").trim(),
    beschrijving: String(gegevens.beschrijving ?? "").trim(),
    datum: isDatum(gegevens.datum) ? gegevens.datum : vandaagIso(),
    vanDeMaand: null,
  };
  staat.klimmen.push(klim);
  return { ok: true, klim };
}

export function verwijderKlim(staat, id) {
  const klimId = Number(id);
  const index = staat.klimmen.findIndex((klim) => klim.id === klimId);
  if (index === -1) return false;

  staat.klimmen.splice(index, 1);
  staat.pogingen = staat.pogingen.filter((poging) => poging.klimId !== klimId);
  staat.uitdagingen = staat.uitdagingen.filter((uitdaging) => uitdaging.klimId !== klimId);
  for (const competitie of staat.competities) {
    competitie.klimIds = competitie.klimIds.filter((klim) => klim !== klimId);
  }
  if (staat.lopendeTimer?.klimId === klimId) staat.lopendeTimer = null;
  return true;
}

export function vindKlim(staat, id) {
  return staat.klimmen.find((klim) => klim.id === Number(id)) ?? null;
}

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

export function maakUitdaging(staat, gegevens) {
  const titel = String(gegevens.titel ?? "").trim();
  if (!titel) return { ok: false, fout: "Vul een titel in." };
  if (!vindKlim(staat, gegevens.klimId)) return { ok: false, fout: "Kies een route." };
  if (!["snelste", "meeste"].includes(gegevens.type)) return { ok: false, fout: "Kies een uitdagingstype." };
  if (!isDatum(gegevens.start) || !isDatum(gegevens.eind)) {
    return { ok: false, fout: "Vul een geldige start- en einddatum in." };
  }
  if (String(gegevens.start) > String(gegevens.eind)) {
    return { ok: false, fout: "De einddatum moet na de startdatum liggen." };
  }

  const uitdaging = {
    id: nieuweId(staat),
    titel,
    klimId: Number(gegevens.klimId),
    type: gegevens.type,
    start: String(gegevens.start).slice(0, 10),
    eind: String(gegevens.eind).slice(0, 10),
    beschrijving: String(gegevens.beschrijving ?? "").trim(),
  };
  staat.uitdagingen.push(uitdaging);
  return { ok: true, uitdaging };
}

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

export function maakCompetitie(staat, gegevens) {
  const naam = String(gegevens.naam ?? "").trim();
  if (!naam) return { ok: false, fout: "Vul een naam in." };
  if (!isDatum(gegevens.start) || !isDatum(gegevens.eind)) {
    return { ok: false, fout: "Vul een geldige start- en einddatum in." };
  }
  if (String(gegevens.start) > String(gegevens.eind)) {
    return { ok: false, fout: "De einddatum moet na de startdatum liggen." };
  }

  const klimIds = [...new Set((gegevens.klimIds ?? []).map(Number))].filter((id) => vindKlim(staat, id));
  if (!klimIds.length) return { ok: false, fout: "Kies minimaal één route." };

  const competitie = {
    id: nieuweId(staat),
    naam,
    start: String(gegevens.start).slice(0, 10),
    eind: String(gegevens.eind).slice(0, 10),
    klimIds,
    deelnemers: [],
    beschrijving: String(gegevens.beschrijving ?? "").trim(),
  };
  staat.competities.push(competitie);
  return { ok: true, competitie };
}

export function verwijderCompetitie(staat, id) {
  const competitieId = Number(id);
  const index = staat.competities.findIndex((competitie) => competitie.id === competitieId);
  if (index === -1) return false;
  staat.competities.splice(index, 1);
  return true;
}

export function meldAanVoorCompetitie(staat, competitieId, klimmerId) {
  const competitie = staat.competities.find((item) => item.id === Number(competitieId));
  const klimmer = vindKlimmer(staat, klimmerId);
  if (!competitie) return { ok: false, fout: "Competitie niet gevonden." };
  if (!klimmer) return { ok: false, fout: "Klimmer niet gevonden." };
  if (competitie.deelnemers.includes(klimmer.id)) {
    return { ok: false, fout: `${klimmer.naam} doet al mee.` };
  }
  competitie.deelnemers.push(klimmer.id);
  return { ok: true, competitie };
}

export function meldAfVanCompetitie(staat, competitieId, klimmerId) {
  const competitie = staat.competities.find((item) => item.id === Number(competitieId));
  if (!competitie) return false;
  const voor = competitie.deelnemers.length;
  competitie.deelnemers = competitie.deelnemers.filter((id) => id !== Number(klimmerId));
  return competitie.deelnemers.length !== voor;
}

export function vindCompetitie(staat, id) {
  return staat.competities.find((competitie) => competitie.id === Number(id)) ?? null;
}

/* ------------------------------------------------------------------ */
/* Opslag                                                              */
/* ------------------------------------------------------------------ */

export function opslaan(staat, opslag) {
  const plek = opslagplek(opslag);
  if (!plek) return;
  plek.setItem(OPSLAG_SLEUTEL, JSON.stringify(staat));
}

function volgendeVrijeId(staat) {
  const ids = [
    ...staat.klimmers,
    ...staat.klimmen,
    ...staat.pogingen,
    ...staat.uitdagingen,
    ...staat.competities,
  ].map((item) => Number(item.id) || 0);
  return (ids.length ? Math.max(...ids) : 0) + 1;
}

function normaliseer(ruw) {
  const basis = maakStaat();
  if (!ruw || typeof ruw !== "object") return basis;

  const staat = {
    klimmers: Array.isArray(ruw.klimmers) ? ruw.klimmers : [],
    klimmen: Array.isArray(ruw.klimmen) ? ruw.klimmen : [],
    pogingen: Array.isArray(ruw.pogingen) ? ruw.pogingen : [],
    uitdagingen: Array.isArray(ruw.uitdagingen) ? ruw.uitdagingen : [],
    competities: Array.isArray(ruw.competities) ? ruw.competities : [],
    lopendeTimer: ruw.lopendeTimer ?? null,
    volgendeId: Number.isInteger(ruw.volgendeId) ? ruw.volgendeId : 1,
  };
  if (staat.volgendeId < 1) staat.volgendeId = volgendeVrijeId(staat);
  return staat;
}

export function laden(opslag) {
  const plek = opslagplek(opslag);
  if (!plek) return maakStaat();
  const ruw = plek.getItem(OPSLAG_SLEUTEL);
  if (!ruw) return maakStaat();
  try {
    return normaliseer(JSON.parse(ruw));
  } catch {
    return maakStaat();
  }
}

export function heeftStaat(opslag) {
  const plek = opslagplek(opslag);
  return Boolean(plek?.getItem(OPSLAG_SLEUTEL));
}

/**
 * Laadt de opgeslagen staat of vult een nieuwe staat met voorbeelddata,
 * zodat de app nooit leeg opent.
 */
export function laadOfStart(opslag, nu = new Date()) {
  if (heeftStaat(opslag)) return laden(opslag);
  const staat = maakStaat();
  maakDemoData(staat, nu);
  opslaan(staat, opslag);
  return staat;
}

export function wisAlles(staat) {
  Object.assign(staat, maakStaat());
}

/* ------------------------------------------------------------------ */
/* Voorbeelddata                                                       */
/* ------------------------------------------------------------------ */

function maakRandom(zaadje) {
  let waarde = zaadje >>> 0;
  return function random() {
    waarde = (waarde * 1664525 + 1013904223) >>> 0;
    return waarde / 4294967296;
  };
}

function schud(lijst, random) {
  const kopie = [...lijst];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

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

export function maakDemoData(staat, nu = new Date()) {
  if (staat.klimmers.length || staat.klimmen.length) return staat;

  const random = maakRandom(20261103);
  const vandaag = new Date(nu);
  const dag = (verschil) => {
    const d = new Date(vandaag);
    d.setDate(d.getDate() + verschil);
    return d;
  };
  const isoDag = (d) => vandaagIso(d);

  for (const [naam, circuitId] of DEMO_KLIMMERS) {
    registreerKlimmer(staat, {
      naam,
      circuitId,
      sinds: isoDag(dag(-90 - Math.floor(random() * 160))),
    });
  }

  for (const [naam, graad, circuitId, wand, setter, beschrijving] of DEMO_ROUTES) {
    voegKlimToe(staat, {
      naam,
      graad,
      circuitId,
      wand,
      setter,
      beschrijving,
      datum: isoDag(dag(-30 - Math.floor(random() * 120))),
    });
  }

  const rangVanKlimmer = (klimmer) => circuitIndex(klimmer.circuitId);
  const rangVanKlim = (klim) => circuitIndex(klim.circuitId);

  for (const klimmer of staat.klimmers) {
    const maxRang = Math.min(CIRCUITS.length - 1, rangVanKlimmer(klimmer) + (random() < 0.3 ? 1 : 0));
    const kandidaten = staat.klimmen.filter((klim) => rangVanKlim(klim) <= maxRang);
    const gekozen = schud(kandidaten, random).slice(0, 3 + Math.floor(random() * 4));

    for (const klim of gekozen) {
      const pogingen = 1 + (random() < 0.35 ? 1 : 0);
      for (let i = 0; i < pogingen; i++) {
        const klimRang = rangVanKlim(klim);
        const basis =
          5.5 + klimRang * 2.4 + random() * 7 - (rangVanKlimmer(klimmer) - klimRang) * 1.2 + random() * 3;
        const tijdMs = Math.max(3200, Math.round((basis * 1000) / 10) * 10);
        const datum = new Date(dag(-Math.floor(random() * 21)));
        datum.setHours(10 + Math.floor(random() * 10), Math.floor(random() * 60), 0, 0);
        registreerPoging(staat, {
          klimmerId: klimmer.id,
          klimId: klim.id,
          tijdMs,
          datum: datum.toISOString(),
          bron: random() < 0.4 ? "arduino" : random() < 0.7 ? "toetsenbord" : "handmatig",
        });
      }
    }
  }

  // Zorg dat elke route minimaal één poging heeft.
  for (const klim of staat.klimmen) {
    if (staat.pogingen.some((poging) => poging.klimId === klim.id)) continue;
    const kanshebbers = staat.klimmers.filter((klimmer) => rangVanKlimmer(klimmer) >= rangVanKlim(klim));
    const klimmer = kanshebbers[Math.floor(random() * kanshebbers.length)] ?? staat.klimmers[0];
    if (!klimmer) continue;
    const datum = new Date(dag(-Math.floor(random() * 21)));
    datum.setHours(17, 30, 0, 0);
    registreerPoging(staat, {
      klimmerId: klimmer.id,
      klimId: klim.id,
      tijdMs: Math.round((9000 + random() * 20000) / 10) * 10,
      datum: datum.toISOString(),
      bron: "arduino",
    });
  }

  const maandKlim = staat.klimmen.find((klim) => klim.naam === "Chalk Dust") ?? staat.klimmen[0];
  if (maandKlim) zetKlimVanDeMaand(staat, maandKlim.id, maandVan(vandaag));

  const snelsteKlim = staat.klimmen.find((klim) => klim.naam === "Zonnebrand") ?? staat.klimmen[0];
  maakUitdaging(staat, {
    titel: `Snelste top: ${snelsteKlim.naam}`,
    klimId: snelsteKlim.id,
    type: "snelste",
    start: isoDag(dag(-7)),
    eind: isoDag(dag(14)),
    beschrijving: "Snelste beklimming van deze maand wint een chalkbag.",
  });

  const meesteKlim = staat.klimmen.find((klim) => klim.naam === "Slab City") ?? staat.klimmen[1];
  maakUitdaging(staat, {
    titel: `Meeste toppen: ${meesteKlim.naam}`,
    klimId: meesteKlim.id,
    type: "meeste",
    start: isoDag(dag(-10)),
    eind: isoDag(dag(10)),
    beschrijving: "Elke top telt. Wie klimt hem het vaakst?",
  });

  const oudeKlim = staat.klimmen.find((klim) => klim.naam === "Rode Lantaarn") ?? staat.klimmen[2];
  maakUitdaging(staat, {
    titel: `Oktoberchallenge: ${oudeKlim.naam}`,
    klimId: oudeKlim.id,
    type: "snelste",
    start: isoDag(dag(-35)),
    eind: isoDag(dag(-4)),
    beschrijving: "Afgelopen uitdaging. De winnaar staat bovenaan.",
  });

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

  const oktober = maakCompetitie(staat, {
    naam: "Oktobercup",
    start: isoDag(dag(-35)),
    eind: isoDag(dag(-4)),
    klimIds: staat.klimmen.slice(4, 10).map((klim) => klim.id),
    beschrijving: "De afgelopen editie, ter inspiratie.",
  });
  if (oktober.ok) {
    for (const klimmer of staat.klimmers.slice(2, 10)) {
      meldAanVoorCompetitie(staat, oktober.competitie.id, klimmer.id);
    }
  }

  return staat;
}
