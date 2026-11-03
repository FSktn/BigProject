import { randomBytes } from "node:crypto";

export function maakToken() {
  return randomBytes(32).toString("hex");
}
