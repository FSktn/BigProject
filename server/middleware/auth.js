import { SERVER_CONFIG } from "../config.js";
import { vindSessie } from "../repositories/sessies.js";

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

export function vereisLogin(req, res, next) {
  if (!req.sessie) {
    return res.status(401).json({ fout: "Je moet eerst inloggen." });
  }
  return next();
}

export function isBeheerder(sessie) {
  return sessie?.gebruiker?.rol === "admin";
}

export function vereisAdmin(req, res, next) {
  if (!req.sessie) {
    return res.status(401).json({ fout: "Je moet eerst inloggen." });
  }
  if (!isBeheerder(req.sessie)) {
    return res.status(403).json({ fout: "Alleen beheerders mogen dit doen." });
  }
  return next();
}
