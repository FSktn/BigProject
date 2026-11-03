import express from "express";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SERVER_CONFIG } from "./config.js";
import { wachtOpMysql, initialiseerSchema, sluitMysql } from "./db/mysql.js";
import { verbindMongo, sluitMongo } from "./db/mongo.js";
import { zoekGebruikerOpNaam, maakGebruiker } from "./repositories/gebruikers.js";
import { hashWachtwoord } from "./lib/wachtwoord.js";
import { laadSessie, isBeheerder } from "./middleware/auth.js";
import { authRouter } from "./routes/auth.js";
import { staatRouter } from "./routes/staat.js";
import { adminRouter } from "./routes/admin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const WORTEL = path.resolve(__dirname, "..");

export function maakApp() {
  const app = express();

  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.use(laadSessie);

  app.get("/api/gezondheid", (req, res) => res.json({ ok: true }));
  app.use("/api/auth", authRouter);
  app.use("/api/staat", staatRouter);
  app.use("/api/admin", adminRouter);

  app.use((req, res, next) => {
    if (req.path.startsWith("/api/")) {
      return res.status(404).json({ fout: "Onbekend eindpunt." });
    }
    return next();
  });

  // Alleen de map met styles en scripts wordt gedeeld, niet de servercode.
  app.use("/css", express.static(path.join(WORTEL, "css")));
  app.use("/js", express.static(path.join(WORTEL, "js")));

  app.get(["/", "/index.html"], (req, res) => {
    if (!req.sessie) return res.redirect("/login.html");
    return res.sendFile(path.join(WORTEL, "index.html"));
  });

  app.get("/login.html", (req, res) => {
    if (req.sessie) return res.redirect("/");
    return res.sendFile(path.join(WORTEL, "login.html"));
  });

  app.get("/admin-login.html", (req, res) => {
    if (isBeheerder(req.sessie)) return res.redirect("/admin.html");
    return res.sendFile(path.join(WORTEL, "admin-login.html"));
  });

  app.get("/admin.html", (req, res) => {
    if (!req.sessie) return res.redirect("/admin-login.html");
    if (!isBeheerder(req.sessie)) return res.redirect("/");
    return res.sendFile(path.join(WORTEL, "admin.html"));
  });

  app.use((req, res) => res.status(404).type("text").send("Niet gevonden"));

  app.use((fout, req, res, next) => {
    console.error("[server] onverwachte fout:", fout);
    if (res.headersSent) return next(fout);
    return res.status(500).json({ fout: "Er ging iets mis op de server." });
  });

  return app;
}

async function maakBeheerder() {
  const bestaand = await zoekGebruikerOpNaam(SERVER_CONFIG.seedAdmin.naam);
  if (bestaand) return;

  await maakGebruiker({
    gebruikersnaam: SERVER_CONFIG.seedAdmin.naam,
    wachtwoordHash: await hashWachtwoord(SERVER_CONFIG.seedAdmin.wachtwoord),
    rol: "admin",
  });
  console.log(`[server] beheerdersaccount '${SERVER_CONFIG.seedAdmin.naam}' aangemaakt.`);
}

export async function start() {
  await wachtOpMysql();
  await initialiseerSchema();
  await verbindMongo();
  await maakBeheerder();

  const app = maakApp();
  const server = app.listen(SERVER_CONFIG.poort, () => {
    console.log(`[server] King of the Court draait op http://localhost:${SERVER_CONFIG.poort}`);
  });

  const stop = async () => {
    server.close();
    await sluitMongo();
    await sluitMysql();
    process.exit(0);
  };

  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  return server;
}

const isHoofdmodule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isHoofdmodule) {
  start().catch((fout) => {
    console.error("[server] kon niet starten:", fout.message);
    process.exit(1);
  });
}
