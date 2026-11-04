import { mongoDb } from "../db/mongo.js";

const COLLECTIE = "staten";

const LIJSTEN = ["klimmers", "klimmen", "pogingen", "uitdagingen", "competities"];

function collectie() {
  return mongoDb().collection(COLLECTIE);
}

export function legeStaat() {
  return {
    klimmers: [],
    klimmen: [],
    pogingen: [],
    uitdagingen: [],
    competities: [],
    lopendeTimer: null,
    volgendeId: 1,
  };
}

export async function haalStaat(gebruikerId) {
  const document = await collectie().findOne({ eigenaarId: gebruikerId });
  if (!document) return legeStaat();

  const { _id, eigenaarId, bijgewerktOp, ...staat } = document;
  const resultaat = legeStaat();

  for (const veld of LIJSTEN) {
    if (Array.isArray(staat[veld])) resultaat[veld] = staat[veld];
  }
  resultaat.lopendeTimer = staat.lopendeTimer ?? null;
  resultaat.volgendeId = staat.volgendeId ?? 1;

  return resultaat;
}

export async function bewaarStaat(gebruikerId, staat) {
  const { _id, eigenaarId, bijgewerktOp, ...velden } = staat ?? {};

  const update = {
    eigenaarId: gebruikerId,
    bijgewerktOp: new Date(),
    lopendeTimer: velden.lopendeTimer ?? null,
    volgendeId: velden.volgendeId ?? 1,
  };

  for (const veld of LIJSTEN) {
    update[veld] = Array.isArray(velden[veld]) ? velden[veld] : [];
  }

  await collectie().updateOne({ eigenaarId: gebruikerId }, { $set: update }, { upsert: true });
}

export async function wisStaat(gebruikerId) {
  await collectie().updateOne(
    { eigenaarId: gebruikerId },
    { $set: { ...legeStaat(), bijgewerktOp: new Date() } },
    { upsert: true },
  );
}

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

export async function haalAlleStaten() {
  const documenten = await collectie().find({}).toArray();
  return documenten.map((document) => ({
    eigenaarId: document.eigenaarId,
    ...vatStaatSamen(document),
  }));
}
