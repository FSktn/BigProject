import test from "node:test";
import assert from "node:assert/strict";

import {
  maakStaat,
  registreerKlimmer,
  voegKlimToe,
  registreerPoging,
  maakUitdaging,
  zetKlimVanDeMaand,
  wisAlles,
} from "../src/model.js";

function metRoute() {
  const staat = maakStaat();
  const klimmer = registreerKlimmer(staat, { naam: "Sanne", circuitId: "groen" }).klimmer;
  const klim = voegKlimToe(staat, {
    naam: "Slab links",
    graad: "6A+",
    circuitId: "oranje",
  }).klim;
  return { staat, klimmer, klim };
}

test("maakt een lege staat", () => {
  const staat = maakStaat();

  assert.deepEqual(staat.klimmers, []);
  assert.deepEqual(staat.klimmen, []);
  assert.deepEqual(staat.pogingen, []);
  assert.deepEqual(staat.uitdagingen, []);
  assert.deepEqual(staat.competities, []);
  assert.equal(staat.lopendeTimer, null);
  assert.equal(staat.volgendeId, 1);
});

test("registreert een klimmer met een circuit", () => {
  const staat = maakStaat();
  const uitkomst = registreerKlimmer(staat, { naam: "Sanne", circuitId: "groen" });

  assert.equal(uitkomst.ok, true);
  assert.equal(staat.klimmers.length, 1);
  assert.equal(uitkomst.klimmer.naam, "Sanne");
  assert.equal(uitkomst.klimmer.circuitId, "groen");
  assert.ok(uitkomst.klimmer.id);
});

test("weigert een lege, korte of dubbele naam", () => {
  const staat = maakStaat();

  assert.equal(registreerKlimmer(staat, { naam: "", circuitId: "groen" }).ok, false);
  assert.equal(registreerKlimmer(staat, { naam: "a", circuitId: "groen" }).ok, false);

  registreerKlimmer(staat, { naam: "Sanne", circuitId: "groen" });
  const dubbel = registreerKlimmer(staat, { naam: "sanne", circuitId: "rood" });

  assert.equal(dubbel.ok, false);
  assert.equal(staat.klimmers.length, 1, "de dubbele naam is niet toegevoegd");
});

test("weigert een onbekend circuit", () => {
  const staat = maakStaat();
  assert.equal(registreerKlimmer(staat, { naam: "Sanne", circuitId: "paars" }).ok, false);
});

test("voegt een route toe met graad en kleur", () => {
  const { staat } = metRoute();

  assert.equal(staat.klimmen.length, 1);
  assert.equal(staat.klimmen[0].naam, "Slab links");
  assert.equal(staat.klimmen[0].graad, "6A+");
  assert.equal(staat.klimmen[0].circuitId, "oranje");
});

test("weigert een route zonder graad of met een dubbele naam", () => {
  const { staat } = metRoute();

  assert.equal(voegKlimToe(staat, { naam: "Zonder graad", circuitId: "oranje" }).ok, false);
  assert.equal(voegKlimToe(staat, { naam: "slab links", graad: "5", circuitId: "geel" }).ok, false);
});

test("registreert een poging met een tijd", () => {
  const { staat, klimmer, klim } = metRoute();

  const uitkomst = registreerPoging(staat, {
    klimmerId: klimmer.id,
    klimId: klim.id,
    tijdMs: 12430,
  });

  assert.equal(uitkomst.ok, true);
  assert.equal(staat.pogingen.length, 1);
  assert.equal(uitkomst.poging.tijdMs, 12430);
  assert.equal(uitkomst.poging.bron, "handmatig");
});

test("weigert een poging met een onbekende klimmer of een rare tijd", () => {
  const { staat, klimmer, klim } = metRoute();

  assert.equal(
    registreerPoging(staat, { klimmerId: 999, klimId: klim.id, tijdMs: 12430 }).ok,
    false,
  );
  assert.equal(
    registreerPoging(staat, { klimmerId: klimmer.id, klimId: klim.id, tijdMs: 10 }).ok,
    false,
    "tien milliseconden is te snel",
  );
  assert.equal(staat.pogingen.length, 0);
});

test("maakt een uitdaging voor een route", () => {
  const { staat, klim } = metRoute();

  const uitkomst = maakUitdaging(staat, {
    titel: "Slab van de week",
    klimId: klim.id,
    type: "snelste",
    start: "2026-11-02",
    eind: "2026-11-08",
  });

  assert.equal(uitkomst.ok, true);
  assert.equal(staat.uitdagingen.length, 1);
  assert.equal(staat.uitdagingen[0].type, "snelste");
});

test("weigert een uitdaging met een einddatum voor de start", () => {
  const { staat, klim } = metRoute();

  const uitkomst = maakUitdaging(staat, {
    titel: "Omgekeerd",
    klimId: klim.id,
    type: "snelste",
    start: "2026-11-08",
    eind: "2026-11-02",
  });

  assert.equal(uitkomst.ok, false);
  assert.equal(staat.uitdagingen.length, 0);
});

test("weigert een onbekend uitdagingstype", () => {
  const { staat, klim } = metRoute();

  const uitkomst = maakUitdaging(staat, {
    titel: "Onbekend",
    klimId: klim.id,
    type: "langzaamste",
    start: "2026-11-02",
    eind: "2026-11-08",
  });

  assert.equal(uitkomst.ok, false);
});

test("zet steeds één route als klim van de maand", () => {
  const { staat, klim } = metRoute();
  const tweede = voegKlimToe(staat, { naam: "Overhang", graad: "7A", circuitId: "zwart" }).klim;

  assert.equal(zetKlimVanDeMaand(staat, klim.id, "2026-11"), true);
  assert.equal(zetKlimVanDeMaand(staat, tweede.id, "2026-11"), true);

  const uitgeroepen = staat.klimmen.filter((entry) => entry.vanDeMaand === "2026-11");
  assert.equal(uitgeroepen.length, 1, "er is maar één klim van de maand");
  assert.equal(uitgeroepen[0].id, tweede.id);
});

test("wist alle gegevens maar houdt de staat bruikbaar", () => {
  const { staat } = metRoute();
  wisAlles(staat);

  assert.equal(staat.klimmers.length, 0);
  assert.equal(staat.klimmen.length, 0);
  assert.equal(staat.pogingen.length, 0);
  assert.equal(staat.volgendeId, 1);
});
