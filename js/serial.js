import { CONFIG } from "./config.js";

let poort = null;
let lezer = null;
let verbonden = false;

export function serieelOndersteund() {
  return typeof navigator !== "undefined" && Boolean(navigator.serial);
}

export function isVerbonden() {
  return verbonden;
}

/**
 * Zet een regel uit de seriële poort om in een commando.
 * De Arduino stuurt "START" of "STOP"; "PRESS"/"KNOP"/"TOGGLE" wisselt.
 */
export function leesCommando(regel) {
  const schoon = String(regel ?? "").trim().toUpperCase();
  if (!schoon) return null;
  if (schoon === "START") return "start";
  if (schoon === "STOP") return "stop";
  if (schoon === "PRESS" || schoon === "KNOP" || schoon === "TOGGLE") return "toggle";
  if (schoon.includes("START")) return "start";
  if (schoon.includes("STOP")) return "stop";
  return null;
}

async function openPoort(gekozenPoort, onRegel) {
  poort = gekozenPoort;
  await poort.open({ baudRate: CONFIG.baudrate });
  verbonden = true;

  try {
    const schrijver = poort.writable.getWriter();
    await schrijver.write(new TextEncoder().encode("RESET\n"));
    schrijver.releaseLock();
  } catch {
    // De Arduino hoeft geen commando's te ontvangen; negeren mag.
  }

  leesLus(onRegel).catch(() => {
    verbonden = false;
  });

  return { poort, stop: stopVerbinding };
}

async function leesLus(onRegel) {
  const decoder = new TextDecoderStream();
  const afsluiten = poort.readable.pipeTo(decoder.writable).catch(() => {});
  lezer = decoder.readable.getReader();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await lezer.read();
      if (done) break;
      buffer += value;
      let index;
      while ((index = buffer.indexOf("\n")) >= 0) {
        const regel = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (regel) onRegel(regel);
      }
    }
  } finally {
    try {
      lezer.releaseLock();
    } catch {
      // al vrijgegeven
    }
    await afsluiten;
  }
}

/**
 * Vraagt de gebruiker om een seriële poort (Arduino) en start met lezen.
 * Moet vanuit een klik/handeling worden aangeroepen.
 */
export async function verbindArduino(onRegel) {
  if (!serieelOndersteund()) {
    throw new Error(
      "Web Serial wordt niet ondersteund. Gebruik Chrome of Edge op een computer met een USB-kabel."
    );
  }
  if (verbonden) return { poort, stop: stopVerbinding };

  const gekozen = await navigator.serial.requestPort();
  return openPoort(gekozen, onRegel);
}

/**
 * Zoekt eerder toegestane poorten zonder prompt. Handig na een herlaadbeurt.
 */
export async function eerderePoorten() {
  if (!serieelOndersteund()) return [];
  try {
    return await navigator.serial.getPorts();
  } catch {
    return [];
  }
}

export async function stopVerbinding() {
  verbonden = false;
  try {
    await lezer?.cancel();
  } catch {
    // al gestopt
  }
  try {
    await poort?.close();
  } catch {
    // poort was al dicht
  }
  poort = null;
  lezer = null;
}
