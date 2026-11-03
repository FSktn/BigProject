import { MongoClient } from "mongodb";
import { SERVER_CONFIG } from "../config.js";

let client = null;
let database = null;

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

async function maakIndexen() {
  await database.collection("toernooien").createIndex({ eigenaarId: 1 }, { unique: true });
}

export function mongoDb() {
  if (!database) throw new Error("MongoDB is nog niet verbonden.");
  return database;
}

export async function sluitMongo() {
  if (!client) return;
  await client.close();
  client = null;
  database = null;
}
