# Boulder Kingz

Boulder Kingz is een klimapp voor een boulderketen met meerdere hallen. Je houdt per klimmer bij welke routes zijn geklommen, hoe lang ze erover deden en wie bovenaan de ranglijst staat. De app is niet aan één stad of regio gebonden: je kiest zelf een locatie en ziet daarna alleen de routes, ranking en timer van die hal.

## Wat doet de app

- Inloggen met een eigen account. In de topbalk staat wie je bent en met welke rol.
- Een locatie kiezen (Noord, Zuid of Centrum). Routes, ranking, records en de timer filteren direct mee.
- Zes circuits met een eigen kleur en moeilijkheidsgraad, van groen (3–4) tot zwart (7A–7C).
- Routes toevoegen, bewerken en verwijderen. Bij bewerken staat het formulier al gevuld met de bestaande gegevens.
- Een timer per poging, met handmatige invoer, de spatiebalk of een Arduino-knop.
- Persoonlijke records en de snelste tijd per route.
- Een ranglijst op punten per unieke route, met een filter per circuit en per locatie.
- Uitdagingen, zoals de slab van de week: de snelste tijd of de meeste toppen binnen een periode.
- Competities waarin klimmers zich aanmelden en punten verzamelen.
- **NeoCity**: een interactieve 3D-boulderhal met React, Three.js en GSAP. Kies een locatie en circuit; de blokken in de 3D-scene en de routelijst bewegen mee.
- **Kaart**: een 2D-plattegrond van de hal met de routes per wand. Klik op een routetag om die route in de timer te zetten.
- Een beheeromgeving met accounts, sessies, een relationeel rapport uit MySQL en wachtwoordbeheer.

## Snel starten

De applicatie gebruikt twee databases. Start die eerst met Docker:

```bash
npm install
npm run db:start
```

Dat start MySQL (poort 3306) en MongoDB (poort 27017). Daarna start je de app:

```bash
npm start
```

`npm start` compileert eerst `scss/neocity.scss` naar `css/neocity.css` en start daarna de Express-server. Open http://localhost:8080. Je komt eerst op de inlogpagina. Log in met het standaard beheerdersaccount `admin` / `admin12345`, of maak een eigen account aan. Op het scherm Vandaag staat een knop om voorbeelddata te laden.

Stoppen: `Ctrl+C` voor de app en `npm run db:stop` voor de databases.

### MongoDB Atlas gebruiken

De documentopslag kan zowel lokaal als in de cloud draaien. Zet in `.env`:

```env
MONGODB_URI=mongodb+srv://<gebruiker>:<wachtwoord>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DATABASE=kotc
```

`MONGODB_URI` heeft voorrang op `MONGO_URL`. De server maakt de index op `eigenaarId` automatisch aan. Zie `.env.example` voor alle variabelen.

## Wat ik per vak heb gedaan

### Data (databaseontwerp)

- Het MySQL-schema in `server/db.js` is genormaliseerd ontworpen. Elke tabel heeft een primary key. Relaties hebben een foreign key in de juiste tabel.
- De veel-op-veel-relaties competitie–route en competitie–klimmer gebruiken de koppeltabellen `competitie_routes` en `competitie_deelnemers`.
- Alle tabellen hebben `deleted_yn`, `created_at` en `updated_at`. Verwijderen gebeurt soft (via `deleted_yn`) en de rapportagequeries filteren daarop.
- De kolommen hebben passende datatypes: `INT UNSIGNED`, `VARCHAR`, `DATE`, `DATETIME`, `ENUM`, `TINYINT(1)` en `CHAR(7)` voor kleuren.
- Kolommen die niet in de sleutel zitten, zijn afhankelijk van de volledige sleutel. De koppeltabellen hebben een samengestelde primary key en bevatten geen dubbele gegevens.
- Het ERD staat in [`docs/ontwerp.md`](docs/ontwerp.md), inclusief primary keys, datatypes en de relatietypes (1-op-veel en veel-op-veel).
- Bij elke opslag van de klimstaat worden de relationele tabellen bijgewerkt via `server/repositories.js` (upsert + soft delete).
- `server/repositories.js` bevat de complexe SELECT-query's over meer dan twee tabellen, met JOIN, GROUP BY, HAVING en subquery's (waaronder een gecorreleerde subquery). Het resultaat is zichtbaar in de beheeromgeving onder "Rapport uit MySQL".

### Interface

- **Three.js**: de NeoCity-tab toont een werkende 3D-scene met een vloer, wand, verlichting, schaduw en boulders per route (`src/neocity/index.js`).
- **GSAP**: de scene heeft een camera-intro, een rustige camerabeweging, zwevende boulders en een schaal-/emissie-animatie bij selectie.
- **ES6**: de frontend gebruikt ES-modules, `const`/`let`, arrow functions, `async`/`await`, dynamische `import()` en destructuring.
- **SCSS**: de NeoCity-styling staat in `scss/neocity.scss` en wordt met de Sass-compiler naar `css/neocity.css` gebouwd (`npm run build:css`).
- **React**: NeoCity bestaat uit meerdere componenten (`NeoCityApp`, `LocatieKiezer`, `CircuitLegenda`, `Scene3D`, `RouteLijst`, `InfoPane`). Locatie, circuit en geselecteerde route zijn React-state en worden als props doorgegeven.
- De schermen en gedeelde hulpfuncties staan in `src/views/` (`schermen.js`, `routes.js`, `sessies.js`, `beheer.js`). De pure logica staat in `src/model/` (`basis.js`, `staat.js`, `kern.js`); `src/model.js` en `src/views.js` zijn alleen importpunten. `src/app.js` houdt de state, het renderen en de events over.
- De rest van de interface is logisch opgebouwd uit schermen (Vandaag, Routes, Timer, Ranking, Uitdagingen, Competities, Klimmers, NeoCity) en ondersteunt de volledige functionaliteit.

### Program

- Alle formulieren worden gevalideerd voordat er iets wordt opgeslagen: verplichte velden, lengtes, dubbele namen, geldige circuits, locaties, datums en tijden. De validatie staat in `src/model/staat.js`.
- De gebruiker krijgt feedback via meldingen (succes en fout), bijvoorbeeld bij een nieuwe persoonlijk record of een ongeldige tijd.
- De gebruiker kan routes, klimmers, uitdagingen, competities en pogingen verwijderen. Verwijderen werkt door in de afhankelijke gegevens (pogingen, deelnemers, uitdagingen).
- Bij bewerken wordt het formulier voorgevuld met de bestaande gegevens. Na opslaan wordt het bestaande item aangepast via `wijzigKlimmer`, `wijzigKlim`, `wijzigUitdaging` en `wijzigCompetitie`, niet toegevoegd als nieuw item.
- Inloggen werkt met een account en een httpOnly-sessiecookie. Bij een juiste login start de server een sessie in MySQL.
- Alle pagina's en API-routes die de database wijzigen zijn beveiligd met `vereisLogin`; de beheeromgeving gebruikt `vereisAdmin`. Zonder sessie verwijst de server door naar de loginpagina.

### Scripting

- De NodeJS/Express-webserver staat in `server/index.js` en biedt de statische bestanden en de JSON-API aan.
- De applicatie kan CRUD uitvoeren op MongoDB: de hoofdpagina gebruikt `GET`/`PUT`/`DELETE /api/staat`, en `server/routes.js` biedt losse CRUD-eindpunten per collectie (`GET`, `POST`, `PUT`, `DELETE /api/data/:soort`).
- MongoDB Atlas wordt ondersteund via `MONGODB_URI` (zie hierboven). Lokaal wordt dezelfde code met de MongoDB-container gebruikt.
- De documentopslag bevat per gebruiker één klimstaat. De relationele MySQL-tabellen worden bij elke opslag bijgewerkt voor rapportage.

### Proces

- [`docs/projectplan.md`](docs/projectplan.md) bevat het volledige projectplan: achtergrond, doelgroep, functionele en technische eisen, planning, MoSCoW-prioritering, risico's en definition of done.
- [`docs/ontwerp.md`](docs/ontwerp.md) bevat het functioneel ontwerp (schermen, user stories, acceptatiecriteria) en het technisch ontwerp (architectuur, datasplitsing, ERD, datatypes, beveiliging, teststrategie).
- [`docs/prototype.md`](docs/prototype.md) bevat de wireframes van alle schermen, inclusief de locatiekeuze en de aanpasformulieren.
- [`docs/logboek.md`](docs/logboek.md) houdt de werkzaamheden per fase bij. [`docs/evaluatie.md`](docs/evaluatie.md) bevat de testscenario's, de geteste browsers en devices, feedback en een onderbouwd verbetervoorstel.
- De applicatie is getest met geautomatiseerde tests (`npm test`) en met scenario-tests en gebruikerstests. De geteste browsers en devices staan in de evaluatie.

### Creacode

De creacode-opdracht (infographic en styleguide) valt buiten deze oplevering en is daarom niet in dit project opgenomen. De bestaande huisstijl van de app is wel consequent doorgetrokken in de NeoCity-styling.

## Beheeromgeving

Het beheer zit achter een eigen login, los van de spelerslogin:

| Pagina | Wie |
| --- | --- |
| `login.html` | Iedereen, om in te loggen of een account te maken |
| `admin-login.html` | Alleen de beheerder |
| `admin.html` | Alleen de beheerder |

Alleen accounts met de rol `admin` in MySQL komen door de beheerderslogin. Nieuwe accounts die zich via de app registreren krijgen altijd de rol `speler`.

Op `admin.html` staat:

- het aantal accounts, beheerders, actieve sessies, klimmers en pogingen;
- per account de rol, het aantal actieve sessies en de bouldergegevens;
- een knop om iemands sessies te beëindigen;
- een formulier om je eigen beheerderswachtwoord te wijzigen;
- het **Rapport uit MySQL** met vier complexe queries: ranglijst per locatie, drukste routes, competitieoverzicht en topklimmer per locatie.

De beheerder komt uit `.env` (`SEED_ADMIN_NAAM` en `SEED_ADMIN_WACHTWOORD`) en wordt alleen aangemaakt als het account nog niet bestaat.

## Tests

```bash
npm test
```

De 50 tests dekken de opslag van klimmers, routes en pogingen, de locatiefilters, het aanpassen van gegevens, de tijdnotatie en de timer, de ranglijst en de records, de beheerfuncties en het renderen van alle schermen.

Daarnaast is de API met de hand getest tegen de draaiende MySQL- en MongoDB-containers: inloggen, de staat opslaan, het SQL-rapport ophalen en de CRUD-eindpunten voor klimmers.

## Projectstructuur

```
index.html              startpagina met locatiekeuze en NeoCity-tab
login.html              inlog- en registratiepagina
admin.html              beheeromgeving (alleen voor de beheerder)
admin-login.html        aparte beheerderslogin
css/style.css           styling van de app
css/neocity.css         gecompileerde SCSS voor NeoCity
scss/neocity.scss       SCSS-bron van de NeoCity-styling
src/model/              basis (constanten, tijd, Arduino), staat (CRUD, demo), kern (stats, API)
src/model.js            importpunt dat de modelbestanden samenbrengt
src/app.js              state, render en events
src/views/              schermen, routes, sessies en beheer
src/views.js            importpunt dat de schermen samenbrengt
src/pages.js            login-, beheerderslogin- en beheerscherm
src/neocity/index.js    React + Three.js + GSAP-scene
server/index.js         Express-server
server/db.js            serverinstellingen, MySQL- en MongoDB-verbindingen en schema
server/repositories.js  queries, projectie en rapportage
server/routes.js        auth-hulpfuncties, validatie en alle api-eindpunten
test/                   geautomatiseerde tests
docs/                   projectdocumentatie
docker-compose.yml      MySQL en MongoDB
```

## Welke bestanden zijn scripting en welke zijn data

**Scripting** is code die iets uitvoert. **Data** is wat bewaard, getoond of als
inhoud gebruikt wordt.

| Bestand of/`, `src/model.js` | scripting | constanten, tijd, opslag, ranking en alle `fetch`-aanroepen (per onderwerp gesplitst) |
| `src/app.js`, `src/views/ --- |
| `src/model.js` | scripting | constanten, tijd, opslag, ranking en alle `fetch`-aanroepen |
| `src/app.js`, `src/views.js`, `src/pages.js` | scripting | state, render, schermen, events en login/beheer |
| `src/neocity/index.js` | scripting | React-, Three.js- en GSAP-code |
| `server/index.js` | scripting | Express-server |
| `server/db.js` | scripting + data | serverinstellingen, verbindingen en het MySQL-schema (de tabeldefinities zijn data) |
| `server/repositories.js` | scripting | queries, projectie en rapportage op MySQL en MongoDB |
| `server/routes.js` | scripting | auth-hulpfuncties, validatie, sessiecontrole en alle API-eindpunten |
| `test/*.test.mjs` | scripting | geautomatiseerde tests |
| MySQL `kotc_auth` | data | accounts, sessies, locaties, circuits, routes, pogingen en competities |
| MongoDB `kotc.staten` | data | één klimstaat-document per gebruiker |
| `index.html`, `login.html`, `admin.html`, `admin-login.html` | data | inhoud en structuur van de pagina's |
| `css/*.css`, `scss/*.scss` | data | styling en vormgeving |
| `docs/*.md`, `README.md` | data | documentatie |
| `docker-compose.yml`, `.env` | data | instellingen voor databases en server |

## Datasplitsing: MySQL en MongoDB

De applicatie heeft twee soorten gegevens die heel verschillend zijn. Daarom is de opslag bewust gesplitst, en is ook de frontend in datalagen opgedeeld.

| Onderdeel | Database | Waarom |
| --- | --- | --- |
| Login, accounts, sessies én de genormaliseerde boulderadministratie | **MySQL** (relationeel) | Vaste structuur met unieke gebruikersnamen, rollen, routes, pogingen en competities. Dat vraagt om kolommen, constraints, foreign keys en koppeltabellen. |
| De volledige klimstaat per gebruiker | **MongoDB** (document, lokaal of Atlas) | De app leest en schrijft de hele staat in één keer. Dat past bij één document per gebruiker, zonder joins over meerdere tabellen. |

### MySQL: genormaliseerd schema

```
gebruikers                 sessies
-------------------------  -------------------------
id              PK         token             PK
gebruikersnaam  UNIQUE     gebruiker_id      FK -> gebruikers.id
wachtwoord_hash            verloopt_op
rol                        deleted_yn
deleted_yn                 created_at / updated_at
created_at / updated_at

locaties                   circuits
-------------------------  -------------------------
id              PK         id                PK (groen, blauw, ...)
naam                       naam
plaats                     kleur / tekst_kleur
adres                      van_graad / tot_graad
deleted_yn                 punten
created_at / updated_at    deleted_yn / created_at / updated_at

klimmers                   routes
-------------------------  -------------------------
(gebruiker_id, id)  PK     (gebruiker_id, id)  PK
naam                       locatie_id       FK -> locaties.id
circuit_id       FK        circuit_id       FK -> circuits.id
sinds                      naam / graad
deleted_yn                 wand / setter / beschrijving
created_at / updated_at    van_de_maand / datum
                           deleted_yn / created_at / updated_at

pogingen                   uitdagingen
-------------------------  -------------------------
(gebruiker_id, id)  PK     (gebruiker_id, id)  PK
klimmer_id       FK        route_id         FK -> routes
route_id         FK        titel / type
tijd_ms / bron             start_datum / eind_datum
datum                      beschrijving
deleted_yn                 deleted_yn / created_at / updated_at
created_at / updated_at

competities                competitie_routes (M:N)
-------------------------  -------------------------
(gebruiker_id, id)  PK     (gebruiker_id, competitie_id, route_id) PK
naam                       deleted_yn / created_at / updated_at
start_datum / eind_datum
beschrijving               competitie_deelnemers (M:N)
deleted_yn                 -------------------------
created_at / updated_at    (gebruiker_id, competitie_id, klimmer_id) PK
                           deleted_yn / created_at / updated_at
```

De foreign key met `ON DELETE CASCADE` zorgt ervoor dat sessies automatisch verdwijnen als een account wordt verwijderd. Wachtwoorden worden opgeslagen als scrypt-hash met een eigen salt per wachtwoord.

### MongoDB: `kotc.staten`

Eén document per gebruiker, met daarin de hele klimstaat:

```
{
  eigenaarId,
  locatieId,
  klimmers:  [ { id, naam, circuitId, sinds } ],
  klimmen:   [ { id, naam, graad, circuitId, locatieId, wand, setter, vanDeMaand } ],
  pogingen:  [ { id, klimmerId, klimId, tijdMs, bron, datum } ],
  uitdagingen: [ { id, titel, klimId, type, start, eind } ],
  competities: [ { id, naam, start, eind, deelnemers, klimIds } ],
  lopendeTimer,
  volgendeId,
  bijgewerktOp
}
```

De pogingen verwijzen met `klimmerId` en `klimId` naar de lijsten in hetzelfde document. Omdat de app altijd de hele staat in één keer nodig heeft, is dit één document in plaats van tien tabellen met joins.

## API

| Methode | Pad | Database |
| --- | --- | --- |
| POST | `/api/auth/registreer` | MySQL |
| POST | `/api/auth/login` | MySQL |
| POST | `/api/auth/admin-login` | MySQL |
| POST | `/api/auth/uitloggen` | MySQL |
| GET | `/api/auth/mij` | MySQL |
| PUT | `/api/auth/wachtwoord` | MySQL |
| GET | `/api/staat` | MongoDB |
| PUT | `/api/staat` | MongoDB + MySQL-projectie |
| DELETE | `/api/staat` | MongoDB + MySQL-projectie |
| GET/POST/PUT/DELETE | `/api/data/:soort` | MongoDB + MySQL-projectie |
| GET | `/api/admin/overzicht` | MySQL + MongoDB |
| GET | `/api/admin/rapport` | MySQL (complexe queries) |
| POST | `/api/admin/gebruikers/:id/uitloggen` | MySQL |

`:soort` is één van `klimmers`, `klimmen`, `pogingen`, `uitdagingen` of `competities`.

## Documentatie

- [Projectplan](docs/projectplan.md)
- [Functioneel en technisch ontwerp + ERD](docs/ontwerp.md)
- [Prototype met wireframes](docs/prototype.md)
- [Logboek](docs/logboek.md)
- [Evaluatieverslag](docs/evaluatie.md)

## Techniek

De frontend is een statische webapp zonder buildstap, behalve de SCSS van NeoCity. De server is een kleine Express-app die de bestanden serveert en de API aanbiedt. De kernlogica staat in `src/model.js` en is losgekoppeld van de interface, zodat dezelfde code in de browser en in Node getest kan worden.

De browser krijgt na het inloggen een httpOnly-sessiecookie. De server controleert die cookie bij elk verzoek tegen de `sessies`-tabel in MySQL. De klimgegevens worden via de API uit MongoDB geladen en na elke wijziging teruggeschreven. De server is de enige bron: de app bewaart de klimstaat niet meer lokaal.

De server deelt alleen de mappen `css`, `src` en de HTML-pagina's. De servercode en het `.env`-bestand zijn niet via de browser bereikbaar.