import { CONFIG, GROEPEN } from "./config.js";

export function maakRandom(zaadje) {
  if (zaadje === undefined) return Math.random;
  let staat = zaadje >>> 0;
  return function random() {
    staat = (staat * 1664525 + 1013904223) >>> 0;
    return staat / 4294967296;
  };
}

export function schud(lijst, random = Math.random) {
  const kopie = [...lijst];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

export function naarMap(spelers) {
  const map = {};
  for (const speler of spelers) map[speler.id] = speler;
  return map;
}

export function maakGroepen(spelers, random = Math.random) {
  const gesorteerd = schud(spelers, random).sort((a, b) => b.niveau - a.niveau);
  const groepen = { A: [], B: [] };
  gesorteerd.forEach((speler, i) => {
    const plek = i % 4;
    const groep = plek === 0 || plek === 3 ? "A" : "B";
    groepen[groep].push(speler.id);
  });
  return groepen;
}

export function teamNiveau(team, spelersMap) {
  return team.reduce((som, id) => som + spelersMap[id].niveau, 0);
}

function kiesPartner(pool, eerste, spelersMap) {
  let besteIndex = 0;
  let besteScore = -Infinity;
  for (let i = 0; i < pool.length; i++) {
    const kandidaat = pool[i];
    const andereGeslacht = kandidaat.geslacht !== eerste.geslacht ? 1 : 0;
    const leeftijdsverschil = Math.abs(kandidaat.leeftijd - eerste.leeftijd) >= 6 ? 1 : 0;
    const niveauVerschil = eerste.niveau - kandidaat.niveau;
    const score = andereGeslacht * 4 + leeftijdsverschil * 2 + niveauVerschil;
    if (score > besteScore) {
      besteScore = score;
      besteIndex = i;
    }
  }
  return besteIndex;
}

export function maakTeams(ids, spelersMap, random = Math.random) {
  const pool = schud(ids, random)
    .map((id) => spelersMap[id])
    .sort((a, b) => b.niveau - a.niveau);
  const teams = [];

  while (pool.length > 1) {
    const eerste = pool.shift();
    const index = kiesPartner(pool, eerste, spelersMap);
    const partner = pool.splice(index, 1)[0];
    teams.push([eerste.id, partner.id]);
  }
  if (pool.length === 1) teams.push([pool[0].id]);

  teams.sort((a, b) => teamNiveau(b, spelersMap) - teamNiveau(a, spelersMap));
  return teams;
}

export function verdeelOverBanen(teams, spelersMap) {
  const volgorde = [];
  for (let baan = 1; baan <= CONFIG.aantalBanen; baan++) volgorde.push(baan);
  for (let baan = CONFIG.aantalBanen; baan >= 1; baan--) volgorde.push(baan);

  const perBaan = {};
  for (let baan = 1; baan <= CONFIG.aantalBanen; baan++) perBaan[baan] = [];

  teams.forEach((team, i) => {
    const baan = volgorde[i % volgorde.length];
    perBaan[baan].push(team);
  });
  return perBaan;
}

export function maakRonde1Wedstrijden(groep, ids, spelersMap, random = Math.random) {
  const teams = maakTeams(ids, spelersMap, random);
  const perBaan = verdeelOverBanen(teams, spelersMap);
  const wedstrijden = [];
  for (let baan = 1; baan <= CONFIG.aantalBanen; baan++) {
    const [teamA, teamB] = perBaan[baan];
    wedstrijden.push({
      groep,
      ronde: 1,
      baan,
      teamA,
      teamB,
      scoreA: null,
      scoreB: null,
    });
  }
  return wedstrijden;
}

export function telNiveauPerGroep(groepen, spelersMap) {
  const resultaat = {};
  for (const groep of GROEPEN) {
    const ids = groepen[groep] ?? [];
    const totaal = ids.reduce((som, id) => som + spelersMap[id].niveau, 0);
    resultaat[groep] = {
      aantal: ids.length,
      totaalNiveau: totaal,
      gemiddeld: ids.length ? totaal / ids.length : 0,
    };
  }
  return resultaat;
}
