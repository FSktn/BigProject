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
  const document = {
    getElementById(id) {
      if (!elementen.has(id)) elementen.set(id, new FakeElement());
      return elementen.get(id);
    },
    querySelectorAll() {
      return [];
    },
    addEventListener() {},
  };
  const opslag = new Map();
  const localStorage = {
    getItem: (sleutel) => (opslag.has(sleutel) ? opslag.get(sleutel) : null),
    setItem: (sleutel, waarde) => opslag.set(sleutel, waarde),
    removeItem: (sleutel) => opslag.delete(sleutel),
  };
  return { document, localStorage, elementen };
}

const SCHERMEN = [
  "vandaag",
  "klimmen",
  "timer",
  "ranking",
  "uitdagingen",
  "competities",
  "klimmers",
];

test("rendert alle boulder-schermen en voegt een klimmer toe", async () => {
  const { document, localStorage, elementen } = bouwDom();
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
      id: "klimmer-form",
      classList: { contains: () => false },
      naam: { value: "Nieuwe Klimmer" },
      circuitId: { value: "oranje" },
    },
  });

  assert.ok(app.innerHTML.includes("Nieuwe Klimmer"), "de nieuwe klimmer staat in de lijst");
});
