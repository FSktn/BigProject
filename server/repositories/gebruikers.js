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

export async function haalGebruikersOverzicht() {
  const [rijen] = await maakPool().query(
    `SELECT g.id,
            g.gebruikersnaam,
            g.rol,
            g.aangemaakt_op,
            COUNT(s.token) AS actieve_sessies
       FROM gebruikers g
       LEFT JOIN sessies s
              ON s.gebruiker_id = g.id
             AND s.verloopt_op > NOW()
      GROUP BY g.id, g.gebruikersnaam, g.rol, g.aangemaakt_op
      ORDER BY g.rol = 'admin' DESC, g.aangemaakt_op ASC`,
  );

  return rijen.map((rij) => ({
    id: rij.id,
    gebruikersnaam: rij.gebruikersnaam,
    rol: rij.rol,
    aangemaaktOp: rij.aangemaakt_op,
    actieveSessies: Number(rij.actieve_sessies ?? 0),
  }));
}

export async function wijzigWachtwoord(gebruikerId, wachtwoordHash) {
  await maakPool().query("UPDATE gebruikers SET wachtwoord_hash = ? WHERE id = ?", [
    wachtwoordHash,
    gebruikerId,
  ]);
}
