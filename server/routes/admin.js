import { Router } from "express";
import { vereisAdmin } from "../middleware/auth.js";
import { haalGebruikersOverzicht } from "../repositories/gebruikers.js";
import { telActieveSessies, verwijderSessiesVanGebruiker } from "../repositories/sessies.js";
import { haalAlleStaten } from "../repositories/staat.js";

export const adminRouter = Router();

// Alles onder /api/admin is alleen bereikbaar met een beheerderssessie.
adminRouter.use(vereisAdmin);

adminRouter.get("/overzicht", async (req, res, next) => {
  try {
    const [gebruikers, actieveSessies, staten] = await Promise.all([
      haalGebruikersOverzicht(),
      telActieveSessies(),
      haalAlleStaten(),
    ]);

    const staatPerGebruiker = new Map(staten.map((staat) => [staat.eigenaarId, staat]));

    return res.json({
      beheerder: req.sessie.gebruiker,
      cijfers: {
        gebruikers: gebruikers.length,
        beheerders: gebruikers.filter((g) => g.rol === "admin").length,
        actieveSessies,
        klimmers: staten.reduce((totaal, staat) => totaal + staat.klimmers, 0),
        pogingen: staten.reduce((totaal, staat) => totaal + staat.pogingen, 0),
      },
      gebruikers: gebruikers.map((gebruiker) => ({
        ...gebruiker,
        gegevens: staatPerGebruiker.get(gebruiker.id) ?? null,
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
