// Statistieken, records, ranglijst, standen en de server-API.
import { CIRCUITS, circuitIndex, circuitVan, maandVan, vandaagIso } from "./basis.js";
import { vindKlim, vindKlimmer } from "./staat.js";

// pakt alleen het datumdeel uit een datum
export function datumDeel(datum) {
  return String(datum ?? "").slice(0, 10);
}

/**
 * Oude routes hebben nog geen locatie. Die tellen mee voor elke locatie, zodat
 * bestaande gegevens na de overstap naar locaties niet verdwijnen.
 */
function hoortBijLocatie(klim, locatieId) {
  return !locatieId || !klim?.locatieId || klim.locatieId === locatieId;
}

// kijkt of een datum binnen een periode valt
export function datumInPeriode(datum, start, eind) {
  const d = datumDeel(datum);
  if (!d) return false;
  if (start && d < datumDeel(start)) return false;
  if (eind && d > datumDeel(eind)) return false;
  return true;
}

// geeft alle pogingen op een route
export function pogingenVoorKlim(staat, klimId) {
  return staat.pogingen.filter((poging) => poging.klimId === Number(klimId));
}

// zoekt de snelste poging op een route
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

// geeft de snelste tijd op een route
export function besteTijd(staat, klimId, opties) {
  return bestePoging(staat, klimId, opties)?.tijdMs ?? null;
}

// zoekt het persoonlijk record van een klimmer
export function persoonlijkRecord(staat, klimmerId, klimId, excludeId = null) {
  return bestePoging(staat, klimId, { klimmerId, start: null, eind: null, excludeId });
}

// kijkt of een poging een persoonlijk record is
export function isPersoonlijkRecord(staat, poging) {
  return !staat.pogingen.some(
    (andere) =>
      andere.id !== poging.id &&
      andere.klimmerId === poging.klimmerId &&
      andere.klimId === poging.klimId &&
      andere.tijdMs < poging.tijdMs
  );
}

// verzamelt cijfers over een route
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

// maakt de ranglijst op punten
export function ranglijst(staat, opties = {}) {
  const { circuitId = null, locatieId = null } = opties;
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
    if (!hoortBijLocatie(klim, locatieId)) continue;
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

// geeft de records per route
export function recordsPerKlim(staat, opties = {}) {
  const { locatieId = null } = opties;
  return staat.klimmen
    .filter((klim) => hoortBijLocatie(klim, locatieId))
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

// zoekt de klim van de maand
export function klimVanDeMaand(staat, maand = maandVan(), locatieId = null) {
  const kandidaten = staat.klimmen.filter((klim) => hoortBijLocatie(klim, locatieId));
  const gemarkeerd = kandidaten.find((klim) => klim.vanDeMaand === maand);
  if (gemarkeerd) return gemarkeerd;

  let beste = null;
  let besteAantal = 0;
  for (const klim of kandidaten) {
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

// verzamelt cijfers over de klim van de maand
export function klimVanDeMaandStats(staat, maand = maandVan(), locatieId = null) {
  const klim = klimVanDeMaand(staat, maand, locatieId);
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

// kijkt of een uitdaging loopt, gepland is of afgelopen is
export function uitdagingStatus(uitdaging, vandaag = vandaagIso()) {
  if (datumDeel(vandaag) < datumDeel(uitdaging.start)) return "gepland";
  if (datumDeel(vandaag) > datumDeel(uitdaging.eind)) return "afgelopen";
  return "loopt";
}

// maakt de stand van een uitdaging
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

// kijkt of een competitie loopt, gepland is of afgelopen is
export function competitieStatus(competitie, vandaag = vandaagIso()) {
  if (datumDeel(vandaag) < datumDeel(competitie.start)) return "gepland";
  if (datumDeel(vandaag) > datumDeel(competitie.eind)) return "afgelopen";
  return "loopt";
}

// maakt de stand van een competitie
export function competitieStand(staat, competitie) {
  const klimIds = new Set((competitie.klimIds ?? []).map(Number));
  const rijen = new Map();

  for (const id of competitie.deelnemers ?? []) {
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

// verzamelt de cijfers voor het dashboard
export function statistieken(staat, nu = new Date(), locatieId = null) {
  const maand = maandVan(nu);
  const klimmen = staat.klimmen.filter((klim) => hoortBijLocatie(klim, locatieId));
  const zichtbareIds = new Set(klimmen.map((klim) => klim.id));
  const pogingen = staat.pogingen.filter((poging) => zichtbareIds.has(poging.klimId));
  const toppenDezeMaand = pogingen.filter((poging) =>
    datumDeel(poging.datum).startsWith(maand)
  );
  const beste = pogingen.reduce(
    (top, poging) => (!top || poging.tijdMs < top.tijdMs ? poging : top),
    null
  );

  return {
    klimmers: staat.klimmers.length,
    klimmen: klimmen.length,
    toppen: pogingen.length,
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

// geeft de laatste toppen terug
export function laatsteToppen(staat, aantal = 8, locatieId = null) {
  return [...staat.pogingen]
    .filter((poging) => hoortBijLocatie(vindKlim(staat, poging.klimId), locatieId))
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)) || b.id - a.id)
    .slice(0, aantal)
    .map((poging) => ({
      ...poging,
      klimmer: vindKlimmer(staat, poging.klimmerId),
      klim: vindKlim(staat, poging.klimId),
      record: isPersoonlijkRecord(staat, poging),
    }));
}

// telt de routes per circuit
export function circuitTelling(staat, locatieId = null) {
  return CIRCUITS.map((circuit) => ({
    ...circuit,
    aantal: staat.klimmen.filter(
      (klim) => klim.circuitId === circuit.id && hoortBijLocatie(klim, locatieId)
    ).length,
  }));
}

// Datalaag: alle communicatie met de server.
// Elk verzoek gaat naar /api en stuurt de sessiecookie mee.
const BASIS = "/api";

// doet een verzoek naar de server en leest de json
async function verzoek(pad, { method = "GET", body, ...rest } = {}) {
  const antwoord = await fetch(`${BASIS}${pad}`, {
    method,
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...rest,
  });

  let gegevens = null;
  try {
    gegevens = await antwoord.json();
  } catch {
    gegevens = null;
  }

  if (!antwoord.ok) {
    const fout = new Error(gegevens?.fout ?? "Er ging iets mis op de server.");
    fout.status = antwoord.status;
    throw fout;
  }

  return gegevens;
}

// logt een gebruiker in
export function login(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/login", { method: "POST", body: { gebruikersnaam, wachtwoord } });
}

// maakt een nieuw account aan
export function registreer(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/registreer", { method: "POST", body: { gebruikersnaam, wachtwoord } });
}

// logt de gebruiker uit
export function uitloggen() {
  return verzoek("/auth/uitloggen", { method: "POST" });
}

// haalt de ingelogde gebruiker op
export function huidigeGebruiker() {
  return verzoek("/auth/mij");
}

// haalt de klimstaat op
export function haalStaat() {
  return verzoek("/staat");
}

// bewaart de klimstaat
export function bewaarStaat(staat) {
  return verzoek("/staat", { method: "PUT", body: { staat } });
}

// logt een beheerder in
export function adminLogin(gebruikersnaam, wachtwoord) {
  return verzoek("/auth/admin-login", {
    method: "POST",
    body: { gebruikersnaam, wachtwoord },
  });
}

// wijzigt het wachtwoord
export function wijzigWachtwoord(huidigWachtwoord, nieuwWachtwoord) {
  return verzoek("/auth/wachtwoord", {
    method: "PUT",
    body: { huidigWachtwoord, nieuwWachtwoord },
  });
}

// haalt het overzicht voor de beheerder op
export function haalBeheerOverzicht() {
  return verzoek("/admin/overzicht");
}

// beëindigt de sessies van een gebruiker
export function beeindigSessies(gebruikerId) {
  return verzoek(`/admin/gebruikers/${gebruikerId}/uitloggen`, { method: "POST" });
}

// haalt het rapport uit mysql op
export function haalRapport() {
  return verzoek("/admin/rapport");
}
