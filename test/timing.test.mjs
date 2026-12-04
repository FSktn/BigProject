import test from "node:test";
import assert from "node:assert/strict";

import {
  CONFIG,
  datumKort,
  datumTijdKort,
  formatteerTijd,
  formatteerTijdKort,
  parseTijd,
  tijdIsGeldig,
  startTimer,
  stopTimer,
  lopendeTijd,
  isDubbelklik,
} from "../src/model.js";

test("formatteert een tijd als m:ss.cc", () => {
  assert.equal(formatteerTijd(64370), "1:04.37");
  assert.equal(formatteerTijd(0), "0:00.00");
  assert.equal(formatteerTijd(null), "—");
  assert.equal(formatteerTijd("geen getal"), "—");
});

test("formatteert korte tijden zonder minuten", () => {
  assert.equal(formatteerTijdKort(12430), "12.43");
  assert.equal(formatteerTijdKort(64370), "1:04.37");
  assert.equal(formatteerTijdKort(undefined), "—");
});

test("leest tijden in verschillende notaties", () => {
  assert.equal(parseTijd("12.45"), 12450);
  assert.equal(parseTijd("12,45"), 12450);
  assert.equal(parseTijd("1:04.37"), 64370);
  assert.equal(parseTijd("64"), 64000);
  assert.equal(parseTijd("  8.5  "), 8500);
});

test("geeft null bij ongeldige invoer", () => {
  assert.equal(parseTijd(""), null);
  assert.equal(parseTijd("abc"), null);
  assert.equal(parseTijd("1:2:3"), null);
  assert.equal(parseTijd(null), null);
});

test("keurt tijden buiten de geldige range af", () => {
  assert.equal(tijdIsGeldig(CONFIG.minTijdMs), true);
  assert.equal(tijdIsGeldig(CONFIG.maxTijdMs), true);
  assert.equal(tijdIsGeldig(CONFIG.minTijdMs - 1), false);
  assert.equal(tijdIsGeldig(CONFIG.maxTijdMs + 1), false);
});

test("start en stopt een timer", () => {
  const staat = { lopendeTimer: null };

  assert.equal(startTimer(staat, 1, 2, 1000).ok, true);
  assert.equal(lopendeTijd(staat, 4000), 3000);

  assert.equal(startTimer(staat, 1, 2, 5000).ok, false, "er mag maar één timer lopen");

  const uitkomst = stopTimer(staat, 18500);
  assert.equal(uitkomst.ok, true);
  assert.equal(uitkomst.tijdMs, 17500);
  assert.equal(staat.lopendeTimer, null, "de timer is gestopt");
});

test("weigert een timer die te kort duurde", () => {
  const staat = { lopendeTimer: null };
  startTimer(staat, 1, 2, 0);

  const uitkomst = stopTimer(staat, 200);
  assert.equal(uitkomst.ok, false);
  assert.ok(uitkomst.fout.includes("range"));
});

test("herkent een dubbelklik binnen de drempel", () => {
  assert.equal(isDubbelklik(0, 100, 450), false, "geen eerdere druk");
  assert.equal(isDubbelklik(1000, 1200, 450), true);
  assert.equal(isDubbelklik(1000, 2000, 450), false);
});

test("toont de tijd bij een volledige ISO-datum", () => {
  assert.match(datumTijdKort("2026-12-04T10:30:00.000Z"), /\d{2}:\d{2}$/);
  assert.equal(datumTijdKort("2026-12-04"), "4 dec");
  assert.equal(datumKort("2026-12-04T10:30:00.000Z"), "4 dec");
});
