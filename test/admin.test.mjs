import test from "node:test";
import assert from "node:assert/strict";

import { vatStaatSamen } from "../server/repositories/staat.js";
import { valideerWachtwoordWijziging } from "../server/lib/validatie.js";
import { isBeheerder } from "../server/middleware/auth.js";

test("vat een ontbrekende staat samen als leeg", () => {
  assert.deepEqual(vatStaatSamen(null), {
    klimmers: 0,
    klimmen: 0,
    pogingen: 0,
    uitdagingen: 0,
    competities: 0,
    bijgewerktOp: null,
  });
});

test("telt klimmers, routes en pogingen", () => {
  const samenvatting = vatStaatSamen({
    klimmers: [{ id: 1 }, { id: 2 }, { id: 3 }],
    klimmen: [{ id: 1 }, { id: 2 }],
    pogingen: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }],
    uitdagingen: [{ id: 1 }],
    competities: [],
    bijgewerktOp: "2026-11-03T10:00:00.000Z",
  });

  assert.equal(samenvatting.klimmers, 3);
  assert.equal(samenvatting.klimmen, 2);
  assert.equal(samenvatting.pogingen, 4);
  assert.equal(samenvatting.uitdagingen, 1);
  assert.equal(samenvatting.competities, 0);
  assert.equal(samenvatting.bijgewerktOp, "2026-11-03T10:00:00.000Z");
});

test("negeert velden die geen lijst zijn", () => {
  const samenvatting = vatStaatSamen({ klimmers: "geen lijst", pogingen: [{ id: 1 }] });

  assert.equal(samenvatting.klimmers, 0);
  assert.equal(samenvatting.pogingen, 1);
});

test("telt lege lijsten als nul", () => {
  const samenvatting = vatStaatSamen({ klimmers: [], klimmen: [], pogingen: [] });

  assert.equal(samenvatting.klimmers, 0);
  assert.equal(samenvatting.klimmen, 0);
  assert.equal(samenvatting.pogingen, 0);
});

test("valideert een wachtwoordwijziging", () => {
  assert.equal(
    valideerWachtwoordWijziging({
      huidigWachtwoord: "oudwachtwoord",
      nieuwWachtwoord: "nieuwwachtwoord",
    }),
    null,
  );

  assert.ok(valideerWachtwoordWijziging({ huidigWachtwoord: "", nieuwWachtwoord: "nieuwwachtwoord" }));
  assert.ok(valideerWachtwoordWijziging({ huidigWachtwoord: "oudwachtwoord", nieuwWachtwoord: "kort" }));
  assert.equal(
    valideerWachtwoordWijziging({
      huidigWachtwoord: "hetzelfde",
      nieuwWachtwoord: "hetzelfde",
    }),
    "Het nieuwe wachtwoord moet verschillen van het huidige.",
  );
});

test("herkent alleen de beheerdersrol als beheerder", () => {
  assert.equal(isBeheerder({ gebruiker: { rol: "admin" } }), true);
  assert.equal(isBeheerder({ gebruiker: { rol: "speler" } }), false);
  assert.equal(isBeheerder(null), false);
  assert.equal(isBeheerder({}), false);
});
