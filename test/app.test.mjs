import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../js/config.js";

class FakeElement {
  constructor() {
    this.listeners = {};
    this.html = "";
    this.dataset = {};
  }

  set innerHTML(waarde) {
    this.html = waarde;
  }

  get innerHTML() {
    return this.html;
  }

  addEventListener(type, handler) {
    (this.listeners[type] ??= []).push(handler);
  }

  querySelectorAll() {
    return [];
  }

  fire(type, event) {
    for (const handler of this.listeners[type] ?? []) handler(event);
  }
}

function bouwDom() {
  const elementen = new Map();
  const document = {
    getElementById(id) {
      if (!elementen.has(id)) elementen.set(id, new FakeElement());
      return elementen.get(id);
    },
    querySelectorAll() {
      return [];
    },
  };
  const opslag = new Map();
  const localStorage = {
    getItem: (sleutel) => (opslag.has(sleutel) ? opslag.get(sleutel) : null),
    setItem: (sleutel, waarde) => opslag.set(sleutel, waarde),
    removeItem: (sleutel) => opslag.delete(sleutel),
  };
  return { document, localStorage, elementen };
}

test("rendert alle schermen en verwerkt een inschrijving", async () => {
  const { document, localStorage, elementen } = bouwDom();
  globalThis.document = document;
  globalThis.localStorage = localStorage;

  const store = await import("../js/store.js");
  const competitie = await import("../js/competitie.js");
  const { maakRandom } = await import("../js/loting.js");

  const staat = store.maakStaat();
  for (const speler of store.maakDemoSpelers(CONFIG.maxSpelers)) store.registreer(staat, speler);
  competitie.startToernooi(staat, maakRandom(1));
  for (const wedstrijd of competitie.wedstrijdenVan(staat.toernooi, "A", 1)) {
    competitie.registreerUitslag(staat, wedstrijd.id, 6, 3);
  }
  store.opslaan(staat, localStorage);

  await import("../js/app.js");
  const tabs = elementen.get("tabs");
  const app = elementen.get("app");

  const toonTab = (tab) =>
    tabs.fire("click", { target: { closest: () => ({ dataset: { tab } }) } });

  for (const tab of ["inschrijven", "deelnemers", "loting", "spelen", "speler", "finale"]) {
    toonTab(tab);
    assert.ok(app.innerHTML.length > 0, `leeg scherm: ${tab}`);
    assert.ok(!app.innerHTML.includes("undefined"), `undefined in scherm: ${tab}`);
  }

  const formulier = {
    id: "inschrijf-form",
    naam: { value: "Testspeler" },
    leeftijd: { value: "30" },
    geslacht: { value: "m" },
    niveau: { value: "3" },
    classList: { contains: () => false },
  };

  toonTab("inschrijven");
  app.fire("submit", { preventDefault() {}, target: formulier });

  assert.ok(app.innerHTML.includes("Testspeler"));
  assert.ok(app.innerHTML.includes("is ingeschreven"));
});
