import test from "node:test";
import assert from "node:assert/strict";

import { vatToernooiSamen } from "../server/repositories/toernooi.js";
import { valideerWachtwoordWijziging } from "../server/lib/validatie.js";
import { isBeheerder } from "../server/middleware/auth.js";

test("vat een ontbrekend toernooi samen als leeg", () => {
  assert.deepEqual(vatToernooiSamen(null), {
    spelers: 0,
    wedstrijden: 0,
    gespeeld: 0,
    finaleBepaald: false,
    finaleKlaar: false,
    bijgewerktOp: null,
  });
});

test("telt spelers en gespeelde wedstrijden", () => {
  const samenvatting = vatToernooiSamen({
    spelers: [{ id: 1 }, { id: 2 }, { id: 3 }],
    toernooi: {
      wedstrijden: [
        { id: 1, scoreA: 6, scoreB: 3 },
        { id: 2, scoreA: null, scoreB: null },
        { id: 3 },
      ],
      finale: null,
    },
    bijgewerktOp: "2026-11-03T10:00:00.000Z",
  });

  assert.equal(samenvatting.spelers, 3);
  assert.equal(samenvatting.wedstrijden, 3);
  assert.equal(samenvatting.gespeeld, 1);
  assert.equal(samenvatting.finaleBepaald, false);
  assert.equal(samenvatting.finaleKlaar, false);
  assert.equal(samenvatting.bijgewerktOp, "2026-11-03T10:00:00.000Z");
});

test("herkent een bepaalde maar nog niet gespeelde finale", () => {
  const samenvatting = vatToernooiSamen({
    spelers: [{ id: 1 }],
    toernooi: {
      wedstrijden: [],
      finale: { teamA: [1, 2], teamB: [3, 4], scoreA: null, scoreB: null },
    },
  });

  assert.equal(samenvatting.finaleBepaald, true);
  assert.equal(samenvatting.finaleKlaar, false);
});

test("herkent een gespeelde finale", () => {
  const samenvatting = vatToernooiSamen({
    spelers: [],
    toernooi: {
      wedstrijden: [],
      finale: { teamA: [1, 2], teamB: [3, 4], scoreA: 6, scoreB: 4 },
    },
  });

  assert.equal(samenvatting.finaleBepaald, true);
  assert.equal(samenvatting.finaleKlaar, true);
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
