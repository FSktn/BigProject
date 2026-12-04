# Ontwerp - Boulder Kingz

Dit document beschrijft het functioneel en technisch ontwerp van de Boulder
Kingz-app. De app ondersteunt klimmers in meerdere boulderhallen en geeft de
organisatie gereedschap om routes, uitdagingen, competities en accounts te
beheren.

## 1. Functioneel ontwerp

### 1.1 Uitgangspunten

- De app is niet aan één hal gebonden. Bovenaan kiest de gebruiker een locatie;
  routes, timer, ranking en records filteren daarna mee.
- De klimstaat van een gebruiker wordt als één document opgeslagen. Daardoor
  werkt de app snel en kan de gebruiker offline-achtig doorwerken tot de volgende
  sync.
- De organisatie beheert routes, klimmers, uitdagingen en competities via
  dezelfde app. Beheerders hebben een aparte login en een eigen dashboard.
- De interface is Nederlandstalig en werkt op desktop en mobiel.

### 1.2 Schermen

| Scherm | Bestand | Doel |
| --- | --- | --- |
| Inloggen / registreren | `login.html` | Een account maken of inloggen |
| Beheerlogin | `admin-login.html` | Alleen accounts met de rol `admin` doorlaten |
| Vandaag | `index.html` (tab) | Overzicht met timer, cijfers, klim van de maand en recente toppen |
| Routes | `index.html` (tab) | Routes per locatie en circuit bekijken en beheren |
| Timer | `index.html` (tab) | Een poging starten en stoppen, of handmatig loggen |
| Ranking | `index.html` (tab) | Ranglijst en records per route |
| Uitdagingen | `index.html` (tab) | Uitdagingen per route met een stand |
| Competities | `index.html` (tab) | Competities met deelnemers, routes en een stand |
| Klimmers | `index.html` (tab) | Klimmers toevoegen, aanpassen en verwijderen |
| NeoCity | `index.html` (tab) | Interactieve 3D-boulderhal met React, Three.js en GSAP |
| Kaart | `index.html` (tab) | Schematische 2D-plattegrond met de routes per wand |
| Beheer | `admin.html` | Accounts, sessies, wachtwoord wijzigen en het SQL-rapport |

### 1.3 Belangrijkste user stories

- Als klimmer wil ik een locatie kiezen, zodat ik alleen routes van mijn hal zie.
- Als klimmer wil ik een poging timen met de spatiebalk of een Arduino-knop,
  zodat ik zonder handmatig overtypen een tijd vastleg.
- Als klimmer wil ik mijn persoonlijke record en de ranglijst zien, zodat ik mijn
  voortgang kan volgen.
- Als klimmer wil ik me aanmelden voor een competitie, zodat ik in het
  klassement meetel.
- Als organisator wil ik routes en klimmers toevoegen en aanpassen, zodat de
  administratie klopt.
- Als organisator wil ik een uitdaging starten, zodat klimmers extra gemotiveerd
  zijn.
- Als beheerder wil ik accounts en sessies zien en een relationeel rapport
  openen, zodat ik de organisatie kan controleren.

### 1.4 Acceptatiecriteria

- Een route heeft een naam, graad, circuit en locatie. Dezelfde naam mag op
  verschillende locaties voorkomen, maar niet dubbel binnen dezelfde locatie.
- Een poging heeft een klimmer, een route, een bron en een tijd tussen 1 seconde
  en 30 minuten.
- Een uitdaging heeft een titel, route, type (`snelste` of `meeste`), start- en
  einddatum. De einddatum ligt niet vóór de startdatum.
- Een competitie heeft een naam, periode en minimaal één route.
- Bij bewerken is het formulier voorgevuld en wordt het bestaande item aangepast.
- Zonder geldige sessie kan geen enkele wijziging worden opgeslagen.
- Alleen een account met de rol `admin` komt door de beheerderslogin.

## 2. Technisch ontwerp

### 2.1 Architectuur

```mermaid
flowchart TB
  subgraph Browser
    HTML[index.html / login.html / admin.html]
    APP[src/app.js<br/>state en events]
    VIEWS[src/views.js<br/>schermen en helpers]
    MODEL[src/model.js<br/>constanten, tijd, opslag, ranking, datalaag]
    PAGES[src/pages.js<br/>login, beheerderslogin en beheer]
    NEO[src/neocity/index.js<br/>React + Three.js + GSAP]
  end

  HTML --> APP
  APP --> VIEWS
  APP --> MODEL
  PAGES --> MODEL
  VIEWS --> NEO
  APP -->|fetch /api| EXPRESS
  PAGES -->|fetch /api| EXPRESS

  subgraph Server
    EXPRESS[server/index.js<br/>Express 5]
    ROUTES[server/routes.js<br/>API, middleware en auth-hulpfuncties]
    REPO[server/repositories.js<br/>queries, projectie en rapportage]
    DB[server/db.js<br/>instellingen, verbindingen en schema]
  end

  EXPRESS --> ROUTES
  ROUTES --> REPO
  REPO --> MYSQL[(MySQL 8.4)]
  REPO --> MONGO[(MongoDB 7)]
```

### 2.2 Frontendstructuur

| Bestand | Verantwoordelijkheid |
| --- | --- |
| `src/model/` + `src/model.js` | Constanten, tijd, Arduino, klimstaat, voorbeelddata, ranking, competities en alle `fetch`-aanroepen, verdeeld over 3 bestanden |
| `src/app.js` | State, renderen, tabs, formulieren, timer, toetsenbord en Arduino |
| `src/views/` + `src/views.js` | Alle schermen en gedeelde hulpfuncties, verdeeld over 4 bestanden (schermen, routes, sessies, beheer) |
| `src/pages.js` | Login, beheerderslogin en het beheerdashboard |
| `src/neocity/index.js` | React-componenten, Three.js-scene en GSAP-animaties |
| `css/style.css` | Styling van de hoofdapp |
| `scss/neocity.scss` → `css/neocity.css` | Styling van NeoCity, gecompileerd met Sass |

De hoofdapp gebruikt bewust geen framework: de schermen zijn HTML-templates die
met `innerHTML` worden gerenderd. NeoCity gebruikt React 18 met `htm`, zodat er
geen JSX-buildstap nodig is.

### 2.3 API-eindpunten

| Methode | Pad | Doel | Toegang |
| --- | --- | --- | --- |
| `GET` | `/api/gezondheid` | Healthcheck | Publiek |
| `POST` | `/api/auth/registreer` | Account aanmaken | Publiek |
| `POST` | `/api/auth/login` | Inloggen | Publiek |
| `POST` | `/api/auth/admin-login` | Beheerder inloggen | Publiek |
| `POST` | `/api/auth/uitloggen` | Uitloggen | Sessie |
| `GET` | `/api/auth/mij` | Huidige gebruiker | Sessie |
| `PUT` | `/api/auth/wachtwoord` | Eigen wachtwoord wijzigen | Sessie |
| `GET` | `/api/staat` | Klimstaat ophalen | Sessie |
| `PUT` | `/api/staat` | Klimstaat opslaan | Sessie |
| `DELETE` | `/api/staat` | Klimstaat wissen | Sessie |
| `GET` | `/api/data/:soort` | Een collectie ophalen | Sessie |
| `POST` | `/api/data/:soort` | Een item toevoegen | Sessie |
| `GET` | `/api/data/:soort/:id` | Eén item ophalen | Sessie |
| `PUT` | `/api/data/:soort/:id` | Een item wijzigen | Sessie |
| `DELETE` | `/api/data/:soort/:id` | Een item verwijderen | Sessie |
| `GET` | `/api/admin/overzicht` | Accounts, sessies en cijfers | Admin |
| `GET` | `/api/admin/rapport` | Relationeel rapport | Admin |
| `POST` | `/api/admin/gebruikers/:id/uitloggen` | Sessies beëindigen | Admin |

De collecties voor `/api/data` zijn `klimmers`, `klimmen`, `pogingen`,
`uitdagingen` en `competities`.

### 2.4 Datasplitsing: MySQL en MongoDB

De app gebruikt twee databases met een duidelijke taakverdeling.

| Onderdeel | Database | Waarom |
| --- | --- | --- |
| Accounts, sessies en de genormaliseerde boulderadministratie | **MySQL** | Vaste structuur met unieke gebruikersnamen, rollen, routes, pogingen en competities. Dat vraagt om kolommen, constraints, foreign keys en koppeltabellen. |
| De volledige klimstaat per gebruiker | **MongoDB** | De app leest en schrijft de hele staat in één keer. Dat past bij één document per gebruiker, zonder joins. |

MongoDB is de snelle kopie waarmee de app werkt. MySQL is de genormaliseerde
rapportage. Bij elke opslag van de klimstaat worden de MySQL-tabellen bijgewerkt
met upserts en soft deletes.

### 2.5 MySQL-schema

| Tabel | Doel | Belangrijkste sleutels |
| --- | --- | --- |
| `gebruikers` | Accounts met rol | `id` PK, `gebruikersnaam` uniek |
| `sessies` | Actieve logins | `token` PK, `gebruiker_id` FK |
| `locaties` | Boulderhallen | `id` PK, `naam` uniek |
| `circuits` | Kleuren en moeilijkheidsgraden | `id` PK |
| `klimmers` | Klimmers per gebruiker | PK (`gebruiker_id`, `id`), FK naar `circuits` |
| `routes` | Routes per locatie en circuit | PK (`gebruiker_id`, `id`), FK naar `locaties` en `circuits` |
| `pogingen` | Geklokte tijden | PK (`gebruiker_id`, `id`), FK naar `klimmers` en `routes` |
| `uitdagingen` | Uitdagingen per route | PK (`gebruiker_id`, `id`), FK naar `routes` |
| `competities` | Competities | PK (`gebruiker_id`, `id`) |
| `competitie_routes` | Veel-op-veel competitie–route | Samengestelde PK |
| `competitie_deelnemers` | Veel-op-veel competitie–klimmer | Samengestelde PK |

Alle tabellen hebben `deleted_yn`, `created_at` en `updated_at`. Verwijderen
gebeurt soft via `deleted_yn`; de rapportagequeries filteren daarop. De
datatypes zijn passend gekozen: `INT UNSIGNED`, `VARCHAR`, `DATE`, `DATETIME`,
`ENUM`, `TINYINT(1)` en `CHAR(7)` voor kleuren.

### 2.6 ERD

```mermaid
erDiagram
    GEBRUIKERS ||--o{ SESSIES : heeft
    GEBRUIKERS ||--o{ KLIMERS : beheert
    GEBRUIKERS ||--o{ ROUTES : beheert
    LOCATIES ||--o{ ROUTES : bevat
    CIRCUITS ||--o{ ROUTES : categoriseert
    CIRCUITS ||--o{ KLIMERS : niveau
    KLIMERS ||--o{ POGINGEN : doet
    ROUTES ||--o{ POGINGEN : heeft
    ROUTES ||--o{ UITDAGINGEN : uitdaging
    GEBRUIKERS ||--o{ COMPETITIES : beheert
    COMPETITIES ||--o{ COMPETITIE_ROUTES : bevat
    ROUTES ||--o{ COMPETITIE_ROUTES : hoort_bij
    COMPETITIES ||--o{ COMPETITIE_DEELNEMERS : heeft
    KLIMERS ||--o{ COMPETITIE_DEELNEMERS : doet_mee
```

### 2.7 Projectie en rapportage

`PUT /api/staat` schrijft eerst het document naar MongoDB. Daarna roept de route
`projecteerStaat()` aan. Die functie:

1. opent een MySQL-transactie;
2. upsert klimmers, routes, pogingen, uitdagingen en competities;
3. werkt de koppeltabellen bij;
4. zet rijen die niet meer in de staat staan op `deleted_yn = 1`;
5. commit of rollback.

In `server/repositories.js` staan vier rapportagequery's:

1. **Ranglijst per locatie** — JOIN over `pogingen`, `routes`, `locaties` en
   `klimmers`, met `GROUP BY` en `HAVING COUNT(*) >= 2`.
2. **Drukste routes** — `LEFT JOIN` met een subquery in `HAVING` die het
   gemiddelde aantal pogingen per route berekent.
3. **Competitieoverzicht** — JOIN over `competities`, `competitie_deelnemers`,
   `competitie_routes` en `pogingen`, met `GROUP BY` en `HAVING`.
4. **Topklimmer per locatie** — een gecorreleerde subquery met
   `ORDER BY COUNT(*) DESC LIMIT 1`.

### 2.8 Beveiliging

- Wachtwoorden worden gehasht met **scrypt** en een unieke salt per wachtwoord.
- Na inloggen krijgt de browser een **httpOnly-sessiecookie** met
  `SameSite=lax`. De server controleert de cookie bij elk API-verzoek tegen de
  `sessies`-tabel.
- `vereisLogin` blokkeert `/api/staat` en `/api/data`. `vereisAdmin` blokkeert
  `/api/admin`.
- De server serveert alleen `css`, `src` en de HTML-pagina's. Servercode en
  `.env` zijn niet via de browser bereikbaar.
- De sessiemiddleware draait alleen op API-routes en pagina-routes, niet op
  statische bestanden. Zo kost een CSS- of JS-request geen databasequery.
- Alle invoer wordt aan de serverkant gevalideerd. Dezelfde validatiefuncties
  worden in de browser gebruikt.

### 2.9 Validatie en foutafhandeling

- `src/model.js` controleert namen, circuits, routes, tijden, datums,
  uitdagingen en competities.
- `valideerStaat()` in `server/routes.js` controleert de vorm van de klimstaat:
  lijsten, `locatieId`, `volgendeId`, `lopendeTimer` en de id's van items.
- Fouten worden met een duidelijke Nederlandse melding en de juiste HTTP-status
  teruggegeven (400, 401, 403, 404, 405 of 409).
- De UI toont succes- en foutmeldingen en vraagt om bevestiging bij verwijderen.

### 2.10 NeoCity

NeoCity is een aparte module die alleen in de browser wordt geladen via een
dynamische `import()`. De module bestaat uit:

- `NeoCityApp` — houdt locatie, circuit en geselecteerde route bij;
- `LocatieKiezer` en `CircuitLegenda` — filters;
- `Scene3D` — Three.js-scene met vloer, wand, licht, schaduw en boulders;
- `RouteLijst` en `InfoPane` — de routelijst en details.

GSAP verzorgt de camera-intro, de rustige camerabeweging, zwevende boulders en de
selectie-animatie. Bij het verlaten van de tab wordt de React-root ge-unmount en
ruimt `dispose()` de Three.js-scene op. Als de CDN niet bereikbaar is, toont de
container een duidelijke foutmelding; de rest van de app blijft werken.

Dezelfde routes zijn ook beschikbaar op de **Kaart**-tab: een schematische
2D-plattegrond van de hal, gegroepeerd per wand. De routetags hebben de
circuitkleur en tonen de graad; een klik zet de route in de timer. De filterbalk
werkt op zowel de Kaart als de Routes-tab.

### 2.11 Teststrategie

`npm test` draait **50 tests** met `node --test`:

| Bestand | Dekking |
| --- | --- |
| `test/store.test.mjs` | Klimmers, routes en pogingen |
| `test/ranking.test.mjs` | Ranglijst, records en statistieken |
| `test/timing.test.mjs` | Tijdnotatie, timer en dubbelklikdetectie |
| `test/app.test.mjs` | Alle schermen renderen en een klimmer toevoegen |
| `test/admin.test.mjs` | Samenvattingen voor de beheeromgeving |
| `test/edit.test.mjs` | Aanpassen en locatiefilters |
| `test/auth.test.mjs` | Wachtwoordhashes, tokens en accountvalidatie |

Daarnaast zijn scenario-tests en gebruikerstests uitgevoerd. De geteste browsers
zijn Chrome 131, Edge 131, Firefox 133 en Safari 18; de devices zijn een
Windows-laptop, MacBook, iPad Air en een Android-telefoon (Pixel 7). De app is
lokaal met Docker en met een MongoDB Atlas-cluster getest.

### 2.12 Ontwerpkeuzes

| Keuze | Alternatief | Onderbouwing |
| --- | --- | --- |
| MongoDB voor de klimstaat | Alles in MySQL | De app leest en schrijft de hele staat in één keer; dat past bij een document. |
| MySQL voor rapportage | Alleen MongoDB | Relationele rapportage met JOIN, GROUP BY, HAVING en subquery's vraagt om een genormaliseerd schema. |
| Geen framework voor de hoofdapp | React/Vue voor alles | Houdt de app klein en zonder buildstap; NeoCity gebruikt React alleen waar 3D-state nodig is. |
| `htm` in plaats van JSX | Babel/Vite | Geen buildstap nodig voor NeoCity. |
| Web Serial als progressive enhancement | Native app | Werkt in Chrome/Edge; handmatige invoer blijft altijd beschikbaar. |
| Projectie na elke opslag | Rapporteren vanuit MongoDB | MySQL blijft actueel zonder de gebruiker te laten wachten op complexe queries. |

## 3. Verwijzingen

- [`projectplan.md`](projectplan.md) — achtergrond, eisen, planning en risico's.
- [`prototype.md`](prototype.md) — wireframes van alle schermen.
- [`README.md`](../README.md) — installatie, gebruik en bestandsstructuur.
