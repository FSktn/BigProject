import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../js/config.js";
import { maakStaat, registreer, actieveSpelers, maakDemoSpelers } from "../js/store.js";
import { maakRandom, maakGroepen, maakTeams, naarMap, verdeelOverBanen } from "../js/loting.js";

function volStaat() {
  const staat = maakStaat();
  for (const speler of maakDemoSpelers(CONFIG.maxSpelers)) registreer(staat, speler);
  return staat;
}

test("verdeelt 48 spelers in twee groepen van 24", () => {
  const staat = volStaat();
  const groepen = maakGroepen(actieveSpelers(staat), maakRandom(7));
  assert.equal(groepen.A.length, CONFIG.groepsgrootte);
  assert.equal(groepen.B.length, CONFIG.groepsgrootte);
});

test("houdt het speelniveau tussen de groepen in balans", () => {
  const staat = volStaat();
  const spelersMap = naarMap(actieveSpelers(staat));
  const groepen = maakGroepen(actieveSpelers(staat), maakRandom(3));
  const som = (ids) => ids.reduce((totaal, id) => totaal + spelersMap[id].niveau, 0);
  const verschil = Math.abs(som(groepen.A) - som(groepen.B));
  assert.ok(verschil <= 2, `niveauverschil te groot: ${verschil}`);
});

test("maakt 12 teams per groep zonder dubbele spelers", () => {
  const staat = volStaat();
  const spelersMap = naarMap(actieveSpelers(staat));
  const groepen = maakGroepen(actieveSpelers(staat), maakRandom(11));
  const teams = maakTeams(groepen.A, spelersMap, maakRandom(11));
  assert.equal(teams.length, 12);
  const ids = teams.flat();
  assert.equal(new Set(ids).size, 24);
});

test("mixt geslachten zoveel mogelijk in teams", () => {
  const staat = volStaat();
  const spelersMap = naarMap(actieveSpelers(staat));
  const groepen = maakGroepen(actieveSpelers(staat), maakRandom(5));
  const teams = maakTeams(groepen.A, spelersMap, maakRandom(5));
  const gemengd = teams.filter((team) => {
    const a = spelersMap[team[0]];
    const b = spelersMap[team[1]];
    return a && b && a.geslacht !== b.geslacht;
  });
  assert.ok(gemengd.length >= 10, `te weinig gemengde teams: ${gemengd.length}`);
});

test("verdeelt elk team over de zes banen met twee teams per baan", () => {
  const staat = volStaat();
  const spelersMap = naarMap(actieveSpelers(staat));
  const groepen = maakGroepen(actieveSpelers(staat), maakRandom(9));
  const teams = maakTeams(groepen.A, spelersMap, maakRandom(9));
  const perBaan = verdeelOverBanen(teams, spelersMap);
  for (let baan = 1; baan <= CONFIG.aantalBanen; baan++) {
    assert.equal(perBaan[baan].length, 2);
  }
});
