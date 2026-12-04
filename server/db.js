// mysql- en mongodb-verbindingen en het schema
import mysql from "mysql2/promise";
import { MongoClient } from "mongodb";
import { CIRCUITS, LOCATIES } from "../src/model.js";

// serverinstellingen
export const SERVER_CONFIG = {
  poort: Number(process.env.PORT ?? 8080),
  sessieduurMs: 1000 * 60 * 60 * 12,
  cookieNaam: "kotc-sessie",
  mysql: {
    host: process.env.MYSQL_HOST ?? "127.0.0.1",
    poort: Number(process.env.MYSQL_PORT ?? 3306),
    gebruiker: process.env.MYSQL_USER ?? "kotc",
    wachtwoord: process.env.MYSQL_PASSWORD ?? "kotcwachtwoord",
    database: process.env.MYSQL_DATABASE ?? "kotc_auth",
  },
  mongo: {
    // Lokaal: docker-compose. Online: MongoDB Atlas, bijvoorbeeld
    // mongodb+srv://gebruiker:wachtwoord@cluster.mongodb.net/?retryWrites=true&w=majority
    url: process.env.MONGODB_URI ?? process.env.MONGO_URL ?? "mongodb://127.0.0.1:27017",
    database: process.env.MONGODB_DATABASE ?? process.env.MONGO_DATABASE ?? "kotc",
  },
  seedAdmin: {
    naam: process.env.SEED_ADMIN_NAAM ?? "admin",
    wachtwoord: process.env.SEED_ADMIN_WACHTWOORD ?? "admin12345",
  },
};

let pool = null;

// maakt of hergebruikt de mysql-verbinding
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

// wacht tot mysql bereikbaar is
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

// voegt een kolom toe als die nog niet bestaat
async function zorgVoorKolom(db, tabel, kolom, definitie) {
  const [rijen] = await db.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tabel, kolom]
  );
  if (!rijen.length) {
    await db.query(`ALTER TABLE \`${tabel}\` ADD COLUMN \`${kolom}\` ${definitie}`);
  }
}

// vult locaties en circuits met vaste data
async function zaaiReferentiedata(db) {
  for (const locatie of LOCATIES) {
    await db.query(
      `INSERT INTO locaties (id, naam, plaats, adres)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE naam = VALUES(naam), plaats = VALUES(plaats), adres = VALUES(adres)`,
      [locatie.id, locatie.naam, locatie.plaats, locatie.adres]
    );
  }

  for (const circuit of CIRCUITS) {
    await db.query(
      `INSERT INTO circuits (id, naam, kleur, tekst_kleur, van_graad, tot_graad, punten)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE naam = VALUES(naam), kleur = VALUES(kleur),
         tekst_kleur = VALUES(tekst_kleur), van_graad = VALUES(van_graad),
         tot_graad = VALUES(tot_graad), punten = VALUES(punten)`,
      [
        circuit.id,
        circuit.naam,
        circuit.kleur,
        circuit.tekst,
        circuit.van,
        circuit.tot,
        circuit.punten,
      ]
    );
  }
}

/**
 * Relationeel ontwerp:
 * - elke tabel heeft een primary key;
 * - relaties hebben een foreign key in de juiste tabel;
 * - competitie_routes en competitie_deelnemers zijn koppeltabellen (veel-op-veel);
 * - alle tabellen hebben deleted_yn, created_at en updated_at;
 * - de kolommen hebben een passend datatype.
 */
export async function initialiseerSchema() {
  // Tabellen worden alleen aangemaakt als ze nog niet bestaan; bestaande data blijft staan.
  const db = maakPool();

  // gebruikers: de accounts. De hash is het versleutelde wachtwoord, nooit het wachtwoord zelf.
  await db.query(`
    CREATE TABLE IF NOT EXISTS gebruikers (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      gebruikersnaam VARCHAR(50) NOT NULL,
      wachtwoord_hash VARCHAR(255) NOT NULL,
      rol ENUM('admin', 'speler') NOT NULL DEFAULT 'speler',
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_gebruikersnaam (gebruikersnaam)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // sessies: één rij per ingelogde browser. Het token staat in de cookie.
  await db.query(`
    CREATE TABLE IF NOT EXISTS sessies (
      token CHAR(64) NOT NULL PRIMARY KEY,
      gebruiker_id INT UNSIGNED NOT NULL,
      verloopt_op DATETIME NOT NULL,
      aangemaakt_op TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_sessies_gebruiker (gebruiker_id),
      KEY idx_sessies_verloopt (verloopt_op),
      CONSTRAINT fk_sessies_gebruiker
        FOREIGN KEY (gebruiker_id) REFERENCES gebruikers (id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // locaties: de boulderhallen. Elke route hoort bij één locatie.
  await db.query(`
    CREATE TABLE IF NOT EXISTS locaties (
      id VARCHAR(20) NOT NULL PRIMARY KEY,
      naam VARCHAR(80) NOT NULL,
      plaats VARCHAR(80) NOT NULL,
      adres VARCHAR(120) NOT NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_locatie_naam (naam)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Bestaande installaties krijgen de drie vaste velden erbij.
  for (const tabel of ["gebruikers", "sessies"]) {
    await zorgVoorKolom(db, tabel, "deleted_yn", "TINYINT(1) NOT NULL DEFAULT 0");
    await zorgVoorKolom(db, tabel, "created_at", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP");
    await zorgVoorKolom(
      db,
      tabel,
      "updated_at",
      "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"
    );
  }

  // circuits: de kleuren met hun graden en punten. Dit is vaste referentiedata.
  await db.query(`
    CREATE TABLE IF NOT EXISTS circuits (
      id VARCHAR(20) NOT NULL PRIMARY KEY,
      naam VARCHAR(40) NOT NULL,
      kleur CHAR(7) NOT NULL,
      tekst_kleur CHAR(7) NOT NULL,
      van_graad VARCHAR(10) NOT NULL,
      tot_graad VARCHAR(10) NOT NULL,
      punten SMALLINT UNSIGNED NOT NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // klimmers: de leden per gebruiker. De combinatie gebruiker_id + id is de sleutel.
  await db.query(`
    CREATE TABLE IF NOT EXISTS klimmers (
      gebruiker_id INT UNSIGNED NOT NULL,
      id INT UNSIGNED NOT NULL,
      naam VARCHAR(80) NOT NULL,
      circuit_id VARCHAR(20) NOT NULL,
      sinds DATE NOT NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (gebruiker_id, id),
      KEY idx_klimmers_circuit (circuit_id),
      CONSTRAINT fk_klimmers_gebruiker
        FOREIGN KEY (gebruiker_id) REFERENCES gebruikers (id) ON DELETE CASCADE,
      CONSTRAINT fk_klimmers_circuit
        FOREIGN KEY (circuit_id) REFERENCES circuits (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // routes: de klimroutes per locatie en circuit.
  await db.query(`
    CREATE TABLE IF NOT EXISTS routes (
      gebruiker_id INT UNSIGNED NOT NULL,
      id INT UNSIGNED NOT NULL,
      locatie_id VARCHAR(20) NOT NULL,
      circuit_id VARCHAR(20) NOT NULL,
      naam VARCHAR(120) NOT NULL,
      graad VARCHAR(10) NOT NULL,
      wand VARCHAR(60) NULL,
      setter VARCHAR(80) NULL,
      beschrijving VARCHAR(255) NULL,
      van_de_maand CHAR(7) NULL,
      datum DATE NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (gebruiker_id, id),
      KEY idx_routes_locatie (locatie_id),
      KEY idx_routes_circuit (circuit_id),
      CONSTRAINT fk_routes_gebruiker
        FOREIGN KEY (gebruiker_id) REFERENCES gebruikers (id) ON DELETE CASCADE,
      CONSTRAINT fk_routes_locatie
        FOREIGN KEY (locatie_id) REFERENCES locaties (id),
      CONSTRAINT fk_routes_circuit
        FOREIGN KEY (circuit_id) REFERENCES circuits (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // pogingen: elke gelogde tijd van een klimmer op een route.
  await db.query(`
    CREATE TABLE IF NOT EXISTS pogingen (
      gebruiker_id INT UNSIGNED NOT NULL,
      id INT UNSIGNED NOT NULL,
      klimmer_id INT UNSIGNED NOT NULL,
      route_id INT UNSIGNED NOT NULL,
      tijd_ms INT UNSIGNED NOT NULL,
      bron ENUM('arduino', 'toetsenbord', 'handmatig') NOT NULL DEFAULT 'handmatig',
      datum DATETIME NOT NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (gebruiker_id, id),
      KEY idx_pogingen_klimmer (gebruiker_id, klimmer_id),
      KEY idx_pogingen_route (gebruiker_id, route_id),
      KEY idx_pogingen_datum (datum),
      CONSTRAINT fk_pogingen_klimmer
        FOREIGN KEY (gebruiker_id, klimmer_id) REFERENCES klimmers (gebruiker_id, id)
        ON DELETE CASCADE,
      CONSTRAINT fk_pogingen_route
        FOREIGN KEY (gebruiker_id, route_id) REFERENCES routes (gebruiker_id, id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // uitdagingen: een challenge op één route met een start- en einddatum.
  await db.query(`
    CREATE TABLE IF NOT EXISTS uitdagingen (
      gebruiker_id INT UNSIGNED NOT NULL,
      id INT UNSIGNED NOT NULL,
      route_id INT UNSIGNED NOT NULL,
      titel VARCHAR(120) NOT NULL,
      type ENUM('snelste', 'meeste') NOT NULL,
      start_datum DATE NOT NULL,
      eind_datum DATE NOT NULL,
      beschrijving VARCHAR(255) NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (gebruiker_id, id),
      KEY idx_uitdagingen_route (gebruiker_id, route_id),
      CONSTRAINT fk_uitdagingen_route
        FOREIGN KEY (gebruiker_id, route_id) REFERENCES routes (gebruiker_id, id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // competities: een wedstrijd met een periode en een set routes.
  await db.query(`
    CREATE TABLE IF NOT EXISTS competities (
      gebruiker_id INT UNSIGNED NOT NULL,
      id INT UNSIGNED NOT NULL,
      naam VARCHAR(120) NOT NULL,
      start_datum DATE NOT NULL,
      eind_datum DATE NOT NULL,
      beschrijving VARCHAR(255) NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (gebruiker_id, id),
      CONSTRAINT fk_competities_gebruiker
        FOREIGN KEY (gebruiker_id) REFERENCES gebruikers (id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Koppeltabel voor de veel-op-veel-relatie competitie <-> route.
  await db.query(`
    CREATE TABLE IF NOT EXISTS competitie_routes (
      gebruiker_id INT UNSIGNED NOT NULL,
      competitie_id INT UNSIGNED NOT NULL,
      route_id INT UNSIGNED NOT NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (gebruiker_id, competitie_id, route_id),
      CONSTRAINT fk_cr_competitie
        FOREIGN KEY (gebruiker_id, competitie_id) REFERENCES competities (gebruiker_id, id)
        ON DELETE CASCADE,
      CONSTRAINT fk_cr_route
        FOREIGN KEY (gebruiker_id, route_id) REFERENCES routes (gebruiker_id, id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Koppeltabel voor de veel-op-veel-relatie competitie <-> klimmer.
  await db.query(`
    CREATE TABLE IF NOT EXISTS competitie_deelnemers (
      gebruiker_id INT UNSIGNED NOT NULL,
      competitie_id INT UNSIGNED NOT NULL,
      klimmer_id INT UNSIGNED NOT NULL,
      deleted_yn TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (gebruiker_id, competitie_id, klimmer_id),
      CONSTRAINT fk_cd_competitie
        FOREIGN KEY (gebruiker_id, competitie_id) REFERENCES competities (gebruiker_id, id)
        ON DELETE CASCADE,
      CONSTRAINT fk_cd_klimmer
        FOREIGN KEY (gebruiker_id, klimmer_id) REFERENCES klimmers (gebruiker_id, id)
        ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await zaaiReferentiedata(db);
}

// sluit de mysql-verbinding
export async function sluitMysql() {
  if (!pool) return;
  await pool.end();
  pool = null;
}

let client = null;
let database = null;

// verbindt met mongodb en probeert het een aantal keer
export async function verbindMongo(pogingen = 30, wachttijdMs = 1000) {
  for (let poging = 1; poging <= pogingen; poging++) {
    try {
      client = new MongoClient(SERVER_CONFIG.mongo.url, { serverSelectionTimeoutMS: 2000 });
      await client.connect();
      database = client.db(SERVER_CONFIG.mongo.database);
      await database.command({ ping: 1 });
      await maakIndexen();
      return database;
    } catch (fout) {
      await client?.close().catch(() => {});
      client = null;
      database = null;
      if (poging === pogingen) throw fout;
      await new Promise((klaar) => setTimeout(klaar, wachttijdMs));
    }
  }
}

// maakt een index op de eigenaar van een staat
async function maakIndexen() {
  await database.collection("staten").createIndex({ eigenaarId: 1 }, { unique: true });
}

// geeft de mongodb-database terug
export function mongoDb() {
  if (!database) throw new Error("MongoDB is nog niet verbonden.");
  return database;
}

// sluit de mongodb-verbinding
export async function sluitMongo() {
  if (!client) return;
  await client.close();
  client = null;
  database = null;
}
