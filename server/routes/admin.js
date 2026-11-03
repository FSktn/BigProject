import { Router } from "express";
import { vereisAdmin } from "../middleware/auth.js";
import { haalGebruikersOverzicht } from "../repositories/gebruikers.js";
import { telActieveSessies, verwijderSessiesVanGebruiker } from "../repositories/sessies.js";
import { haalAlleToernooien } from "../repositories/toernooi.js";

export const adminRouter = Router();

// Alles onder /api/admin is alleen bereikbaar met een beheerderssessie.
adminRouter.use(vereisAdmin);

adminRouter.get("/overzicht", async (req, res, next) => {
  try {
    const [gebruikers, actieveSessies, toernooien] = await Promise.all([
      haalGebruikersOverzicht(),
      telActieveSessies(),
      haalAlleToernooien(),
    ]);

    const toernooiPerGebruiker = new Map(toernooien.map((t) => [t.eigenaarId, t]));

    return res.json({
      beheerder: req.sessie.gebruiker,
      cijfers: {
        gebruikers: gebruikers.length,
        beheerders: gebruikers.filter((g) => g.rol === "admin").length,
        actieveSessies,
        toernooien: toernooien.length,
      },
      gebruikers: gebruikers.map((gebruiker) => ({
        ...gebruiker,
        toernooi: toernooiPerGebruiker.get(gebruiker.id) ?? null,
      })),
    });
  } catch (fout) {
    return next(fout);
  }
});

adminRouter.post("/gebruikers/:id/uitloggen", async (req, res, next) => {
  try {
    const gebruikerId = Number(req.params.id);
    if (!Number.isInteger(gebruikerId) || gebruikerId < 1) {
      return res.status(400).json({ fout: "Onbekende gebruiker." });
    }

    const beeindigd = await verwijderSessiesVanGebruiker(gebruikerId);
    return res.json({ ok: true, beeindigd });
  } catch (fout) {
    return next(fout);
  }
});
