import mysql from "mysql2/promise";
import { SERVER_CONFIG } from "../config.js";

let pool = null;

export function maakPool() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: SERVER_CONFIG.mysql.host,
    port: SERVER_CONFIG.mysql.poort,
    user: SERVER_CONFIG.mysql.gebruiker,
    password: SERVER_CONFIG.mysql.wachtwoord,
    database: SERVER_CONFIG.mysql.database,
    waitForConnections: true,
    connectionLimit: 10,
    charset: "utf8mb4",
  });
  return pool;
}

export async function wachtOpMysql(pogingen = 30, wachttijdMs = 1000) {
  for (let poging = 1; poging <= pogingen; poging++) {
    try {
      const verbinding = await maakPool().getConnection();
      verbinding.release();
      return;
    } catch (fout) {
      if (poging === pogingen) throw fout;
      await new Promise((klaar) => setTimeout(klaar, wachttijdMs));
    }
  }
}

export async function initialiseerSchema() {
  const db = maakPool();

  await db.query(`
    CREATE TABLE IF NOT EXISTS gebruikers (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      gebruikersnaam VARCHAR(50) NOT NULL,
      wachtwoord_hash VARCHAR(255) NOT NULL,
      rol ENUM('admin', 'speler') NOT NULL DEFAULT 'speler',
      aangemaakt_op TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_gebruikersnaam (gebruikersnaam)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS sessies (
      token CHAR(64) NOT NULL PRIMARY KEY,
      gebruiker_id INT UNSIGNED NOT NULL,
      verloopt_op DATETIME NOT NULL,
      aangemaakt_op TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY idx_sessies_gebruiker (gebruiker_id),
      KEY idx_sessies_verloopt (verloopt_op),
      CONSTRAINT fk_sessies_gebruiker
        FOREIGN KEY (gebruiker_id) REFERENCES gebruikers (id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

export async function sluitMysql() {
  if (!pool) return;
  await pool.end();
  pool = null;
}
