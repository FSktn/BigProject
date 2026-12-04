// De klimstaat: validatie, toevoegen, wijzigen, verwijderen en voorbeelddata.
import { CONFIG, LOCATIES, STANDAARD_LOCATIE, circuitVan, locatieVan, maandVan, vandaagIso } from "./basis.js";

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

// Deterministische voorbeelddata voor demo's en tests.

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
