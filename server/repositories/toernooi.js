import { mongoDb } from "../db/mongo.js";

const COLLECTIE = "toernooien";

function collectie() {
  return mongoDb().collection(COLLECTIE);
}

export function legeStaat() {
  return { spelers: [], toernooi: null, volgendeId: 1 };
}

export async function haalStaat(gebruikerId) {
  const document = await collectie().findOne({ eigenaarId: gebruikerId });
  if (!document) return legeStaat();

  const { _id, eigenaarId, bijgewerktOp, ...staat } = document;
  return {
    spelers: Array.isArray(staat.spelers) ? staat.spelers : [],
    toernooi: staat.toernooi ?? null,
    volgendeId: staat.volgendeId ?? 1,
  };
}

export async function bewaarStaat(gebruikerId, staat) {
  const { _id, eigenaarId, bijgewerktOp, ...velden } = staat ?? {};

  await collectie().updateOne(
    { eigenaarId: gebruikerId },
    {
      $set: {
        spelers: Array.isArray(velden.spelers) ? velden.spelers : [],
        toernooi: velden.toernooi ?? null,
        volgendeId: velden.volgendeId ?? 1,
        eigenaarId: gebruikerId,
        bijgewerktOp: new Date(),
      },
    },
    { upsert: true },
  );
}

export async function wisStaat(gebruikerId) {
  await collectie().updateOne(
    { eigenaarId: gebruikerId },
    { $set: { spelers: [], toernooi: null, volgendeId: 1, bijgewerktOp: new Date() } },
    { upsert: true },
  );
}

function isGespeeld(wedstrijd) {
  return (
    wedstrijd?.scoreA !== null &&
    wedstrijd?.scoreA !== undefined &&
    wedstrijd?.scoreB !== null &&
    wedstrijd?.scoreB !== undefined
  );
}

export function vatToernooiSamen(document) {
  const spelers = Array.isArray(document?.spelers) ? document.spelers.length : 0;
  const toernooi = document?.toernooi ?? null;
  const wedstrijden = Array.isArray(toernooi?.wedstrijden) ? toernooi.wedstrijden : [];
  const finale = toernooi?.finale ?? null;

  return {
    spelers,
    wedstrijden: wedstrijden.length,
    gespeeld: wedstrijden.filter(isGespeeld).length,
    finaleBepaald: Boolean(finale),
    finaleKlaar: Boolean(finale && isGespeeld(finale)),
    bijgewerktOp: document?.bijgewerktOp ?? null,
  };
}

export async function haalAlleToernooien() {
  const documenten = await collectie().find({}).toArray();
  return documenten.map((document) => ({
    eigenaarId: document.eigenaarId,
    ...vatToernooiSamen(document),
  }));
}
