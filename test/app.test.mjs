import test from "node:test";
import assert from "node:assert/strict";

class FakeElement {
  constructor() {
    this.listeners = {};
    this.html = "";
    this.dataset = {};
    this.textContent = "";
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
  const listeners = {};
  const document = {
    getElementById(id) {
      if (!elementen.has(id)) elementen.set(id, new FakeElement());
      return elementen.get(id);
    },
    querySelectorAll() {
      return [];
    },
    addEventListener(type, handler) {
      (listeners[type] ??= []).push(handler);
    },
  };
  const opslag = new Map();
  const localStorage = {
    getItem: (sleutel) => (opslag.has(sleutel) ? opslag.get(sleutel) : null),
    setItem: (sleutel, waarde) => opslag.set(sleutel, waarde),
    removeItem: (sleutel) => opslag.delete(sleutel),
  };
  const fireDocument = (type, event) => {
    for (const handler of listeners[type] ?? []) handler(event);
  };
  return { document, localStorage, elementen, fireDocument };
}

const SCHERMEN = [
  "vandaag",
  "klimmen",
  "timer",
  "ranking",
  "uitdagingen",
  "competities",
  "klimmers",
  "kaart",
];

test("rendert alle boulder-schermen en voegt een klimmer toe", async () => {
  const { document, localStorage, elementen, fireDocument } = bouwDom();
  globalThis.document = document;
  globalThis.localStorage = localStorage;

  await import("../src/app.js");

  const tabs = elementen.get("tabs");
  const app = elementen.get("app");

  const toonTab = (tab) =>
    tabs.fire("click", { target: { closest: () => ({ dataset: { tab } }) } });

  for (const scherm of SCHERMEN) {
    toonTab(scherm);
    assert.ok(app.innerHTML.length > 0, `leeg scherm: ${scherm}`);
    assert.ok(!app.innerHTML.includes("undefined"), `undefined in scherm: ${scherm}`);
  }

  toonTab("klimmers");
  app.fire("submit", {
    preventDefault() {},
    target: {
      // In een echte browser is form.id een input-element (name="id"); de app
      // leest daarom getAttribute("id"). Simuleer dat gedrag hier.
      id: { value: "" },
      getAttribute: (naam) => (naam === "id" ? "klimmer-form" : null),
      classList: { contains: () => false },
      naam: { value: "Nieuwe Klimmer" },
      circuitId: { value: "oranje" },
    },
  });

  assert.ok(app.innerHTML.includes("Nieuwe Klimmer"), "de nieuwe klimmer staat in de lijst");

  // De locatiekeuze staat in de header, buiten #app; de listener hangt op document.
  fireDocument("change", { target: { id: "locatie", value: "zuid" } });
  assert.equal(elementen.get("locatie").value, "zuid", "de headerlocatie werkt");
});
