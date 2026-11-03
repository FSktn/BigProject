import { maakPool } from "../db/mysql.js";

export async function zoekGebruikerOpNaam(gebruikersnaam) {
  const [rijen] = await maakPool().query(
    `SELECT id, gebruikersnaam, wachtwoord_hash, rol
       FROM gebruikers
      WHERE gebruikersnaam = ?
      LIMIT 1`,
    [gebruikersnaam],
  );
  return rijen[0] ?? null;
}

export async function maakGebruiker({ gebruikersnaam, wachtwoordHash, rol }) {
  const [uitkomst] = await maakPool().query(
    `INSERT INTO gebruikers (gebruikersnaam, wachtwoord_hash, rol)
     VALUES (?, ?, ?)`,
    [gebruikersnaam, wachtwoordHash, rol],
  );
  return { id: uitkomst.insertId, gebruikersnaam, rol };
}

export async function telGebruikers() {
  const [rijen] = await maakPool().query("SELECT COUNT(*) AS aantal FROM gebruikers");
  return Number(rijen[0]?.aantal ?? 0);
}
