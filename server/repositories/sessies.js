import { maakPool } from "../db/mysql.js";

export async function maakSessie({ token, gebruikerId, verlooptOp }) {
  await maakPool().query(
    `INSERT INTO sessies (token, gebruiker_id, verloopt_op)
     VALUES (?, ?, ?)`,
    [token, gebruikerId, verlooptOp],
  );
}

export async function vindSessie(token) {
  const [rijen] = await maakPool().query(
    `SELECT s.token,
            s.verloopt_op,
            g.id   AS gebruiker_id,
            g.gebruikersnaam,
            g.rol
       FROM sessies s
       JOIN gebruikers g ON g.id = s.gebruiker_id
      WHERE s.token = ?
      LIMIT 1`,
    [token],
  );
  return rijen[0] ?? null;
}

export async function verwijderSessie(token) {
  await maakPool().query("DELETE FROM sessies WHERE token = ?", [token]);
}

export async function verwijderVerlopenSessies() {
  await maakPool().query("DELETE FROM sessies WHERE verloopt_op < NOW()");
}

export async function telActieveSessies() {
  const [rijen] = await maakPool().query(
    "SELECT COUNT(*) AS aantal FROM sessies WHERE verloopt_op > NOW()",
  );
  return Number(rijen[0]?.aantal ?? 0);
}

export async function verwijderSessiesVanGebruiker(gebruikerId) {
  const [uitkomst] = await maakPool().query("DELETE FROM sessies WHERE gebruiker_id = ?", [
    gebruikerId,
  ]);
  return uitkomst.affectedRows;
}
