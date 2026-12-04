// queries en opslag voor mysql en mongodb
import { maakPool, mongoDb } from "./db.js";
import { LOCATIES, STANDAARD_LOCATIE, normaliseerStaat } from "../src/model.js";

/* ------------------------------------------------------------------ */
/* Gebruikers                                                          */
/* ------------------------------------------------------------------ */

// zoekt een gebruiker op gebruikersnaam
export async function zoekGebruikerOpNaam(gebruikersnaam) {
  const [rijen] = await maakPool().query(
    `SELECT id, gebruikersnaam, wachtwoord_hash, rol
       FROM gebruikers
      WHERE gebruikersnaam = ?
        AND deleted_yn = 0
      LIMIT 1`,
    [gebruikersnaam],
  );
  return rijen[0] ?? null;
}

// maakt een nieuwe gebruiker aan
export async function maakGebruiker({ gebruikersnaam, wachtwoordHash, rol }) {
  const [uitkomst] = await maakPool().query(
    `INSERT INTO gebruikers (gebruikersnaam, wachtwoord_hash, rol)
     VALUES (?, ?, ?)`,
    [gebruikersnaam, wachtwoordHash, rol],
  );
  return { id: uitkomst.insertId, gebruikersnaam, rol };
}

// haalt alle gebruikers met hun sessies op
export async function haalGebruikersOverzicht() {
  const [rijen] = await maakPool().query(
    `SELECT g.id,
            g.gebruikersnaam,
            g.rol,
            g.created_at AS aangemaakt_op,
            COUNT(s.token) AS actieve_sessies
       FROM gebruikers g
       LEFT JOIN sessies s
              ON s.gebruiker_id = g.id
             AND s.verloopt_op > NOW()
             AND s.deleted_yn = 0
      WHERE g.deleted_yn = 0
      GROUP BY g.id, g.gebruikersnaam, g.rol, g.created_at
      ORDER BY g.rol = 'admin' DESC, g.created_at ASC`,
  );

  return rijen.map((rij) => ({
    id: rij.id,
    gebruikersnaam: rij.gebruikersnaam,
    rol: rij.rol,
    aangemaaktOp: rij.aangemaakt_op,
    actieveSessies: Number(rij.actieve_sessies ?? 0),
  }));
}

// wijzigt het wachtwoord van een gebruiker
export async function wijzigWachtwoord(gebruikerId, wachtwoordHash) {
  await maakPool().query("UPDATE gebruikers SET wachtwoord_hash = ? WHERE id = ?", [
    wachtwoordHash,
    gebruikerId,
  ]);
}

/* ------------------------------------------------------------------ */
/* Sessies                                                             */
/* ------------------------------------------------------------------ */

// bewaart een nieuwe sessie
export async function maakSessie({ token, gebruikerId, verlooptOp }) {
  await maakPool().query(
    `INSERT INTO sessies (token, gebruiker_id, verloopt_op)
     VALUES (?, ?, ?)`,
    [token, gebruikerId, verlooptOp],
  );
}

// zoekt een sessie op token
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
        AND s.deleted_yn = 0
        AND g.deleted_yn = 0
      LIMIT 1`,
    [token],
  );
  return rijen[0] ?? null;
}

// verwijdert een sessie
export async function verwijderSessie(token) {
  await maakPool().query("DELETE FROM sessies WHERE token = ?", [token]);
}

// telt de actieve sessies
export async function telActieveSessies() {
  const [rijen] = await maakPool().query(
    "SELECT COUNT(*) AS aantal FROM sessies WHERE verloopt_op > NOW() AND deleted_yn = 0",
  );
  return Number(rijen[0]?.aantal ?? 0);
}

// verwijdert alle sessies van een gebruiker
export async function verwijderSessiesVanGebruiker(gebruikerId) {
  const [uitkomst] = await maakPool().query("DELETE FROM sessies WHERE gebruiker_id = ?", [
    gebruikerId,
  ]);
  return uitkomst.affectedRows;
}

/* ------------------------------------------------------------------ */
/* Klimstaat in mongodb                                                */
/* ------------------------------------------------------------------ */

const COLLECTIE = "staten";
const LIJSTEN = ["klimmers", "klimmen", "pogingen", "uitdagingen", "competities"];

// geeft de mongodb-collectie met staten
function collectie() {
  return mongoDb().collection(COLLECTIE);
}

// maakt een lege klimstaat
export function legeStaat() {
  return {
    locatieId: STANDAARD_LOCATIE,
    klimmers: [],
    klimmen: [],
    pogingen: [],
    uitdagingen: [],
    competities: [],
    lopendeTimer: null,
    volgendeId: 1,
  };
}

// haalt de staat van een gebruiker op
export async function haalStaat(gebruikerId) {
  const document = await collectie().findOne({ eigenaarId: gebruikerId });
  if (!document) return legeStaat();
  return normaliseerStaat(document);
}

// bewaart de staat van een gebruiker
export async function bewaarStaat(gebruikerId, staat) {
  const { _id, eigenaarId, bijgewerktOp, ...velden } = staat ?? {};

  const update = {
    eigenaarId: gebruikerId,
    bijgewerktOp: new Date(),
    locatieId: velden.locatieId ?? STANDAARD_LOCATIE,
    lopendeTimer: velden.lopendeTimer ?? null,
    volgendeId: velden.volgendeId ?? 1,
  };

  for (const veld of LIJSTEN) {
    update[veld] = Array.isArray(velden[veld]) ? velden[veld] : [];
  }

  await collectie().updateOne({ eigenaarId: gebruikerId }, { $set: update }, { upsert: true });
}

// maakt de staat van een gebruiker leeg
export async function wisStaat(gebruikerId) {
  await collectie().updateOne(
    { eigenaarId: gebruikerId },
    { $set: { ...legeStaat(), bijgewerktOp: new Date() } },
    { upsert: true },
  );
}

// telt de onderdelen van een staat
export function vatStaatSamen(document) {
  const aantal = (veld) => (Array.isArray(document?.[veld]) ? document[veld].length : 0);

  return {
    klimmers: aantal("klimmers"),
    klimmen: aantal("klimmen"),
    pogingen: aantal("pogingen"),
    uitdagingen: aantal("uitdagingen"),
    competities: aantal("competities"),
    bijgewerktOp: document?.bijgewerktOp ?? null,
  };
}

// haalt alle staten op voor het beheerscherm
export async function haalAlleStaten() {
  const documenten = await collectie().find({}).toArray();
  return documenten.map((document) => ({
    eigenaarId: document.eigenaarId,
    ...vatStaatSamen(document),
  }));
}

/* ------------------------------------------------------------------ */
/* Rapportagequeries                                                   */
/* ------------------------------------------------------------------ */

const RANGLIJST_PER_LOCATIE = `
  SELECT l.naam AS locatie,
         k.naam AS klimmer,
         COUNT(*) AS toppen,
         MIN(p.tijd_ms) AS snelste_ms
  FROM pogingen p
  JOIN routes r
    ON r.gebruiker_id = p.gebruiker_id AND r.id = p.route_id AND r.deleted_yn = 0
  JOIN locaties l
    ON l.id = r.locatie_id
  JOIN klimmers k
    ON k.gebruiker_id = p.gebruiker_id AND k.id = p.klimmer_id AND k.deleted_yn = 0
  WHERE p.deleted_yn = 0
  GROUP BY l.id, l.naam, k.id, k.naam
  HAVING COUNT(*) >= 2
  ORDER BY l.naam ASC, toppen DESC, snelste_ms ASC
  LIMIT 50
`;

const DRUKSTE_ROUTES = `
  SELECT l.naam AS locatie,
         r.naam AS route,
         r.graad AS graad,
         COUNT(p.id) AS pogingen
  FROM routes r
  JOIN locaties l
    ON l.id = r.locatie_id
  LEFT JOIN pogingen p
    ON p.gebruiker_id = r.gebruiker_id AND p.route_id = r.id AND p.deleted_yn = 0
  WHERE r.deleted_yn = 0
  GROUP BY r.gebruiker_id, r.id, l.naam, r.naam, r.graad
  HAVING COUNT(p.id) > (
    SELECT AVG(aantal)
    FROM (
      SELECT COUNT(*) AS aantal
      FROM pogingen p2
      WHERE p2.deleted_yn = 0
      GROUP BY p2.gebruiker_id, p2.route_id
    ) AS per_route
  )
  ORDER BY pogingen DESC, r.naam ASC
  LIMIT 50
`;

const COMPETITIE_OVERZICHT = `
  SELECT c.naam AS competitie,
         COUNT(DISTINCT cd.klimmer_id) AS deelnemers,
         COUNT(DISTINCT cr.route_id) AS routes,
         COUNT(p.id) AS pogingen
  FROM competities c
  LEFT JOIN competitie_deelnemers cd
    ON cd.gebruiker_id = c.gebruiker_id AND cd.competitie_id = c.id AND cd.deleted_yn = 0
  LEFT JOIN competitie_routes cr
    ON cr.gebruiker_id = c.gebruiker_id AND cr.competitie_id = c.id AND cr.deleted_yn = 0
  LEFT JOIN pogingen p
    ON p.gebruiker_id = c.gebruiker_id
   AND p.klimmer_id = cd.klimmer_id
   AND p.route_id = cr.route_id
   AND p.deleted_yn = 0
   AND DATE(p.datum) BETWEEN c.start_datum AND c.eind_datum
  WHERE c.deleted_yn = 0
  GROUP BY c.gebruiker_id, c.id, c.naam
  HAVING COUNT(DISTINCT cd.klimmer_id) > 0
  ORDER BY c.naam ASC
  LIMIT 50
`;

const TOP_KLIMMER_PER_LOCATIE = `
  SELECT l.naam AS locatie,
         (
           SELECT k.naam
           FROM pogingen p2
           JOIN klimmers k
             ON k.gebruiker_id = p2.gebruiker_id AND k.id = p2.klimmer_id AND k.deleted_yn = 0
           JOIN routes r2
             ON r2.gebruiker_id = p2.gebruiker_id AND r2.id = p2.route_id AND r2.deleted_yn = 0
           WHERE r2.locatie_id = l.id AND p2.deleted_yn = 0
           GROUP BY k.id, k.naam
           ORDER BY COUNT(*) DESC, MIN(p2.tijd_ms) ASC
           LIMIT 1
         ) AS topklimmer,
         (
           SELECT COUNT(*)
           FROM pogingen p3
           JOIN routes r3
             ON r3.gebruiker_id = p3.gebruiker_id AND r3.id = p3.route_id AND r3.deleted_yn = 0
           WHERE r3.locatie_id = l.id AND p3.deleted_yn = 0
         ) AS toppen,
         (
           SELECT MIN(p4.tijd_ms)
           FROM pogingen p4
           JOIN routes r4
             ON r4.gebruiker_id = p4.gebruiker_id AND r4.id = p4.route_id AND r4.deleted_yn = 0
           WHERE r4.locatie_id = l.id AND p4.deleted_yn = 0
         ) AS snelste_ms
  FROM locaties l
  WHERE l.deleted_yn = 0
  ORDER BY l.naam ASC
`;

// zet bigint-waarden om naar gewone getallen
function normaliseerRij(rij) {
  return Object.fromEntries(
    Object.entries(rij).map(([sleutel, waarde]) => [
      sleutel,
      typeof waarde === "bigint" ? Number(waarde) : waarde,
    ])
  );
}

// haalt alle vier de rapportqueries op
export async function haalRapport() {
  const db = maakPool();
  const [ranglijst, routes, competities, topKlimmers] = await Promise.all([
    db.query(RANGLIJST_PER_LOCATIE),
    db.query(DRUKSTE_ROUTES),
    db.query(COMPETITIE_OVERZICHT),
    db.query(TOP_KLIMMER_PER_LOCATIE),
  ]);

  return {
    ranglijstPerLocatie: ranglijst[0].map(normaliseerRij),
    druksteRoutes: routes[0].map(normaliseerRij),
    competitieOverzicht: competities[0].map(normaliseerRij),
    topKlimmerPerLocatie: topKlimmers[0].map(normaliseerRij),
  };
}

/* ------------------------------------------------------------------ */
/* Projectie naar mysql                                                */
/* ------------------------------------------------------------------ */

const LOCATIE_IDS = new Set(LOCATIES.map((locatie) => locatie.id));

// zet een datum om naar het mysql-formaat
function datumNaarMysql(waarde) {
  const datum = waarde ? new Date(waarde) : new Date();
  if (Number.isNaN(datum.getTime())) return new Date().toISOString().slice(0, 19).replace("T", " ");
  return datum.toISOString().slice(0, 19).replace("T", " ");
}

// zet een datum om naar jjjj-mm-dd
function datumNaarDag(waarde) {
  const tekst = String(waarde ?? "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(tekst)) return tekst;
  return new Date().toISOString().slice(0, 10);
}

// zet rijen die weg zijn op deleted
async function softDeleteOntbrekend(conn, tabel, gebruikerId, ids) {
  if (ids.length) {
    const plekken = ids.map(() => "?").join(", ");
    await conn.query(
      `UPDATE \`${tabel}\` SET deleted_yn = 1
       WHERE gebruiker_id = ? AND deleted_yn = 0 AND id NOT IN (${plekken})`,
      [gebruikerId, ...ids]
    );
  } else {
    await conn.query(
      `UPDATE \`${tabel}\` SET deleted_yn = 1 WHERE gebruiker_id = ? AND deleted_yn = 0`,
      [gebruikerId]
    );
  }
}

// bewaart of wijzigt een klimmer in mysql
async function upsertKlimmer(conn, gebruikerId, klimmer) {
  await conn.query(
    `INSERT INTO klimmers (gebruiker_id, id, naam, circuit_id, sinds, deleted_yn)
     VALUES (?, ?, ?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE naam = VALUES(naam), circuit_id = VALUES(circuit_id),
       sinds = VALUES(sinds), deleted_yn = 0`,
    [
      gebruikerId,
      Number(klimmer.id),
      String(klimmer.naam ?? "").slice(0, 80),
      String(klimmer.circuitId ?? "groen").slice(0, 20),
      datumNaarDag(klimmer.sinds),
    ]
  );
}

// bewaart of wijzigt een route in mysql
async function upsertRoute(conn, gebruikerId, route) {
  const locatieId = LOCATIE_IDS.has(route.locatieId) ? route.locatieId : STANDAARD_LOCATIE;
  await conn.query(
    `INSERT INTO routes
       (gebruiker_id, id, locatie_id, circuit_id, naam, graad, wand, setter,
        beschrijving, van_de_maand, datum, deleted_yn)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE locatie_id = VALUES(locatie_id), circuit_id = VALUES(circuit_id),
       naam = VALUES(naam), graad = VALUES(graad), wand = VALUES(wand), setter = VALUES(setter),
       beschrijving = VALUES(beschrijving), van_de_maand = VALUES(van_de_maand),
       datum = VALUES(datum), deleted_yn = 0`,
    [
      gebruikerId,
      Number(route.id),
      locatieId,
      String(route.circuitId ?? "groen").slice(0, 20),
      String(route.naam ?? "").slice(0, 120),
      String(route.graad ?? "").slice(0, 10),
      String(route.wand ?? "").slice(0, 60),
      String(route.setter ?? "").slice(0, 80),
      String(route.beschrijving ?? "").slice(0, 255),
      route.vanDeMaand ? String(route.vanDeMaand).slice(0, 7) : null,
      datumNaarDag(route.datum),
    ]
  );
}

// bewaart of wijzigt een poging in mysql
async function upsertPoging(conn, gebruikerId, poging) {
  const bron = ["arduino", "toetsenbord", "handmatig"].includes(poging.bron)
    ? poging.bron
    : "handmatig";
  await conn.query(
    `INSERT INTO pogingen
       (gebruiker_id, id, klimmer_id, route_id, tijd_ms, bron, datum, deleted_yn)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE klimmer_id = VALUES(klimmer_id), route_id = VALUES(route_id),
       tijd_ms = VALUES(tijd_ms), bron = VALUES(bron), datum = VALUES(datum), deleted_yn = 0`,
    [
      gebruikerId,
      Number(poging.id),
      Number(poging.klimmerId),
      Number(poging.klimId),
      Math.max(0, Math.round(Number(poging.tijdMs) || 0)),
      bron,
      datumNaarMysql(poging.datum),
    ]
  );
}

// bewaart of wijzigt een uitdaging in mysql
async function upsertUitdaging(conn, gebruikerId, uitdaging) {
  await conn.query(
    `INSERT INTO uitdagingen
       (gebruiker_id, id, route_id, titel, type, start_datum, eind_datum, beschrijving, deleted_yn)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE route_id = VALUES(route_id), titel = VALUES(titel), type = VALUES(type),
       start_datum = VALUES(start_datum), eind_datum = VALUES(eind_datum),
       beschrijving = VALUES(beschrijving), deleted_yn = 0`,
    [
      gebruikerId,
      Number(uitdaging.id),
      Number(uitdaging.klimId),
      String(uitdaging.titel ?? "").slice(0, 120),
      uitdaging.type === "meeste" ? "meeste" : "snelste",
      datumNaarDag(uitdaging.start),
      datumNaarDag(uitdaging.eind),
      String(uitdaging.beschrijving ?? "").slice(0, 255),
    ]
  );
}

// bewaart of wijzigt een competitie in mysql
async function upsertCompetitie(conn, gebruikerId, competitie) {
  await conn.query(
    `INSERT INTO competities
       (gebruiker_id, id, naam, start_datum, eind_datum, beschrijving, deleted_yn)
     VALUES (?, ?, ?, ?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE naam = VALUES(naam), start_datum = VALUES(start_datum),
       eind_datum = VALUES(eind_datum), beschrijving = VALUES(beschrijving), deleted_yn = 0`,
    [
      gebruikerId,
      Number(competitie.id),
      String(competitie.naam ?? "").slice(0, 120),
      datumNaarDag(competitie.start),
      datumNaarDag(competitie.eind),
      String(competitie.beschrijving ?? "").slice(0, 255),
    ]
  );
}

// koppelt routes en klimmers aan een competitie
async function koppelCompetitie(conn, gebruikerId, competitie, routeIds, klimmerIds) {
  // Eerst alles van deze competitie op deleted zetten, daarna de huidige
  // selectie weer op 0. Zo blijven verwijderde koppelingen traceerbaar.
  await conn.query(
    `UPDATE competitie_routes SET deleted_yn = 1 WHERE gebruiker_id = ? AND competitie_id = ?`,
    [gebruikerId, Number(competitie.id)]
  );
  await conn.query(
    `UPDATE competitie_deelnemers SET deleted_yn = 1 WHERE gebruiker_id = ? AND competitie_id = ?`,
    [gebruikerId, Number(competitie.id)]
  );

  for (const routeId of routeIds) {
    await conn.query(
      `INSERT INTO competitie_routes (gebruiker_id, competitie_id, route_id, deleted_yn)
       VALUES (?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE deleted_yn = 0`,
      [gebruikerId, Number(competitie.id), Number(routeId)]
    );
  }

  for (const klimmerId of klimmerIds) {
    await conn.query(
      `INSERT INTO competitie_deelnemers (gebruiker_id, competitie_id, klimmer_id, deleted_yn)
       VALUES (?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE deleted_yn = 0`,
      [gebruikerId, Number(competitie.id), Number(klimmerId)]
    );
  }
}

// schrijft de hele staat naar de mysql-tabellen
export async function projecteerStaat(gebruikerId, staat) {
  const conn = await maakPool().getConnection();

  const klimmers = Array.isArray(staat?.klimmers) ? staat.klimmers : [];
  const routes = Array.isArray(staat?.klimmen) ? staat.klimmen : [];
  const pogingen = Array.isArray(staat?.pogingen) ? staat.pogingen : [];
  const uitdagingen = Array.isArray(staat?.uitdagingen) ? staat.uitdagingen : [];
  const competities = Array.isArray(staat?.competities) ? staat.competities : [];

  const klimmerIds = new Set(klimmers.map((klimmer) => Number(klimmer.id)));
  const routeIds = new Set(routes.map((route) => Number(route.id)));

  try {
    await conn.beginTransaction();

    for (const klimmer of klimmers) await upsertKlimmer(conn, gebruikerId, klimmer);
    for (const route of routes) await upsertRoute(conn, gebruikerId, route);

    for (const poging of pogingen) {
      if (!klimmerIds.has(Number(poging.klimmerId)) || !routeIds.has(Number(poging.klimId))) continue;
      await upsertPoging(conn, gebruikerId, poging);
    }

    for (const uitdaging of uitdagingen) {
      if (!routeIds.has(Number(uitdaging.klimId))) continue;
      await upsertUitdaging(conn, gebruikerId, uitdaging);
    }

    for (const competitie of competities) {
      await upsertCompetitie(conn, gebruikerId, competitie);
      const gekozenRoutes = (competitie.klimIds ?? []).map(Number).filter((id) => routeIds.has(id));
      const deelnemers = (competitie.deelnemers ?? []).map(Number).filter((id) => klimmerIds.has(id));
      await koppelCompetitie(conn, gebruikerId, competitie, gekozenRoutes, deelnemers);
    }

    await softDeleteOntbrekend(
      conn,
      "pogingen",
      gebruikerId,
      pogingen.map((poging) => Number(poging.id))
    );
    await softDeleteOntbrekend(
      conn,
      "uitdagingen",
      gebruikerId,
      uitdagingen.map((uitdaging) => Number(uitdaging.id))
    );
    await softDeleteOntbrekend(
      conn,
      "competities",
      gebruikerId,
      competities.map((competitie) => Number(competitie.id))
    );
    await softDeleteOntbrekend(
      conn,
      "routes",
      gebruikerId,
      routes.map((route) => Number(route.id))
    );
    await softDeleteOntbrekend(
      conn,
      "klimmers",
      gebruikerId,
      klimmers.map((klimmer) => Number(klimmer.id))
    );

    await conn.commit();
  } catch (fout) {
    await conn.rollback();
    throw fout;
  } finally {
    conn.release();
  }
}
