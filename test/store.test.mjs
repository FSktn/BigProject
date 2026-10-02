import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../js/config.js";
import {
  maakStaat,
  registreer,
  verwijderSpeler,
  actieveSpelers,
  reserveSpelers,
  isReserve,
  kanLoten,
  maakDemoSpelers,
} from "../js/store.js";

function volStaat() {
  const staat = maakStaat();
  for (const speler of maakDemoSpelers(CONFIG.maxSpelers)) registreer(staat, speler);
  return staat;
}

test("weigert een inschrijving zonder naam", () => {
  const staat = maakStaat();
  const uitkomst = registreer(staat, { naam: "", leeftijd: 30, geslacht: "m", niveau: 3 });
  assert.equal(uitkomst.ok, false);
});

test("weigert een dubbele naam", () => {
  const staat = maakStaat();
  registreer(staat, { naam: "Sanne", leeftijd: 30, geslacht: "v", niveau: 3 });
  const uitkomst = registreer(staat, { naam: "sanne", leeftijd: 28, geslacht: "v", niveau: 4 });
  assert.equal(uitkomst.ok, false);
});

test("weigert een ongeldig niveau", () => {
  const staat = maakStaat();
  const uitkomst = registreer(staat, { naam: "Daan", leeftijd: 30, geslacht: "m", niveau: 9 });
  assert.equal(uitkomst.ok, false);
});

test("laat maximaal 48 deelnemers en 2 reserves toe", () => {
  const staat = volStaat();
  registreer(staat, { naam: "Reserve 1", leeftijd: 30, geslacht: "m", niveau: 3 });
  registreer(staat, { naam: "Reserve 2", leeftijd: 30, geslacht: "v", niveau: 3 });
  assert.equal(staat.spelers.length, 50);
  assert.equal(reserveSpelers(staat).length, 2);
  assert.equal(isReserve(staat, staat.spelers[49].id), true);

  const teVeel = registreer(staat, { naam: "Reserve 3", leeftijd: 30, geslacht: "m", niveau: 3 });
  assert.equal(teVeel.ok, false);
});

test("schuift een reserve automatisch door als een deelnemer afzegt", () => {
  const staat = volStaat();
  registreer(staat, { naam: "Reserve 1", leeftijd: 30, geslacht: "m", niveau: 3 });
  const reserveId = staat.spelers[48].id;
  assert.equal(isReserve(staat, reserveId), true);

  verwijderSpeler(staat, staat.spelers[0].id);
  assert.equal(actieveSpelers(staat).length, CONFIG.maxSpelers);
  assert.equal(isReserve(staat, reserveId), false);
});

test("kan pas loten bij een volledig gevuld deelnemersveld", () => {
  const staat = maakStaat();
  registreer(staat, { naam: "Sanne", leeftijd: 30, geslacht: "v", niveau: 3 });
  assert.equal(kanLoten(staat), false);
  const vol = volStaat();
  assert.equal(kanLoten(vol), true);
});
