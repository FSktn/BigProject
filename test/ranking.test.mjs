import test from "node:test";
import assert from "node:assert/strict";

import {
  maakStaat,
  registreerKlimmer,
  voegKlimToe,
  registreerPoging,
} from "../src/store.js";
import {
  besteTijd,
  persoonlijkRecord,
  isPersoonlijkRecord,
  klimStats,
  ranglijst,
  recordsPerKlim,
  circuitTelling,
  statistieken,
} from "../src/ranking.js";

function bouwState() {
  const staat = maakStaat();
  const sanne = registreerKlimmer(staat, { naam: "Sanne", circuitId: "groen" }).klimmer;
  const daan = registreerKlimmer(staat, { naam: "Daan", circuitId: "blauw" }).klimmer;
  const slab = voegKlimToe(staat, { naam: "De Slab", graad: "6A", circuitId: "geel" }).klim;
  const overhang = voegKlimToe(staat, { naam: "Overhang", graad: "7A", circuitId: "zwart" }).klim;
  return { staat, sanne, daan, slab, overhang };
}

test("bepaalt de snelste tijd per route", () => {
  const { staat, sanne, daan, slab } = bouwState();
  registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 30000 });
  registreerPoging(staat, { klimmerId: daan.id, klimId: slab.id, tijdMs: 21000 });

  assert.equal(besteTijd(staat, slab.id), 21000);
  assert.equal(besteTijd(staat, 999), null);
});

test("herkent een persoonlijk record", () => {
  const { staat, sanne, daan, slab } = bouwState();
  const eerste = registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 30000 }).poging;
  assert.equal(isPersoonlijkRecord(staat, eerste), true, "eerste poging is een record");

  const tweede = registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 25000 }).poging;
  assert.equal(isPersoonlijkRecord(staat, tweede), true, "sneller dan het vorige record");
  assert.equal(isPersoonlijkRecord(staat, eerste), false, "niet meer de snelste");

  const vanDaan = registreerPoging(staat, { klimmerId: daan.id, klimId: slab.id, tijdMs: 50000 }).poging;
  assert.equal(isPersoonlijkRecord(staat, vanDaan), true, "eerste poging van Daan");
  assert.equal(persoonlijkRecord(staat, sanne.id, slab.id).tijdMs, 25000);
});

test("geeft statistieken per route", () => {
  const { staat, sanne, daan, slab } = bouwState();
  registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 30000 });
  registreerPoging(staat, { klimmerId: daan.id, klimId: slab.id, tijdMs: 20000 });

  const stats = klimStats(staat, slab.id);
  assert.equal(stats.pogingen, 2);
  assert.equal(stats.klimmers, 2);
  assert.equal(stats.beste.tijdMs, 20000);
  assert.equal(stats.gemiddelde, 25000);
});

test("rangschikt op punten van unieke routes en daarna op tijd", () => {
  const { staat, sanne, daan, slab, overhang } = bouwState();

  registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 30000 });
  registreerPoging(staat, { klimmerId: sanne.id, klimId: overhang.id, tijdMs: 60000 });
  registreerPoging(staat, { klimmerId: daan.id, klimId: slab.id, tijdMs: 20000 });

  const lijst = ranglijst(staat);
  assert.equal(lijst.length, 2);
  assert.equal(lijst[0].klimmer.naam, "Sanne", "twee routes leveren meer punten op");
  assert.equal(lijst[0].punten, 30 + 60);
  assert.equal(lijst[0].positie, 1);
  assert.equal(lijst[1].klimmer.naam, "Daan");
  assert.equal(lijst[1].positie, 2);
});

test("telt punten per circuit als er op een circuit gefilterd wordt", () => {
  const { staat, sanne, daan, slab, overhang } = bouwState();
  registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 30000 });
  registreerPoging(staat, { klimmerId: sanne.id, klimId: overhang.id, tijdMs: 60000 });
  registreerPoging(staat, { klimmerId: daan.id, klimId: slab.id, tijdMs: 20000 });

  const geel = ranglijst(staat, { circuitId: "geel" });
  assert.equal(geel[0].klimmer.naam, "Daan");
  assert.equal(geel[0].punten, 30);
});

test("toont records per route en de verdeling over de circuits", () => {
  const { staat, sanne, slab } = bouwState();
  registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 30000 });

  const records = recordsPerKlim(staat);
  assert.equal(records.length, staat.klimmen.length);
  const record = records.find((rij) => rij.klim.id === slab.id);
  assert.equal(record.stats.beste.tijdMs, 30000);

  const telling = circuitTelling(staat);
  assert.equal(telling.length, 6);
  assert.equal(telling.find((c) => c.id === "geel").aantal, 1);
});

test("vat het hele bord samen in statistieken", () => {
  const { staat, sanne, slab } = bouwState();
  registreerPoging(staat, { klimmerId: sanne.id, klimId: slab.id, tijdMs: 30000 });

  const stats = statistieken(staat, new Date("2026-11-03T12:00:00"));
  assert.equal(stats.klimmers, 2);
  assert.equal(stats.klimmen, 2);
  assert.equal(stats.toppen, 1);
});
