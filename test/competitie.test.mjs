import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG, GROEPEN } from "../js/config.js";
import { maakStaat, registreer, maakDemoSpelers } from "../js/store.js";
import { maakRandom } from "../js/loting.js";
import {
  startToernooi,
  wedstrijdenVan,
  isRondeCompleet,
  isToernooiCompleet,
  registreerUitslag,
  winnaarTeam,
  spelersStats,
  klassement,
  bepaalFinale,
  registreerFinaleUitslag,
  kingOfTheCourt,
} from "../js/competitie.js";

function gestartToernooi(zaadje = 21) {
  const staat = maakStaat();
  for (const speler of maakDemoSpelers(CONFIG.maxSpelers)) registreer(staat, speler);
  startToernooi(staat, maakRandom(zaadje));
  return staat;
}

function speelRonde(staat, groep, ronde) {
  const wedstrijden = wedstrijdenVan(staat.toernooi, groep, ronde);
  wedstrijden.forEach((wedstrijd, i) => {
    const uitslag = registreerUitslag(staat, wedstrijd.id, i % 2 === 0 ? 6 : 3, i % 2 === 0 ? 3 : 6);
    assert.equal(uitslag.ok, true, uitslag.fout);
  });
}

function speelHeleToernooi(staat) {
  for (let ronde = 1; ronde <= CONFIG.rondesPerGroep; ronde++) {
    for (const groep of GROEPEN) speelRonde(staat, groep, ronde);
  }
}

test("maakt bij de start 6 wedstrijden per groep", () => {
  const staat = gestartToernooi();
  assert.equal(wedstrijdenVan(staat.toernooi, "A", 1).length, CONFIG.aantalBanen);
  assert.equal(wedstrijdenVan(staat.toernooi, "B", 1).length, CONFIG.aantalBanen);
  assert.equal(staat.toernooi.wedstrijden.length, 12);
});

test("roteert winnaars een baan op en verliezers een baan terug", () => {
  const staat = gestartToernooi();
  speelRonde(staat, "A", 1);
  const eersteRonde = wedstrijdenVan(staat.toernooi, "A", 1);
  const verwachteBaan1 = [
    ...winnaarTeam(eersteRonde.find((w) => w.baan === 1)),
    ...winnaarTeam(eersteRonde.find((w) => w.baan === 2)),
  ];
  const baan1Ronde2 = wedstrijdenVan(staat.toernooi, "A", 2).find((w) => w.baan === 1);
  const spelersBaan1 = [...baan1Ronde2.teamA, ...baan1Ronde2.teamB];
  for (const id of verwachteBaan1) {
    assert.ok(spelersBaan1.includes(id), "winnaar mist op baan 1");
  }
});

test("wisselt van medespeler op de nieuwe baan", () => {
  const staat = gestartToernooi();
  speelRonde(staat, "A", 1);
  const eersteRonde = wedstrijdenVan(staat.toernooi, "A", 1).find((w) => w.baan === 1);
  const baan1Ronde2 = wedstrijdenVan(staat.toernooi, "A", 2).find((w) => w.baan === 1);
  const nieuwePartners = [
    baan1Ronde2.teamA,
    baan1Ronde2.teamB,
  ].map((team) => [...team].sort().join("-"));
  assert.ok(!nieuwePartners.includes([...eersteRonde.teamA].sort().join("-")));
  assert.ok(!nieuwePartners.includes([...eersteRonde.teamB].sort().join("-")));
});

test("genereert na elke complete ronde automatisch de volgende", () => {
  const staat = gestartToernooi();
  speelRonde(staat, "A", 1);
  assert.equal(wedstrijdenVan(staat.toernooi, "A", 2).length, CONFIG.aantalBanen);
  assert.equal(wedstrijdenVan(staat.toernooi, "B", 2).length, 0);
});

test("herberekent latere rondes als een uitslag wordt gewijzigd", () => {
  const staat = gestartToernooi();
  speelRonde(staat, "A", 1);
  const sleutel = (w) => [...w.teamA, ...w.teamB].sort().join("-");
  const voor = wedstrijdenVan(staat.toernooi, "A", 2).map(sleutel).join("|");

  const eerste = wedstrijdenVan(staat.toernooi, "A", 1).find((w) => w.baan === 1);
  registreerUitslag(staat, eerste.id, eerste.scoreB, eerste.scoreA);

  const na = wedstrijdenVan(staat.toernooi, "A", 2).map(sleutel).join("|");
  assert.notEqual(na, voor);
  assert.equal(wedstrijdenVan(staat.toernooi, "A", 3).length, 0);
});

test("speelt het volledige toernooi uit tot 72 wedstrijden", () => {
  const staat = gestartToernooi();
  speelHeleToernooi(staat);
  assert.equal(isToernooiCompleet(staat.toernooi), true);
  assert.equal(staat.toernooi.wedstrijden.length, 72);
  for (const groep of GROEPEN) {
    assert.equal(wedstrijdenVan(staat.toernooi, groep, CONFIG.rondesPerGroep).length, CONFIG.aantalBanen);
  }
});

test("deelt per wedstrijd 3 punten aan winnaars en 1 aan verliezers uit", () => {
  const staat = gestartToernooi();
  speelHeleToernooi(staat);
  const stats = spelersStats(staat);
  const totaal = Object.values(stats).reduce((som, s) => som + s.punten, 0);
  const wedstrijden = staat.toernooi.wedstrijden.length;
  assert.equal(totaal, wedstrijden * (2 * CONFIG.puntenWinst + 2 * CONFIG.puntenVerlies));
});

test("rangschikt spelers op punten en kent posities toe", () => {
  const staat = gestartToernooi();
  speelHeleToernooi(staat);
  const rij = klassement(staat, "A");
  assert.equal(rij.length, CONFIG.groepsgrootte);
  assert.equal(rij[0].positie, 1);
  for (let i = 1; i < rij.length; i++) {
    assert.ok(rij[i - 1].punten >= rij[i].punten);
  }
});

test("bepaalt de finale uit de winnaars van baan 1 van elke groep", () => {
  const staat = gestartToernooi();
  speelHeleToernooi(staat);

  const uitkomst = bepaalFinale(staat);
  assert.equal(uitkomst.ok, true, uitkomst.fout);

  const finale = staat.toernooi.finale;
  const baan1 = (groep) =>
    winnaarTeam(wedstrijdenVan(staat.toernooi, groep, CONFIG.rondesPerGroep).find((w) => w.baan === 1));

  assert.equal(finale.teamA.length, 2);
  assert.equal(finale.teamB.length, 2);
  assert.deepEqual([...finale.teamA].sort(), [...baan1("A")].sort());
  assert.deepEqual([...finale.teamB].sort(), [...baan1("B")].sort());
});

test("bepaalt de finale pas als alle rondes van beide groepen klaar zijn", () => {
  const staat = gestartToernooi();
  speelRonde(staat, "A", 1);
  const uitkomst = bepaalFinale(staat);
  assert.equal(uitkomst.ok, false);
  assert.equal(staat.toernooi.finale, null);
});

test("wijst de winnaar van de finale aan als King of the Court", () => {
  const staat = gestartToernooi();
  speelHeleToernooi(staat);
  bepaalFinale(staat);
  registreerFinaleUitslag(staat, 6, 4);
  const koning = kingOfTheCourt(staat);
  assert.equal(koning.length, 2);
  assert.deepEqual([...koning].sort(), [...staat.toernooi.finale.teamA].sort());
});
