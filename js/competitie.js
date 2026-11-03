import { CONFIG, GROEPEN } from "./config.js";
import { actieveSpelers } from "./store.js";
import { maakGroepen, maakRonde1Wedstrijden, naarMap, maakRandom } from "./loting.js";

export function startToernooi(staat, random = maakRandom()) {
  const actief = actieveSpelers(staat);
  const spelersMap = naarMap(actief);
  const groepen = maakGroepen(actief, random);

  const toernooi = {
    groepen,
    wedstrijden: [],
    finale: null,
    volgendeWedstrijdId: 1,
  };

  for (const groep of GROEPEN) {
    const ronde1 = maakRonde1Wedstrijden(groep, groepen[groep], spelersMap, random);
    voegWedstrijdenToe(toernooi, ronde1);
  }

  staat.toernooi = toernooi;
  return toernooi;
}

function voegWedstrijdenToe(toernooi, wedstrijden) {
  for (const wedstrijd of wedstrijden) {
    wedstrijd.id = toernooi.volgendeWedstrijdId++;
    toernooi.wedstrijden.push(wedstrijd);
  }
}

export function wedstrijdenVan(toernooi, groep, ronde) {
  return toernooi.wedstrijden.filter((w) => w.groep === groep && w.ronde === ronde);
}

export function verwijderRondesNa(toernooi, groep, ronde) {
  toernooi.wedstrijden = toernooi.wedstrijden.filter(
    (w) => !(w.groep === groep && w.ronde > ronde)
  );
}

export function isRondeCompleet(toernooi, groep, ronde) {
  const wedstrijden = wedstrijdenVan(toernooi, groep, ronde);
  return wedstrijden.length > 0 && wedstrijden.every((w) => w.scoreA !== null && w.scoreB !== null);
}

export function isToernooiCompleet(toernooi) {
  if (!toernooi) return false;
  for (const groep of GROEPEN) {
    if (!isRondeCompleet(toernooi, groep, CONFIG.rondesPerGroep)) return false;
  }
  return true;
}

export function winnaarTeam(wedstrijd) {
  if (wedstrijd.scoreA === null || wedstrijd.scoreB === null) return null;
  return wedstrijd.scoreA > wedstrijd.scoreB ? wedstrijd.teamA : wedstrijd.teamB;
}

export function verliezerTeam(wedstrijd) {
  if (wedstrijd.scoreA === null || wedstrijd.scoreB === null) return null;
  return wedstrijd.scoreA > wedstrijd.scoreB ? wedstrijd.teamB : wedstrijd.teamA;
}

export function mengPartners(viertal) {
  return [
    [viertal[0], viertal[2]],
    [viertal[1], viertal[3]],
  ];
}

export function roteer(wedstrijden, aantalBanen = CONFIG.aantalBanen) {
  const winnaars = {};
  const verliezers = {};
  for (const wedstrijd of wedstrijden) {
    winnaars[wedstrijd.baan] = winnaarTeam(wedstrijd);
    verliezers[wedstrijd.baan] = verliezerTeam(wedstrijd);
  }

  const perBaan = {};
  for (let baan = 1; baan <= aantalBanen; baan++) {
    let viertal;
    if (baan === 1) {
      viertal = [...winnaars[1], ...winnaars[2]];
    } else if (baan === aantalBanen) {
      viertal = [...verliezers[aantalBanen - 1], ...verliezers[aantalBanen]];
    } else {
      viertal = [...verliezers[baan - 1], ...winnaars[baan + 1]];
    }
    perBaan[baan] = mengPartners(viertal);
  }
  return perBaan;
}

export function genereerVolgendeRonde(toernooi, groep) {
  const rondes = toernooi.wedstrijden
    .filter((w) => w.groep === groep)
    .map((w) => w.ronde);
  const laatsteRonde = Math.max(...rondes);
  if (laatsteRonde >= CONFIG.rondesPerGroep) return null;
  if (!isRondeCompleet(toernooi, groep, laatsteRonde)) return null;
  if (toernooi.wedstrijden.some((w) => w.groep === groep && w.ronde === laatsteRonde + 1)) {
    return null;
  }

  const vorige = wedstrijdenVan(toernooi, groep, laatsteRonde);
  const perBaan = roteer(vorige);
  const nieuwe = [];
  for (let baan = 1; baan <= CONFIG.aantalBanen; baan++) {
    const [teamA, teamB] = perBaan[baan];
    nieuwe.push({
      groep,
      ronde: laatsteRonde + 1,
      baan,
      teamA,
      teamB,
      scoreA: null,
      scoreB: null,
    });
  }
  voegWedstrijdenToe(toernooi, nieuwe);
  return nieuwe;
}

export function registreerUitslag(staat, wedstrijdId, scoreA, scoreB) {
  const toernooi = staat.toernooi;
  if (!toernooi) return { ok: false, fout: "Er is nog geen toernooi gestart." };
  const wedstrijd = toernooi.wedstrijden.find((w) => w.id === wedstrijdId);
  if (!wedstrijd) return { ok: false, fout: "Wedstrijd niet gevonden." };

  const a = Number(scoreA);
  const b = Number(scoreB);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0)
    return { ok: false, fout: "Vul geldige scores in." };
  if (a === b) return { ok: false, fout: "Een wedstrijd kan niet gelijk eindigen." };
  if (wedstrijd.scoreA === a && wedstrijd.scoreB === b) return { ok: true, wedstrijd };

  wedstrijd.scoreA = a;
  wedstrijd.scoreB = b;

  verwijderRondesNa(toernooi, wedstrijd.groep, wedstrijd.ronde);
  toernooi.finale = null;

  if (isRondeCompleet(toernooi, wedstrijd.groep, wedstrijd.ronde)) {
    genereerVolgendeRonde(toernooi, wedstrijd.groep);
  }
  return { ok: true, wedstrijd };
}

export function spelersStats(staat) {
  const stats = {};
  for (const speler of staat.spelers) {
    stats[speler.id] = {
      id: speler.id,
      punten: 0,
      gewonnen: 0,
      verloren: 0,
      gespeeld: 0,
      baan1: 0,
      perBaan: {},
    };
  }

  const toernooi = staat.toernooi;
  if (!toernooi) return stats;

  for (const wedstrijd of toernooi.wedstrijden) {
    if (wedstrijd.scoreA === null || wedstrijd.scoreB === null) continue;
    const winnaars = winnaarTeam(wedstrijd);
    const verliezers = verliezerTeam(wedstrijd);
    telTeam(stats, winnaars, wedstrijd.baan, CONFIG.puntenWinst, true);
    telTeam(stats, verliezers, wedstrijd.baan, CONFIG.puntenVerlies, false);
  }
  return stats;
}

function telTeam(stats, team, baan, punten, gewonnen) {
  for (const id of team) {
    const s = stats[id];
    if (!s) continue;
    s.punten += punten;
    s.gespeeld += 1;
    if (gewonnen) s.gewonnen += 1;
    else s.verloren += 1;
    s.perBaan[baan] = (s.perBaan[baan] ?? 0) + 1;
    if (baan === 1) s.baan1 += 1;
  }
}

export function klassement(staat, groep = null) {
  const stats = spelersStats(staat);
  const toernooi = staat.toernooi;
  let spelers = actieveSpelers(staat);
  if (groep && toernooi) {
    const ids = new Set(toernooi.groepen[groep] ?? []);
    spelers = spelers.filter((s) => ids.has(s.id));
  }

  return spelers
    .map((speler) => ({ speler, ...stats[speler.id] }))
    .sort((a, b) => {
      if (b.punten !== a.punten) return b.punten - a.punten;
      if (b.gewonnen !== a.gewonnen) return b.gewonnen - a.gewonnen;
      if (b.baan1 !== a.baan1) return b.baan1 - a.baan1;
      return a.speler.naam.localeCompare(b.speler.naam);
    })
    .map((rij, index) => ({ ...rij, positie: index + 1 }));
}

export function kanFinaleBepalen(staat) {
  return isToernooiCompleet(staat.toernooi) && !staat.toernooi.finale;
}

/**
 * De winnaar van baan 1 in de laatste ronde van een groep. Dat team heeft
 * zich volgens de spelregels van het toernooi naar de hoogste baan gespeeld.
 */
export function winnaarBaan1(toernooi, groep) {
  const laatsteRonde = wedstrijdenVan(toernooi, groep, CONFIG.rondesPerGroep);
  const wedstrijd = laatsteRonde.find((w) => w.baan === 1);
  if (!wedstrijd) return null;
  return winnaarTeam(wedstrijd);
}

export function finalisten(staat) {
  const toernooi = staat.toernooi;
  if (!toernooi) return null;
  const teamA = winnaarBaan1(toernooi, "A");
  const teamB = winnaarBaan1(toernooi, "B");
  if (!teamA || !teamB) return null;
  return { teamA, teamB };
}

export function bepaalFinale(staat) {
  if (!kanFinaleBepalen(staat)) return { ok: false, fout: "Het toernooi is nog niet klaar." };

  const paar = finalisten(staat);
  if (!paar) return { ok: false, fout: "De winnaars van baan 1 zijn nog niet bekend." };

  staat.toernooi.finale = {
    teamA: [...paar.teamA],
    teamB: [...paar.teamB],
    scoreA: null,
    scoreB: null,
  };
  return { ok: true, finale: staat.toernooi.finale };
}

export function registreerFinaleUitslag(staat, scoreA, scoreB) {
  const finale = staat.toernooi?.finale;
  if (!finale) return { ok: false, fout: "De finale is nog niet bepaald." };
  const a = Number(scoreA);
  const b = Number(scoreB);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0)
    return { ok: false, fout: "Vul geldige scores in." };
  if (a === b) return { ok: false, fout: "De finale kan niet gelijk eindigen." };
  finale.scoreA = a;
  finale.scoreB = b;
  return { ok: true, finale };
}

export function kingOfTheCourt(staat) {
  const finale = staat.toernooi?.finale;
  if (!finale || finale.scoreA === null || finale.scoreB === null) return null;
  return finale.scoreA > finale.scoreB ? finale.teamA : finale.teamB;
}

export function minutenNaarTijd(starttijd, minuten) {
  const [uur, minuut] = starttijd.split(":").map(Number);
  const totaal = uur * 60 + minuut + minuten;
  const u = Math.floor(totaal / 60) % 24;
  const m = totaal % 60;
  return `${String(u).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function slotIndex(groep, ronde) {
  return (ronde - 1) * 2 + (groep === "A" ? 0 : 1);
}

export function slotTijd(groep, ronde, starttijd = CONFIG.starttijd) {
  return minutenNaarTijd(starttijd, slotIndex(groep, ronde) * CONFIG.wedstrijdMinuten);
}

export function finaletijd(starttijd = CONFIG.starttijd) {
  return minutenNaarTijd(starttijd, CONFIG.rondesPerGroep * 2 * CONFIG.wedstrijdMinuten);
}

export function schemaVoorSpeler(staat, spelerId) {
  const toernooi = staat.toernooi;
  if (!toernooi) return [];
  const rijen = [];

  for (const wedstrijd of toernooi.wedstrijden) {
    const inA = wedstrijd.teamA.includes(spelerId);
    const inB = wedstrijd.teamB.includes(spelerId);
    if (!inA && !inB) continue;
    const eigen = inA ? wedstrijd.teamA : wedstrijd.teamB;
    const tegen = inA ? wedstrijd.teamB : wedstrijd.teamA;
    const eigenScore = inA ? wedstrijd.scoreA : wedstrijd.scoreB;
    const tegenScore = inA ? wedstrijd.scoreB : wedstrijd.scoreA;
    rijen.push({
      soort: "ronde",
      groep: wedstrijd.groep,
      ronde: wedstrijd.ronde,
      baan: wedstrijd.baan,
      tijd: slotTijd(wedstrijd.groep, wedstrijd.ronde),
      teamgenoot: eigen.find((id) => id !== spelerId),
      tegenstanders: tegen,
      eigenScore,
      tegenScore,
      gespeeld: wedstrijd.scoreA !== null && wedstrijd.scoreB !== null,
    });
  }

  const finale = toernooi.finale;
  if (finale && (finale.teamA.includes(spelerId) || finale.teamB.includes(spelerId))) {
    const inA = finale.teamA.includes(spelerId);
    const eigen = inA ? finale.teamA : finale.teamB;
    const tegen = inA ? finale.teamB : finale.teamA;
    rijen.push({
      soort: "finale",
      groep: "-",
      ronde: CONFIG.rondesPerGroep + 1,
      baan: 1,
      tijd: finaletijd(),
      teamgenoot: eigen.find((id) => id !== spelerId),
      tegenstanders: tegen,
      eigenScore: inA ? finale.scoreA : finale.scoreB,
      tegenScore: inA ? finale.scoreB : finale.scoreA,
      gespeeld: finale.scoreA !== null && finale.scoreB !== null,
    });
  }

  return rijen.sort((a, b) => a.tijd.localeCompare(b.tijd) || a.baan - b.baan);
}
