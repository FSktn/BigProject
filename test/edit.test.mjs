import test from "node:test";
import assert from "node:assert/strict";

import {
  maakStaat,
  registreerKlimmer,
  wijzigKlimmer,
  voegKlimToe,
  wijzigKlim,
  registreerPoging,
  maakUitdaging,
  wijzigUitdaging,
  maakCompetitie,
  wijzigCompetitie,
  vindKlimmer,
  vindKlim,
} from "../src/model.js";
import { ranglijst, recordsPerKlim } from "../src/model.js";

function basis() {
  const staat = maakStaat();
  const sanne = registreerKlimmer(staat, { naam: "Sanne", circuitId: "rood" }).klimmer;
  const daan = registreerKlimmer(staat, { naam: "Daan", circuitId: "blauw" }).klimmer;
  const noord = voegKlimToe(staat, {
    naam: "Noordroute",
    graad: "6A",
    circuitId: "rood",
    locatieId: "noord",
  }).klim;
  const zuid = voegKlimToe(staat, {
    naam: "Zuidroute",
    graad: "5",
    circuitId: "blauw",
    locatieId: "zuid",
  }).klim;
  return { staat, sanne, daan, noord, zuid };
}

test("past een klimmer aan en weigert een dubbele naam", () => {
  const { staat, sanne, daan } = basis();

  const uitkomst = wijzigKlimmer(staat, sanne.id, { naam: "Sanne de Vries", circuitId: "zwart" });
  assert.equal(uitkomst.ok, true);
  assert.equal(vindKlimmer(staat, sanne.id).naam, "Sanne de Vries");
  assert.equal(vindKlimmer(staat, sanne.id).circuitId, "zwart");

  const dubbel = wijzigKlimmer(staat, sanne.id, { naam: daan.naam, circuitId: "rood" });
  assert.equal(dubbel.ok, false);
});

test("past een route aan met een voorgevulde locatie", () => {
  const { staat, noord } = basis();

  const uitkomst = wijzigKlim(staat, noord.id, {
    naam: "Noordroute XL",
    graad: "6B",
    circuitId: "oranje",
    locatieId: "zuid",
    wand: "Blok C",
    setter: "Mila",
    beschrijving: "Aangepast",
  });

  assert.equal(uitkomst.ok, true);
  assert.equal(vindKlim(staat, noord.id).naam, "Noordroute XL");
  assert.equal(vindKlim(staat, noord.id).locatieId, "zuid");
  assert.equal(vindKlim(staat, noord.id).graad, "6B");
});

test("staat dezelfde routenaam op verschillende locaties toe", () => {
  const { staat } = basis();

  const tweede = voegKlimToe(staat, {
    naam: "Noordroute",
    graad: "7A",
    circuitId: "zwart",
    locatieId: "zuid",
  });

  assert.equal(tweede.ok, true);
  assert.equal(staat.klimmen.filter((klim) => klim.naam === "Noordroute").length, 2);
});

test("past een uitdaging aan", () => {
  const { staat, noord } = basis();
  const uitdaging = maakUitdaging(staat, {
    titel: "Snelste",
    klimId: noord.id,
    type: "snelste",
    start: "2026-11-01",
    eind: "2026-11-30",
  }).uitdaging;

  const uitkomst = wijzigUitdaging(staat, uitdaging.id, {
    titel: "Snelste top",
    klimId: noord.id,
    type: "meeste",
    start: "2026-11-02",
    eind: "2026-11-29",
    beschrijving: "Aangepast",
  });

  assert.equal(uitkomst.ok, true);
  assert.equal(uitkomst.uitdaging.titel, "Snelste top");
  assert.equal(uitkomst.uitdaging.type, "meeste");
});

test("past een competitie aan", () => {
  const { staat, noord, zuid } = basis();
  const competitie = maakCompetitie(staat, {
    naam: "Herfstcup",
    start: "2026-11-01",
    eind: "2026-11-30",
    klimIds: [noord.id],
  }).competitie;

  const uitkomst = wijzigCompetitie(staat, competitie.id, {
    naam: "Wintercup",
    start: "2026-12-01",
    eind: "2026-12-31",
    klimIds: [noord.id, zuid.id],
  });

  assert.equal(uitkomst.ok, true);
  assert.equal(uitkomst.competitie.naam, "Wintercup");
  assert.equal(uitkomst.competitie.klimIds.length, 2);
});

test("ranglijst en records filteren op locatie", () => {
  const { staat, sanne, daan, noord, zuid } = basis();
  registreerPoging(staat, { klimmerId: sanne.id, klimId: noord.id, tijdMs: 12000 });
  registreerPoging(staat, { klimmerId: sanne.id, klimId: noord.id, tijdMs: 11000 });
  registreerPoging(staat, { klimmerId: daan.id, klimId: zuid.id, tijdMs: 9000 });

  const noordRanglijst = ranglijst(staat, { locatieId: "noord" });
  assert.equal(noordRanglijst[0].klimmer.naam, "Sanne");
  assert.equal(noordRanglijst[0].toppen, 2);

  const zuidRanglijst = ranglijst(staat, { locatieId: "zuid" });
  assert.equal(zuidRanglijst[0].klimmer.naam, "Daan");
  assert.equal(zuidRanglijst[0].toppen, 1);

  const noordRecords = recordsPerKlim(staat, { locatieId: "noord" });
  assert.equal(noordRecords.length, 1);
  assert.equal(noordRecords[0].klim.naam, "Noordroute");
});
