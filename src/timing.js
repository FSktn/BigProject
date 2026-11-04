import { CONFIG } from "./config.js";

/**
 * Formatteert milliseconden als m:ss.cc (bijv. 1:04.37).
 */
export function formatteerTijd(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return "—";
  const totaal = Math.max(0, Math.round(Number(ms)));
  const minuten = Math.floor(totaal / 60000);
  const seconden = Math.floor((totaal % 60000) / 1000);
  const centiseconden = Math.floor((totaal % 1000) / 10);
  return `${minuten}:${String(seconden).padStart(2, "0")}.${String(centiseconden).padStart(2, "0")}`;
}

/**
 * Korte weergave zonder minuten als de tijd onder een minuut blijft (bijv. 12.43).
 */
export function formatteerTijdKort(ms) {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return "—";
  const totaal = Math.max(0, Math.round(Number(ms)));
  if (totaal < 60000) {
    const seconden = Math.floor(totaal / 1000);
    const centiseconden = Math.floor((totaal % 1000) / 10);
    return `${seconden}.${String(centiseconden).padStart(2, "0")}`;
  }
  return formatteerTijd(totaal);
}

/**
 * Leest "12.4", "12,4", "1:04.37" of "64" als milliseconden.
 * Geeft null terug bij ongeldige invoer.
 */
export function parseTijd(tekst) {
  const schoon = String(tekst ?? "").trim().replace(",", ".");
  if (!schoon) return null;
  if (!/^\d+(?::\d+)?(?:\.\d+)?$/.test(schoon)) return null;

  const delen = schoon.split(":");
  let seconden;
  if (delen.length === 1) {
    seconden = Number(delen[0]);
  } else if (delen.length === 2) {
    seconden = Number(delen[0]) * 60 + Number(delen[1]);
  } else {
    return null;
  }
  if (!Number.isFinite(seconden) || seconden < 0) return null;
  return Math.round(seconden * 1000);
}

export function tijdIsGeldig(ms) {
  return (
    Number.isFinite(Number(ms)) &&
    Number(ms) >= CONFIG.minTijdMs &&
    Number(ms) <= CONFIG.maxTijdMs
  );
}

export function startTimer(staat, klimmerId, klimId, nu = Date.now()) {
  if (staat.lopendeTimer) return { ok: false, fout: "Er loopt al een timer." };
  if (!klimmerId) return { ok: false, fout: "Kies eerst een klimmer." };
  if (!klimId) return { ok: false, fout: "Kies eerst een route." };

  staat.lopendeTimer = {
    klimmerId: Number(klimmerId),
    klimId: Number(klimId),
    gestartOp: Number(nu),
  };
  return { ok: true, timer: staat.lopendeTimer };
}

export function stopTimer(staat, nu = Date.now()) {
  if (!staat.lopendeTimer) return { ok: false, fout: "Er loopt geen timer." };

  const timer = staat.lopendeTimer;
  const tijdMs = Math.max(0, Number(nu) - timer.gestartOp);
  staat.lopendeTimer = null;

  if (!tijdIsGeldig(tijdMs)) {
    return {
      ok: false,
      tijdMs,
      fout: `Deze tijd (${formatteerTijdKort(tijdMs)}) valt buiten de geldige range van ${formatteerTijd(
        CONFIG.minTijdMs
      )} tot ${formatteerTijd(CONFIG.maxTijdMs)}.`,
    };
  }
  return {
    ok: true,
    tijdMs,
    klimmerId: timer.klimmerId,
    klimId: timer.klimId,
  };
}

export function lopendeTijd(staat, nu = Date.now()) {
  if (!staat.lopendeTimer) return 0;
  return Math.max(0, Number(nu) - staat.lopendeTimer.gestartOp);
}

export function isDubbelklik(laatsteDruk, nu = Date.now(), drempel = CONFIG.knopDebounceMs) {
  if (!laatsteDruk) return false;
  return Number(nu) - Number(laatsteDruk) < drempel;
}
