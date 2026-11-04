import { CIRCUITS, circuitIndex, circuitVan, maandVan, vandaagIso } from "./config.js";
import { vindKlim, vindKlimmer } from "./store.js";

export function datumDeel(datum) {
  return String(datum ?? "").slice(0, 10);
}

export function datumInPeriode(datum, start, eind) {
  const d = datumDeel(datum);
  if (!d) return false;
  if (start && d < datumDeel(start)) return false;
  if (eind && d > datumDeel(eind)) return false;
  return true;
}

export function pogingenVoorKlim(staat, klimId) {
  return staat.pogingen.filter((poging) => poging.klimId === Number(klimId));
}

export function pogingenVanKlimmer(staat, klimmerId) {
  return staat.pogingen.filter((poging) => poging.klimmerId === Number(klimmerId));
}

export function pogingenInPeriode(staat, start, eind) {
  return staat.pogingen.filter((poging) => datumInPeriode(poging.datum, start, eind));
}

export function bestePoging(staat, klimId, opties = {}) {
  const { klimmerId = null, start = null, eind = null, excludeId = null } = opties;
  let beste = null;
  for (const poging of staat.pogingen) {
    if (poging.klimId !== Number(klimId)) continue;
    if (excludeId !== null && poging.id === Number(excludeId)) continue;
    if (klimmerId !== null && poging.klimmerId !== Number(klimmerId)) continue;
    if (!datumInPeriode(poging.datum, start, eind)) continue;
    if (!beste || poging.tijdMs < beste.tijdMs) beste = poging;
  }
  return beste;
}

export function besteTijd(staat, klimId, opties) {
  return bestePoging(staat, klimId, opties)?.tijdMs ?? null;
}

export function persoonlijkRecord(staat, klimmerId, klimId, excludeId = null) {
  return bestePoging(staat, klimId, { klimmerId, start: null, eind: null, excludeId });
}

export function isPersoonlijkRecord(staat, poging) {
  return !staat.pogingen.some(
    (andere) =>
      andere.id !== poging.id &&
      andere.klimmerId === poging.klimmerId &&
      andere.klimId === poging.klimId &&
      andere.tijdMs < poging.tijdMs
  );
}

export function klimStats(staat, klimId) {
  const pogingen = pogingenVoorKlim(staat, klimId);
  if (!pogingen.length) {
    return { pogingen: 0, klimmers: 0, beste: null, gemiddelde: null };
  }
  const beste = pogingen.reduce((a, b) => (b.tijdMs < a.tijdMs ? b : a));
  const gemiddelde = Math.round(pogingen.reduce((som, p) => som + p.tijdMs, 0) / pogingen.length);
  return {
    pogingen: pogingen.length,
    klimmers: new Set(pogingen.map((p) => p.klimmerId)).size,
    beste: { ...beste, klimmer: vindKlimmer(staat, beste.klimmerId) },
    gemiddelde,
  };
}

export function ranglijst(staat, opties = {}) {
  const { circuitId = null } = opties;
  const rijen = new Map();

  for (const klimmer of staat.klimmers) {
    rijen.set(klimmer.id, {
      klimmer,
      toppen: 0,
      uniekeKlimmen: 0,
      besteTijd: null,
      punten: 0,
      _klimmen: new Set(),
    });
  }

  for (const poging of staat.pogingen) {
    const klim = vindKlim(staat, poging.klimId);
    if (!klim) continue;
    if (circuitId && klim.circuitId !== circuitId) continue;
    const rij = rijen.get(poging.klimmerId);
    if (!rij) continue;

    rij.toppen += 1;
    if (!rij._klimmen.has(klim.id)) {
      rij._klimmen.add(klim.id);
      rij.punten += circuitVan(klim.circuitId)?.punten ?? 0;
    }
    if (rij.besteTijd === null || poging.tijdMs < rij.besteTijd) {
      rij.besteTijd = poging.tijdMs;
    }
  }

  return [...rijen.values()]
    .map(({ _klimmen, ...rij }) => ({ ...rij, uniekeKlimmen: _klimmen.size }))
    .sort(
      (a, b) =>
        b.punten - a.punten ||
        b.uniekeKlimmen - a.uniekeKlimmen ||
        (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
        a.klimmer.naam.localeCompare(b.klimmer.naam)
    )
    .map((rij, index) => ({ ...rij, positie: index + 1 }));
}

export function recordsPerKlim(staat) {
  return staat.klimmen
    .map((klim) => ({
      klim,
      stats: klimStats(staat, klim.id),
    }))
    .sort(
      (a, b) =>
        circuitIndex(a.klim.circuitId) - circuitIndex(b.klim.circuitId) ||
        String(a.klim.graad).localeCompare(String(b.klim.graad)) ||
        a.klim.naam.localeCompare(b.klim.naam)
    );
}

export function klimVanDeMaand(staat, maand = maandVan()) {
  const gemarkeerd = staat.klimmen.find((klim) => klim.vanDeMaand === maand);
  if (gemarkeerd) return gemarkeerd;

  let beste = null;
  let besteAantal = 0;
  for (const klim of staat.klimmen) {
    const aantal = staat.pogingen.filter(
      (poging) => poging.klimId === klim.id && datumDeel(poging.datum).startsWith(maand)
    ).length;
    if (aantal > besteAantal) {
      beste = klim;
      besteAantal = aantal;
    }
  }
  return beste;
}

export function klimVanDeMaandStats(staat, maand = maandVan()) {
  const klim = klimVanDeMaand(staat, maand);
  if (!klim) return null;

  const pogingen = staat.pogingen.filter(
    (poging) => poging.klimId === klim.id && datumDeel(poging.datum).startsWith(maand)
  );
  const perKlimmer = new Map();
  for (const poging of pogingen) {
    const huidig = perKlimmer.get(poging.klimmerId);
    if (!huidig || poging.tijdMs < huidig.tijdMs) {
      perKlimmer.set(poging.klimmerId, { ...poging, klimmer: vindKlimmer(staat, poging.klimmerId) });
    }
  }
  const top = [...perKlimmer.values()]
    .filter((poging) => poging.klimmer)
    .sort((a, b) => a.tijdMs - b.tijdMs)
    .slice(0, 3)
    .map((poging, index) => ({ ...poging, positie: index + 1 }));

  return {
    klim,
    pogingen: pogingen.length,
    klimmers: perKlimmer.size,
    beste: top[0] ?? null,
    top,
  };
}

export function uitdagingStatus(uitdaging, vandaag = vandaagIso()) {
  if (datumDeel(vandaag) < datumDeel(uitdaging.start)) return "gepland";
  if (datumDeel(vandaag) > datumDeel(uitdaging.eind)) return "afgelopen";
  return "loopt";
}

export function uitdagingStand(staat, uitdaging) {
  const rijen = new Map();
  for (const poging of staat.pogingen) {
    if (poging.klimId !== uitdaging.klimId) continue;
    if (!datumInPeriode(poging.datum, uitdaging.start, uitdaging.eind)) continue;

    const rij = rijen.get(poging.klimmerId) ?? {
      klimmer: vindKlimmer(staat, poging.klimmerId),
      toppen: 0,
      besteTijd: null,
    };
    rij.toppen += 1;
    if (rij.besteTijd === null || poging.tijdMs < rij.besteTijd) rij.besteTijd = poging.tijdMs;
    rijen.set(poging.klimmerId, rij);
  }

  const lijst = [...rijen.values()].filter((rij) => rij.klimmer);
  lijst.sort((a, b) => {
    if (uitdaging.type === "meeste") {
      return (
        b.toppen - a.toppen ||
        (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
        a.klimmer.naam.localeCompare(b.klimmer.naam)
      );
    }
    return (
      (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
      b.toppen - a.toppen ||
      a.klimmer.naam.localeCompare(b.klimmer.naam)
    );
  });

  const metPositie = lijst.map((rij, index) => ({
    ...rij,
    positie: index + 1,
    waarde: uitdaging.type === "meeste" ? rij.toppen : rij.besteTijd,
  }));

  return { rijen: metPositie, winnaar: metPositie[0] ?? null };
}

export function competitieStatus(competitie, vandaag = vandaagIso()) {
  if (datumDeel(vandaag) < datumDeel(competitie.start)) return "gepland";
  if (datumDeel(vandaag) > datumDeel(competitie.eind)) return "afgelopen";
  return "loopt";
}

export function competitieStand(staat, competitie) {
  const klimIds = new Set(competitie.klimIds.map(Number));
  const rijen = new Map();

  for (const id of competitie.deelnemers) {
    const klimmer = vindKlimmer(staat, id);
    if (!klimmer) continue;
    rijen.set(id, {
      klimmer,
      toppen: 0,
      uniekeKlimmen: 0,
      besteTijd: null,
      punten: 0,
      _klimmen: new Set(),
    });
  }

  for (const poging of staat.pogingen) {
    if (!klimIds.has(poging.klimId)) continue;
    if (!datumInPeriode(poging.datum, competitie.start, competitie.eind)) continue;
    const rij = rijen.get(poging.klimmerId);
    if (!rij) continue;

    rij.toppen += 1;
    if (!rij._klimmen.has(poging.klimId)) {
      rij._klimmen.add(poging.klimId);
      const klim = vindKlim(staat, poging.klimId);
      rij.punten += circuitVan(klim?.circuitId)?.punten ?? 0;
    }
    if (rij.besteTijd === null || poging.tijdMs < rij.besteTijd) {
      rij.besteTijd = poging.tijdMs;
    }
  }

  return [...rijen.values()]
    .map(({ _klimmen, ...rij }) => ({ ...rij, uniekeKlimmen: _klimmen.size }))
    .sort(
      (a, b) =>
        b.punten - a.punten ||
        b.uniekeKlimmen - a.uniekeKlimmen ||
        (a.besteTijd ?? Infinity) - (b.besteTijd ?? Infinity) ||
        a.klimmer.naam.localeCompare(b.klimmer.naam)
    )
    .map((rij, index) => ({ ...rij, positie: index + 1 }));
}

export function statistieken(staat, nu = new Date()) {
  const maand = maandVan(nu);
  const toppenDezeMaand = staat.pogingen.filter((poging) =>
    datumDeel(poging.datum).startsWith(maand)
  );
  const beste = staat.pogingen.reduce(
    (top, poging) => (!top || poging.tijdMs < top.tijdMs ? poging : top),
    null
  );

  return {
    klimmers: staat.klimmers.length,
    klimmen: staat.klimmen.length,
    toppen: staat.pogingen.length,
    toppenDezeMaand: toppenDezeMaand.length,
    beste: beste
      ? {
          ...beste,
          klimmer: vindKlimmer(staat, beste.klimmerId),
          klim: vindKlim(staat, beste.klimId),
        }
      : null,
    actieveUitdagingen: staat.uitdagingen.filter((u) => uitdagingStatus(u, vandaagIso(nu)) === "loopt")
      .length,
    actieveCompetities: staat.competities.filter(
      (c) => competitieStatus(c, vandaagIso(nu)) === "loopt"
    ).length,
  };
}

export function laatsteToppen(staat, aantal = 8) {
  return [...staat.pogingen]
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)) || b.id - a.id)
    .slice(0, aantal)
    .map((poging) => ({
      ...poging,
      klimmer: vindKlimmer(staat, poging.klimmerId),
      klim: vindKlim(staat, poging.klimId),
      record: isPersoonlijkRecord(staat, poging),
    }));
}

export function circuitTelling(staat) {
  return CIRCUITS.map((circuit) => ({
    ...circuit,
    aantal: staat.klimmen.filter((klim) => klim.circuitId === circuit.id).length,
  }));
}
