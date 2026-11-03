import { Router } from "express";
import { vereisLogin } from "../middleware/auth.js";
import { valideerStaat } from "../lib/validatie.js";
import { haalStaat, bewaarStaat, wisStaat } from "../repositories/toernooi.js";

export const staatRouter = Router();

staatRouter.use(vereisLogin);

staatRouter.get("/", async (req, res, next) => {
  try {
    const staat = await haalStaat(req.sessie.gebruiker.id);
    return res.json({ staat });
  } catch (fout) {
    return next(fout);
  }
});

staatRouter.put("/", async (req, res, next) => {
  try {
    const staat = req.body?.staat ?? req.body;
    const fout = valideerStaat(staat);
    if (fout) return res.status(400).json({ fout });

    await bewaarStaat(req.sessie.gebruiker.id, staat);
    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});

staatRouter.delete("/", async (req, res, next) => {
  try {
    await wisStaat(req.sessie.gebruiker.id);
    return res.json({ ok: true });
  } catch (fout) {
    return next(fout);
  }
});
