import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const SLEUTEL_LENGTE = 64;
const ALGORITME = "scrypt";

export async function hashWachtwoord(wachtwoord) {
  const zout = randomBytes(16).toString("hex");
  const afgeleid = await scrypt(String(wachtwoord), zout, SLEUTEL_LENGTE);
  return `${ALGORITME}$${zout}$${afgeleid.toString("hex")}`;
}

export async function controleerWachtwoord(wachtwoord, opgeslagen) {
  if (typeof opgeslagen !== "string") return false;
  const [algoritme, zout, hash] = opgeslagen.split("$");
  if (algoritme !== ALGORITME || !zout || !hash) return false;

  const afgeleid = await scrypt(String(wachtwoord), zout, SLEUTEL_LENGTE);
  const verwacht = Buffer.from(hash, "hex");
  if (verwacht.length !== afgeleid.length) return false;
  return timingSafeEqual(verwacht, afgeleid);
}
