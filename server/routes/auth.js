import { Router } from "express";
import { SERVER_CONFIG } from "../config.js";
import { hashWachtwoord, controleerWachtwoord } from "../lib/wachtwoord.js";
import { maakToken } from "../lib/tokens.js";
import { valideerRegistratie, valideerGebruikersnaam, valideerWachtwoordWijziging } from "../lib/validatie.js";
import { zoekGebruikerOpNaam, maakGebruiker, wijzigWachtwoord } from "../repositories/gebruikers.js";
import { maakSessie, verwijderSessie } from "../repositories/sessies.js";
import { vereisLogin } from "../middleware/auth.js";

export const authRouter = Router();

function zetSessieCookie(res, token, verlooptOp) {
  res.cookie(SERVER_CONFIG.cookieNaam, token, {
    httpOnly: true,
    sameSite: "lax",
    expires: verlooptOp,
  });
}

async function startSessie(res, gebruiker) {
  const token = maakToken();
  const verlooptOp = new Date(Date.now() + SERVER_CONFIG.sessieduurMs);
  await maakSessie({ token, gebruikerId: gebruiker.id, verlooptOp });
  zetSessieCookie(res, token, verlooptOp);
}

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

authRouter.post("/uitloggen", vereisLogin, async (req, res, next) => {
  try {
    await verwijderSessie(req.sessie.token);
    res.clearCookie(SERVER_CONFIG.cookieNaam);
    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});

authRouter.get("/mij", vereisLogin, (req, res) => {
  res.json({ gebruiker: req.sessie.gebruiker });
});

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
    // en een account zonder beheerdersrol. Zo is niet te zien welke van de
    // drie het geval is.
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
