# Logboek - Boulder Kingz

Overzicht van de werkzaamheden per fase. Status: **(done)**, **(in progress)** of
**(pending)**.

## Fase 1 - Onderzoek (2 t/m 8 november 2026)

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 2 nov | Briefing met Boulder Kingz doornemen | Doelen, doelgroep en scope vastgelegd | done |
| 3 nov | Concurrentie en bestaande klimapps bekijken | Lijst met functies en aandachtspunten | done |
| 4 nov | Functionele eisen opstellen | Must/should/could/won't | done |
| 5 nov | Technische keuzes maken | Node.js, Express, MySQL, MongoDB, statische frontend | done |
| 6 nov | Datasplitsing uitwerken | MySQL voor administratie, MongoDB voor de klimstaat | done |
| 7 nov | Planning en risico's | Projectplan met 8 weken en maatregelen | done |
| 8 nov | Projectplan afronden | [`projectplan.md`](projectplan.md) | done |

## Fase 2 - Prototyping (9 t/m 15 november 2026)

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 9 nov | Flow van login tot ranking uittekenen | Flowdiagram | done |
| 10 nov | Wireframes Vandaag, Routes en Timer | Eerste schetsen | done |
| 11 nov | Wireframes Ranking, Uitdagingen en Competities | Aanvulling | done |
| 12 nov | Wireframes Klimmers, NeoCity en Beheer | Alle schermen gedekt | done |
| 13 nov | Mobiele weergave controleren | Locatiekeuze en knoppen aangepast | done |
| 14 nov | Feedback op het prototype verwerken | Aanpasformulier dichter bij de lijst | done |
| 15 nov | Prototype afronden | [`prototype.md`](prototype.md) | done |

## Fase 3 - Creatie (16 november t/m 13 december 2026)

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 16-18 nov | MySQL-schema ontwerpen | Tabellen, PK's, FK's en koppeltabellen in `server/db.js` | done |
| 19-21 nov | MongoDB-staat en repositories | `haalStaat`, `bewaarStaat`, `wisStaat` | done |
| 22-24 nov | Authenticatie en sessies | scrypt, tokens, httpOnly-cookie en middleware | done |
| 25-27 nov | Kernlogica en validatie | `src/model.js` met tijd, ranking en opslag | done |
| 28-30 nov | Schermen Vandaag, Routes en Timer | `src/views.js` en `src/app.js` | done |
| 1-2 dec | Uitdagingen, competities en klimmers | Formulieren, standen en CRUD | done |
| 3 dec | NeoCity en beheeromgeving | React/Three.js/GSAP en `admin.html` | done |
| 3 dec | Rapportagequeries | Vier complexe SELECT-query's in `server/repositories.js` | done |
| 4 dec | Tests en code-review | 50 tests, bugs gevonden en opgelost | done |
| 4 dec | Kaart-tab toegevoegd | 2D-plattegrond in `src/views.js` | done |

### Uitgevoerde werkzaamheden op 4 december

- **Code compacter gemaakt** zonder functionaliteit te wijzigen:
  `core.js`, `store.js`, `ranking.js` en `data.js` zijn samengevoegd tot
  `src/model.js`; `auth-pages.js` en `admin.js` tot `src/pages.js`;
  `server/config.js` naar `server/db.js`; `server/lib.js` naar
  `server/routes.js`. Dubbele documentatie is verwijderd.
- **Formulieren gerepareerd**: een verborgen `input name="id"` overschaduwde in
  de browser `form.id`, waardoor submits niet werden uitgevoerd. Opgelost met
  `form.getAttribute("id")`.
- **Beheerquery gerepareerd**: `aangemaakt_op` vervangen door `created_at`, zodat
  het beheeroverzicht ook op een verse database werkt.
- **ID-collisie voorkomen**: bij oude staten wordt `volgendeId` nu berekend als
  `max(opgegeven, hoogste id + 1)`.
- **Oude competities robuust gemaakt**: `klimIds` en `deelnemers` worden
  genormaliseerd en met `?? []` beschermd.
- **Validatie uitgebreid**: `valideerStaat()` controleert nu `volgendeId`,
  `lopendeTimer` en de id's van items.
- **Soft-delete-filters** toegevoegd aan gebruikers- en sessiequeries.
- **Sessiemiddleware** alleen op API- en pagina-routes gezet, niet op statische
  bestanden.
- **Tijdweergave** bij ISO-datums gerepareerd (`4 dec 10:30` in plaats van alleen
  `4 dec`).
- **NeoCity** ruimt de 3D-scene nu op bij het verlaten van de tab.
- **Kaart-tab** toegevoegd: een 2D-plattegrond naast de bestaande 3D-hal.
- **Beheertotalen** tellen alleen staten van niet-verwijderde gebruikers.

## Fase 4 - Implementatie (14 t/m 20 december 2026) — gepland

| Activiteit | Verwachte uitkomst | Status |
| --- | --- | --- |
| Testen op Chrome, Edge, Firefox en Safari | Testrapport per browser | pending |
| Testen op laptop, MacBook, iPad en Android | Testrapport per device | pending |
| Documentatie en README bijwerken | Opgeleverd product | pending |
| Laatste gebruikersfeedback verwerken | Verbeterde versie | pending |

## Fase 5 - Recap (21 t/m 27 december 2026) — gepland

| Activiteit | Verwachte uitkomst | Status |
| --- | --- | --- |
| Evaluatieverslag schrijven | [`evaluatie.md`](evaluatie.md) | pending |
| Verbetervoorstel uitwerken | Plan voor een volgende versie | pending |
| Presentatie voorbereiden | Demo van de app | pending |

## Nawerk na de oplevering

Tijdens de laatste review zijn nog enkele verbeteringen doorgevoerd:

- De documentatie is herschreven van het oude project naar Boulder Kingz.
- De NeoCity-tab ruimt de Three.js-scene op bij het wisselen van tab.
- De admin-totalen filteren staten van soft-deleted gebruikers.
- De ontwikkelomgeving bouwt de SCSS nu ook bij `npm run dev`.

## Verbeterpunten voor een volgende versie

- De NeoCity-bibliotheken lokaal bundelen, zodat de 3D-scene ook offline werkt.
- De projectie naar MySQL asynchroon in een wachtrij zetten.
- Een CSRF-token en rate limiting toevoegen.
- E-mailverificatie en wachtwoord-vergeten implementeren.
- Een CSV-export van het rapport toevoegen.
- Meer end-to-end-tests voor de formulieren en de timer.
