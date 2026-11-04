import test from "node:test";
import assert from "node:assert/strict";

import { hashWachtwoord, controleerWachtwoord } from "../server/lib/wachtwoord.js";
import {
  valideerGebruikersnaam,
  valideerWachtwoord,
  valideerRegistratie,
  valideerStaat,
} from "../server/lib/validatie.js";
import { maakToken } from "../server/lib/tokens.js";

test("hasht een wachtwoord en kan het daarna verifiëren", async () => {
  const hash = await hashWachtwoord("geheim-wachtwoord");

  assert.ok(hash.startsWith("scrypt$"));
  assert.ok(!hash.includes("geheim-wachtwoord"));
  assert.equal(await controleerWachtwoord("geheim-wachtwoord", hash), true);
  assert.equal(await controleerWachtwoord("verkeerd-wachtwoord", hash), false);
});

test("gebruikt per wachtwoord een eigen salt", async () => {
  const eerste = await hashWachtwoord("zelfde-wachtwoord");
  const tweede = await hashWachtwoord("zelfde-wachtwoord");

  assert.notEqual(eerste, tweede);
  assert.equal(await controleerWachtwoord("zelfde-wachtwoord", eerste), true);
  assert.equal(await controleerWachtwoord("zelfde-wachtwoord", tweede), true);
});

test("weigert een ongeldige of lege hash", async () => {
  assert.equal(await controleerWachtwoord("iets", null), false);
  assert.equal(await controleerWachtwoord("iets", ""), false);
  assert.equal(await controleerWachtwoord("iets", "bcrypt$zout$hash"), false);
  assert.equal(await controleerWachtwoord("iets", "scrypt$zout"), false);
});

test("maakt unieke sessietokens van 64 tekens", () => {
  const eerste = maakToken();
  const tweede = maakToken();

  assert.match(eerste, /^[a-f0-9]{64}$/);
  assert.notEqual(eerste, tweede);
});

test("valideert gebruikersnamen", () => {
  assert.equal(valideerGebruikersnaam("elvis"), null);
  assert.equal(valideerGebruikersnaam("elvis.peddel_01"), null);
  assert.equal(valideerGebruikersnaam(""), "Vul een gebruikersnaam in.");
  assert.ok(valideerGebruikersnaam("ab"));
  assert.ok(valideerGebruikersnaam("a".repeat(51)));
  assert.ok(valideerGebruikersnaam("met spatie"));
  assert.ok(valideerGebruikersnaam("koppel&teken"));
});

test("valideert wachtwoorden", () => {
  assert.equal(valideerWachtwoord("langgenoeg"), null);
  assert.ok(valideerWachtwoord("kort"));
  assert.ok(valideerWachtwoord(""));
  assert.ok(valideerWachtwoord("a".repeat(201)));
});

test("valideert een registratie in één keer", () => {
  assert.equal(valideerRegistratie({ gebruikersnaam: "nieuwe-speler", wachtwoord: "wachtwoord123" }), null);
  assert.ok(valideerRegistratie({ gebruikersnaam: "ab", wachtwoord: "wachtwoord123" }));
  assert.ok(valideerRegistratie({ gebruikersnaam: "goede-naam", wachtwoord: "kort" }));
  assert.ok(valideerRegistratie({ gebruikersnaam: "goede-naam", wachtwoord: "wachtwoord123", rol: "baas" }));
});

test("valideert de vorm van de bouldergegevens", () => {
  assert.equal(valideerStaat({ klimmers: [], klimmen: [], pogingen: [] }), null);
  assert.equal(valideerStaat({ klimmers: [] }), null);
  assert.ok(valideerStaat(null));
  assert.ok(valideerStaat([]));
  assert.ok(valideerStaat({ klimmen: [] }));
  assert.ok(valideerStaat({ klimmers: [], pogingen: "geen lijst" }));
});
