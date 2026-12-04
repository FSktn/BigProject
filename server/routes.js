// alle api-routes
import { Router } from "express";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { SERVER_CONFIG } from "./db.js";
import {
  zoekGebruikerOpNaam,
  maakGebruiker,
  wijzigWachtwoord,
  maakSessie,
  verwijderSessie,
  haalGebruikersOverzicht,
  telActieveSessies,
  verwijderSessiesVanGebruiker,
  haalStaat,
  bewaarStaat,
  wisStaat,
  legeStaat,
  haalAlleStaten,
  haalRapport,
  projecteerStaat,
  vindSessie,
} from "./repositories.js";
import {
  registreerKlimmer,
  wijzigKlimmer,
  verwijderKlimmer,
  voegKlimToe,
  wijzigKlim,
  verwijderKlim,
  registreerPoging,
  verwijderPoging,
  maakUitdaging,
  wijzigUitdaging,
  verwijderUitdaging,
  maakCompetitie,
  wijzigCompetitie,
  verwijderCompetitie,
} from "../src/model.js";

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const authRouter = Router();

// zet de sessiecookie
function zetSessieCookie(res, token, verlooptOp) {
  res.cookie(SERVER_CONFIG.cookieNaam, token, {
    httpOnly: true,
    sameSite: "lax",
    expires: verlooptOp,
  });
}

// maakt een sessie aan en zet de cookie
async function startSessie(res, gebruiker) {
  const token = maakToken();
  const verlooptOp = new Date(Date.now() + SERVER_CONFIG.sessieduurMs);
  await maakSessie({ token, gebruikerId: gebruiker.id, verlooptOp });
  zetSessieCookie(res, token, verlooptOp);
}

// maakt een nieuw account aan
authRouter.post("/registreer", async (req, res, next) => {
  try {
    const { gebruikersnaam, wachtwoord } = req.body ?? {};

    const fout = valideerRegistratie({ gebruikersnaam, wachtwoord });
    if (fout) return res.status(400).json({ fout });

    const naam = String(gebruikersnaam).trim();
    if (await zoekGebruikerOpNaam(naam)) {
      return res.status(409).json({ fout: "Deze gebruikersnaam is al in gebruik." });
    }

    // De rol komt bewust niet uit het formulier: nieuwe accounts zijn altijd speler.
    const gebruiker = await maakGebruiker({
      gebruikersnaam: naam,
      wachtwoordHash: await hashWachtwoord(wachtwoord),
      rol: "speler",
    });

    await startSessie(res, gebruiker);
    return res.status(201).json({ gebruiker });
  } catch (fout) {
    return next(fout);
  }
});

// logt een gebruiker in
authRouter.post("/login", async (req, res, next) => {
  try {
    const { gebruikersnaam, wachtwoord } = req.body ?? {};

    const naamFout = valideerGebruikersnaam(gebruikersnaam);
    if (naamFout) return res.status(400).json({ fout: naamFout });

    const rij = await zoekGebruikerOpNaam(String(gebruikersnaam).trim());
    const wachtwoordKlopt = rij
      ? await controleerWachtwoord(wachtwoord, rij.wachtwoord_hash)
      : false;

    if (!rij || !wachtwoordKlopt) {
      return res.status(401).json({ fout: "Gebruikersnaam of wachtwoord is onjuist." });
    }

    const gebruiker = { id: rij.id, gebruikersnaam: rij.gebruikersnaam, rol: rij.rol };
    await startSessie(res, gebruiker);
    return res.json({ gebruiker });
  } catch (fout) {
    return next(fout);
  }
});

// logt een gebruiker uit
authRouter.post("/uitloggen", vereisLogin, async (req, res, next) => {
  try {
    await verwijderSessie(req.sessie.token);
    res.clearCookie(SERVER_CONFIG.cookieNaam);
    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});

// geeft de ingelogde gebruiker terug
authRouter.get("/mij", vereisLogin, (req, res) => {
  res.json({ gebruiker: req.sessie.gebruiker });
});

// logt een beheerder in
authRouter.post("/admin-login", async (req, res, next) => {
  try {
    const { gebruikersnaam, wachtwoord } = req.body ?? {};

    const naamFout = valideerGebruikersnaam(gebruikersnaam);
    if (naamFout) return res.status(400).json({ fout: naamFout });

    const rij = await zoekGebruikerOpNaam(String(gebruikersnaam).trim());
    const wachtwoordKlopt = rij
      ? await controleerWachtwoord(wachtwoord, rij.wachtwoord_hash)
      : false;

    // Bewust dezelfde melding voor een onbekend account, een fout wachtwoord
    // en een account zonder beheerdersrol.
    if (!rij || !wachtwoordKlopt || rij.rol !== "admin") {
      return res
        .status(401)
        .json({ fout: "Deze inloggegevens geven geen toegang tot het beheer." });
    }

    const gebruiker = { id: rij.id, gebruikersnaam: rij.gebruikersnaam, rol: rij.rol };
    await startSessie(res, gebruiker);
    return res.json({ gebruiker });
  } catch (fout) {
    return next(fout);
  }
});

// wijzigt het wachtwoord
authRouter.put("/wachtwoord", vereisLogin, async (req, res, next) => {
  try {
    const { huidigWachtwoord, nieuwWachtwoord } = req.body ?? {};

    const fout = valideerWachtwoordWijziging({ huidigWachtwoord, nieuwWachtwoord });
    if (fout) return res.status(400).json({ fout });

    const rij = await zoekGebruikerOpNaam(req.sessie.gebruiker.gebruikersnaam);
    if (!rij || !(await controleerWachtwoord(huidigWachtwoord, rij.wachtwoord_hash))) {
      return res.status(401).json({ fout: "Het huidige wachtwoord is onjuist." });
    }

    await wijzigWachtwoord(rij.id, await hashWachtwoord(nieuwWachtwoord));
    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});

/* ------------------------------------------------------------------ */
/* Klimstaat                                                           */
/* ------------------------------------------------------------------ */

export const staatRouter = Router();

staatRouter.use(vereisLogin);

// haalt de klimstaat op
staatRouter.get("/", async (req, res, next) => {
  try {
    const staat = await haalStaat(req.sessie.gebruiker.id);
    return res.json({ staat });
  } catch (fout) {
    return next(fout);
  }
});

// bewaart de klimstaat
staatRouter.put("/", async (req, res, next) => {
  try {
    const staat = req.body?.staat ?? req.body;
    const fout = valideerStaat(staat);
    if (fout) return res.status(400).json({ fout });

    await bewaarStaat(req.sessie.gebruiker.id, staat);

    // De documentstaat blijft leidend. De relationele tabellen worden
    // bijgewerkt voor rapportage; een fout daar mag het opslaan niet blokkeren.
    try {
      await projecteerStaat(req.sessie.gebruiker.id, staat);
    } catch (projectieFout) {
      console.error("[projectie] kon de staat niet naar MySQL schrijven:", projectieFout.message);
    }

    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});

// wist de klimstaat
staatRouter.delete("/", async (req, res, next) => {
  try {
    await wisStaat(req.sessie.gebruiker.id);
    try {
      await projecteerStaat(req.sessie.gebruiker.id, legeStaat());
    } catch (projectieFout) {
      console.error("[projectie] kon de lege staat niet naar MySQL schrijven:", projectieFout.message);
    }
    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});

/* ------------------------------------------------------------------ */
/* Beheer                                                              */
/* ------------------------------------------------------------------ */

export const adminRouter = Router();

// Alles onder /api/admin is alleen bereikbaar met een beheerderssessie.
adminRouter.use(vereisAdmin);

// haalt het overzicht voor de beheerder op
adminRouter.get("/overzicht", async (req, res, next) => {
  try {
    const [gebruikers, actieveSessies, staten] = await Promise.all([
      haalGebruikersOverzicht(),
      telActieveSessies(),
      haalAlleStaten(),
    ]);

    // Alleen staten van bestaande (niet-verwijderde) gebruikers tellen mee.
    const actieveIds = new Set(gebruikers.map((gebruiker) => gebruiker.id));
    const actieveStaten = staten.filter((staat) => actieveIds.has(staat.eigenaarId));
    const staatPerGebruiker = new Map(staten.map((staat) => [staat.eigenaarId, staat]));

    return res.json({
      beheerder: req.sessie.gebruiker,
      cijfers: {
        gebruikers: gebruikers.length,
        beheerders: gebruikers.filter((g) => g.rol === "admin").length,
        actieveSessies,
        klimmers: actieveStaten.reduce((totaal, staat) => totaal + staat.klimmers, 0),
        pogingen: actieveStaten.reduce((totaal, staat) => totaal + staat.pogingen, 0),
      },
      gebruikers: gebruikers.map((gebruiker) => ({
        ...gebruiker,
        gegevens: staatPerGebruiker.get(gebruiker.id) ?? null,
      })),
    });
  } catch (fout) {
    return next(fout);
  }
});

// haalt het mysql-rapport op
adminRouter.get("/rapport", async (req, res, next) => {
  try {
    return res.json(await haalRapport());
  } catch (fout) {
    return next(fout);
  }
});

// beëindigt de sessies van een gebruiker
adminRouter.post("/gebruikers/:id/uitloggen", async (req, res, next) => {
  try {
    const gebruikerId = Number(req.params.id);
    if (!Number.isInteger(gebruikerId) || gebruikerId < 1) {
      return res.status(400).json({ fout: "Onbekende gebruiker." });
    }

    const beeindigd = await verwijderSessiesVanGebruiker(gebruikerId);
    return res.json({ ok: true, beeindigd });
  } catch (fout) {
    return next(fout);
  }
});

/* ------------------------------------------------------------------ */
/* Losse crud op de collecties                                         */
/* ------------------------------------------------------------------ */

export const dataRouter = Router();

const SOORTEN = {
  klimmers: {
    maak: registreerKlimmer,
    wijzig: wijzigKlimmer,
    verwijder: verwijderKlimmer,
  },
  klimmen: {
    maak: voegKlimToe,
    wijzig: wijzigKlim,
    verwijder: verwijderKlim,
  },
  pogingen: {
    maak: registreerPoging,
    wijzig: null,
    verwijder: verwijderPoging,
  },
  uitdagingen: {
    maak: maakUitdaging,
    wijzig: wijzigUitdaging,
    verwijder: verwijderUitdaging,
  },
  competities: {
    maak: maakCompetitie,
    wijzig: wijzigCompetitie,
    verwijder: verwijderCompetitie,
  },
};

dataRouter.use(vereisLogin);

// kiest de collectie uit de url
function kiesSoort(req, res, next) {
  const soort = SOORTEN[req.params.soort];
  if (!soort) return res.status(404).json({ fout: "Onbekende collectie." });
  req.soort = soort;
  return next();
}

// bewaart de staat in mongodb en mysql
async function bewaarAlles(gebruikerId, staat) {
  await bewaarStaat(gebruikerId, staat);
  try {
    await projecteerStaat(gebruikerId, staat);
  } catch (fout) {
    console.error("[data] projectie naar MySQL mislukt:", fout.message);
  }
}

// geeft een hele collectie terug
dataRouter.get("/:soort", kiesSoort, async (req, res, next) => {
  try {
    const staat = await haalStaat(req.sessie.gebruiker.id);
    return res.json({ [req.params.soort]: staat[req.params.soort] ?? [] });
  } catch (fout) {
    return next(fout);
  }
});

// geeft één item uit een collectie terug
dataRouter.get("/:soort/:id", kiesSoort, async (req, res, next) => {
  try {
    const staat = await haalStaat(req.sessie.gebruiker.id);
    const item = (staat[req.params.soort] ?? []).find(
      (rij) => Number(rij.id) === Number(req.params.id)
    );
    if (!item) return res.status(404).json({ fout: "Item niet gevonden." });
    return res.json({ item });
  } catch (fout) {
    return next(fout);
  }
});

// maakt een nieuw item
dataRouter.post("/:soort", kiesSoort, async (req, res, next) => {
  try {
    const gebruikerId = req.sessie.gebruiker.id;
    const staat = await haalStaat(gebruikerId);
    const uitkomst = req.soort.maak(staat, req.body ?? {});
    if (!uitkomst.ok) return res.status(400).json({ fout: uitkomst.fout });

    await bewaarAlles(gebruikerId, staat);
    return res.status(201).json(uitkomst);
  } catch (fout) {
    return next(fout);
  }
});

// wijzigt een item
dataRouter.put("/:soort/:id", kiesSoort, async (req, res, next) => {
  try {
    if (!req.soort.wijzig) {
      return res.status(405).json({ fout: "Deze collectie kan niet worden aangepast." });
    }
    const gebruikerId = req.sessie.gebruiker.id;
    const staat = await haalStaat(gebruikerId);
    const uitkomst = req.soort.wijzig(staat, req.params.id, req.body ?? {});
    if (!uitkomst.ok) return res.status(400).json({ fout: uitkomst.fout });

    await bewaarAlles(gebruikerId, staat);
    return res.json(uitkomst);
  } catch (fout) {
    return next(fout);
  }
});

// verwijdert een item
dataRouter.delete("/:soort/:id", kiesSoort, async (req, res, next) => {
  try {
    const gebruikerId = req.sessie.gebruiker.id;
    const staat = await haalStaat(gebruikerId);
    const verwijderd = req.soort.verwijder(staat, req.params.id);
    if (!verwijderd) return res.status(404).json({ fout: "Item niet gevonden." });

    await bewaarAlles(gebruikerId, staat);
    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});

/* ------------------------------------------------------------------ */
/* Auth-hulpfuncties (voorheen server/lib.js)                          */
/* ------------------------------------------------------------------ */

const scrypt = promisify(scryptCallback);
const SLEUTEL_LENGTE = 64;
const ALGORITME = "scrypt";

// maakt een willekeurig sessietoken
export function maakToken() {
  return randomBytes(32).toString("hex");
}

// maakt een hash van een wachtwoord
export async function hashWachtwoord(wachtwoord) {
  const zout = randomBytes(16).toString("hex");
  const afgeleid = await scrypt(String(wachtwoord), zout, SLEUTEL_LENGTE);
  return `${ALGORITME}$${zout}$${afgeleid.toString("hex")}`;
}

// controleert een wachtwoord tegen de hash
export async function controleerWachtwoord(wachtwoord, opgeslagen) {
  if (typeof opgeslagen !== "string") return false;
  const [algoritme, zout, hash] = opgeslagen.split("$");
  if (algoritme !== ALGORITME || !zout || !hash) return false;

  const afgeleid = await scrypt(String(wachtwoord), zout, SLEUTEL_LENGTE);
  const verwacht = Buffer.from(hash, "hex");
  if (verwacht.length !== afgeleid.length) return false;
  return timingSafeEqual(verwacht, afgeleid);
}

export const MIN_GEBRUIKERSNAAM = 3;
export const MAX_GEBRUIKERSNAAM = 50;
export const MIN_WACHTWOORD = 8;
export const MAX_WACHTWOORD = 200;
export const ROLLEN = ["admin", "speler"];

const GEBRUIKERSNAAM_PATROON = /^[a-zA-Z0-9._-]+$/;

// controleert een gebruikersnaam
export function valideerGebruikersnaam(gebruikersnaam) {
  const naam = String(gebruikersnaam ?? "").trim();
  if (!naam) return "Vul een gebruikersnaam in.";
  if (naam.length < MIN_GEBRUIKERSNAAM || naam.length > MAX_GEBRUIKERSNAAM)
    return `Een gebruikersnaam moet tussen ${MIN_GEBRUIKERSNAAM} en ${MAX_GEBRUIKERSNAAM} tekens zijn.`;
  if (!GEBRUIKERSNAAM_PATROON.test(naam))
    return "Gebruik alleen letters, cijfers, punt, streepje of underscore.";
  return null;
}

// controleert een wachtwoord
export function valideerWachtwoord(wachtwoord) {
  const waarde = String(wachtwoord ?? "");
  if (!waarde) return "Vul een wachtwoord in.";
  if (waarde.length < MIN_WACHTWOORD)
    return `Een wachtwoord moet minimaal ${MIN_WACHTWOORD} tekens zijn.`;
  if (waarde.length > MAX_WACHTWOORD) return "Dit wachtwoord is te lang.";
  return null;
}

// controleert de gegevens van een registratie
export function valideerRegistratie({ gebruikersnaam, wachtwoord, rol }) {
  const naamFout = valideerGebruikersnaam(gebruikersnaam);
  if (naamFout) return naamFout;

  const wachtwoordFout = valideerWachtwoord(wachtwoord);
  if (wachtwoordFout) return wachtwoordFout;

  if (rol !== undefined && !ROLLEN.includes(rol)) return "Onbekende rol.";
  return null;
}

const STAAT_LIJSTEN = ["klimmers", "klimmen", "pogingen", "uitdagingen", "competities"];

// controleert de vorm van de klimstaat
export function valideerStaat(staat) {
  if (!staat || typeof staat !== "object" || Array.isArray(staat))
    return "Ongeldige gegevens.";

  for (const veld of STAAT_LIJSTEN) {
    if (staat[veld] === undefined) continue;
    if (!Array.isArray(staat[veld])) return `Het veld ${veld} moet een lijst zijn.`;

    for (const item of staat[veld]) {
      if (!item || typeof item !== "object" || Array.isArray(item))
        return `Elk item in ${veld} moet een object zijn.`;
      const id = Number(item.id);
      if (!Number.isInteger(id) || id < 1)
        return `Elk item in ${veld} moet een geldig id hebben.`;
    }
  }

  if (staat.locatieId !== undefined && typeof staat.locatieId !== "string")
    return "Het veld locatieId moet een tekst zijn.";

  if (staat.volgendeId !== undefined) {
    const volgendeId = Number(staat.volgendeId);
    if (!Number.isInteger(volgendeId) || volgendeId < 1)
      return "Het veld volgendeId moet een positief geheel getal zijn.";
  }

  if (staat.lopendeTimer !== undefined && staat.lopendeTimer !== null) {
    const timer = staat.lopendeTimer;
    if (typeof timer !== "object" || Array.isArray(timer))
      return "Het veld lopendeTimer is ongeldig.";
    for (const veld of ["klimmerId", "klimId", "gestartOp"]) {
      if (!Number.isFinite(Number(timer[veld])))
        return `Het veld lopendeTimer.${veld} is ongeldig.`;
    }
  }

  if (!Array.isArray(staat.klimmers)) return "De klimmerslijst ontbreekt.";
  return null;
}

// controleert een wachtwoordwijziging
export function valideerWachtwoordWijziging({ huidigWachtwoord, nieuwWachtwoord }) {
  const huidigFout = valideerWachtwoord(huidigWachtwoord);
  if (huidigFout) return huidigFout;

  const nieuwFout = valideerWachtwoord(nieuwWachtwoord);
  if (nieuwFout) return nieuwFout;

  if (huidigWachtwoord === nieuwWachtwoord) {
    return "Het nieuwe wachtwoord moet verschillen van het huidige.";
  }
  return null;
}

// zoekt de sessie bij de cookie en zet de gebruiker op het verzoek
export async function laadSessie(req, res, next) {
  const token = req.cookies?.[SERVER_CONFIG.cookieNaam];
  if (!token) return next();

  try {
    const sessie = await vindSessie(token);
    if (!sessie) return next();
    if (new Date(sessie.verloopt_op).getTime() <= Date.now()) return next();

    req.sessie = {
      token,
      gebruiker: {
        id: sessie.gebruiker_id,
        gebruikersnaam: sessie.gebruikersnaam,
        rol: sessie.rol,
      },
    };
  } catch (fout) {
    return next(fout);
  }

  return next();
}

// blokkeert verzoeken zonder login
export function vereisLogin(req, res, next) {
  if (!req.sessie) {
    return res.status(401).json({ fout: "Je moet eerst inloggen." });
  }
  return next();
}

// kijkt of de sessie van een beheerder is
export function isBeheerder(sessie) {
  return sessie?.gebruiker?.rol === "admin";
}

// blokkeert verzoeken zonder beheerdersrol
export function vereisAdmin(req, res, next) {
  if (!req.sessie) {
    return res.status(401).json({ fout: "Je moet eerst inloggen." });
  }
  if (!isBeheerder(req.sessie)) {
    return res.status(403).json({ fout: "Alleen beheerders mogen dit doen." });
  }
  return next();
}

