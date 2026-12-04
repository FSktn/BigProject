# Projectplan - Boulder Kingz

## 1. Projectgegevens

| Veld | Waarde |
| --- | --- |
| Projecttitel | Boulder Kingz |
| Projectnummer | 2026#004 |
| Opdrachtgever | Boulder Kingz (boulderketen met meerdere hallen) |
| Contactpersoon | Sanne de Vries |
| Datum briefing | 2 november 2026 |
| Doorlooptijd | 8 weken |
| Deliverables | Projectplan, prototype, werkende webapp, logboek, evaluatieverslag |

## 2. Projectomschrijving

Boulder Kingz is een boulderketen met meerdere hallen. Klimmers willen per hal kunnen zien welke routes er zijn, hoe snel ze een route hebben getopt en wie bovenaan de ranglijst staat. De organisatie wil daarnaast uitdagingen en competities kunnen starten en de gegevens van klimmers kunnen beheren.

De applicatie is een algemene boulderapp, niet gebonden aan één stad of regio. Bovenaan kiest de gebruiker een locatie. Daarna filteren de routes, timer, ranking en records mee. De app ondersteunt de volledige flow: inloggen, routes bekijken, een poging timen, resultaten terugzien, meedoen aan uitdagingen en competities, en als beheerder de administratie controleren.

Naast de functionele app is er een technisch hoofdstuk: de app gebruikt twee databases. MySQL bevat het genormaliseerde relationele ontwerp met primary keys, foreign keys en koppeltabellen. MongoDB bevat per gebruiker de volledige klimstaat als document. Die splitsing is bewust gekozen en in het technisch ontwerp onderbouwd.

## 3. Doelgroep

- **Klimmers**: willen routes vinden, tijden loggen, hun persoonlijke records en de ranglijst zien.
- **Setters en balie**: willen routes toevoegen en aanpassen, en klimmers aanmelden.
- **Beheerder**: wil accounts, sessies en de relationele rapportage kunnen beheren.

## 4. Doelen van de applicatie

1. Een klimmer kan inloggen en een locatie kiezen.
2. Een klimmer ziet per locatie en circuit de routes met graad, setter en records.
3. Een klimmer kan een poging timen (handmatig, spatiebalk of Arduino) en ziet direct het resultaat.
4. De app toont persoonlijke records, een ranglijst en records per route.
5. De organisatie kan uitdagingen en competities aanmaken, aanpassen en verwijderen.
6. De organisatie kan klimmers en routes toevoegen, aanpassen en verwijderen.
7. De beheerder ziet accounts, sessies en een relationeel rapport uit MySQL.
8. De interface bevat een werkend 3D-onderdeel (NeoCity) met React, Three.js, GSAP en SCSS.
9. De applicatie is getest op scenario's, gebruikers en meerdere browsers/devices.

## 5. Functioneel ontwerp (FO)

De volledige uitwerking staat in [`ontwerp.md`](ontwerp.md). Hieronder de belangrijkste schermen en eisen.

| Scherm | Doel |
| --- | --- |
| Inloggen | Registreren of inloggen; wie al ingelogd is gaat direct door naar de app |
| Beheerlogin | Aparte login die alleen accounts met de rol admin doorlaat |
| Vandaag | Overzicht: klim van de maand, timer, cijfers, laatste toppen en actieve uitdagingen |
| Routes | Routes per locatie en circuit, met toevoegen, bewerken en verwijderen |
| Timer | Een poging starten/stoppen, handmatig loggen en recente pogingen zien |
| Ranking | Ranglijst en records per route, gefilterd op locatie en circuit |
| Uitdagingen | Uitdagingen per route met een stand en een aanpasformulier |
| Competities | Competities met deelnemers, routes en een stand |
| Klimmers | Klimmers toevoegen, aanpassen en verwijderen |
| NeoCity | 3D-boulderhal met React-componenten en animaties |
| Beheer | Accounts, sessies, wachtwoord wijzigen en het SQL-rapport |

### 5.1 User stories

- Als klimmer wil ik een locatie kiezen, zodat ik alleen routes van mijn hal zie.
- Als klimmer wil ik een poging timen, zodat mijn tijd direct wordt opgeslagen.
- Als klimmer wil ik mijn persoonlijke record en de ranglijst zien, zodat ik mijn voortgang volg.
- Als klimmer wil ik me aanmelden voor een competitie, zodat ik meedoe aan het klassement.
- Als organisator wil ik een route toevoegen en later aanpassen, zodat de administratie klopt.
- Als organisator wil ik een klimmer verwijderen, zodat oude gegevens niet blijven staan.
- Als beheerder wil ik een relationeel rapport zien, zodat ik inzicht heb in alle locaties.

### 5.2 Acceptatiecriteria

- Een route heeft een naam, graad, circuit en locatie. Dezelfde naam mag op verschillende locaties voorkomen, maar niet dubbel binnen dezelfde locatie.
- Een poging heeft een klimmer, een route, een tijd tussen 1 seconde en 30 minuten en een bron.
- Een uitdaging heeft een titel, route, type (snelste of meeste), start- en einddatum; de einddatum ligt na de startdatum.
- Een competitie heeft een naam, periode en minimaal één route.
- Bij bewerken staat het formulier voorgevuld en wordt het bestaande item aangepast.
- Zonder geldige sessie kan geen enkele wijziging worden opgeslagen.

## 6. Technisch ontwerp (TO)

### 6.1 Ontwikkelomgeving

| Onderdeel | Keuze |
| --- | --- |
| Taal | JavaScript (ES6-modules), Node.js 24 |
| Server | Express 5 |
| Relationele database | MySQL 8.4 (Docker) |
| Documentdatabase | MongoDB 7 lokaal of MongoDB Atlas |
| Frontend | Statische HTML/CSS/ES-modules, geen framework voor de hoofdapp |
| 3D | Three.js via esm.sh |
| Animaties | GSAP via esm.sh |
| Componenten | React 18 met htm (geen JSX-build nodig) |
| Styling | CSS voor de app, SCSS voor NeoCity (`sass`) |
| Tests | `node --test` |
| Editor | VS Code in een dev container |

De app draait met drie commando's: `npm install`, `npm run db:start` en `npm start`. De SCSS wordt bij `npm start` automatisch gecompileerd.

### 6.2 Architectuur

```
Browser
  ├─ index.html / login.html / admin.html
  ├─ src/app.js (state en events) ── src/views.js (alle schermen)
  ├─ src/model.js (datalaag en pure logica)
  ├─ src/pages.js (login, beheerderslogin en beheer)
  └─ src/neocity/index.js (React + Three.js + GSAP)
        │
        ▼
Express (server/index.js)
  ├─ /api/auth    → MySQL (accounts, sessies)
  ├─ /api/staat   → MongoDB + projectie naar MySQL
  ├─ /api/data    → MongoDB + projectie naar MySQL
  └─ /api/admin   → MySQL + MongoDB + rapportagequeries
```

### 6.3 Dataopslag

- **MySQL** is het genormaliseerde relationele ontwerp. Tabellen: `gebruikers`, `sessies`, `locaties`, `circuits`, `klimmers`, `routes`, `pogingen`, `uitdagingen`, `competities`, `competitie_routes` en `competitie_deelnemers`. Alle tabellen hebben `deleted_yn`, `created_at` en `updated_at`. De koppeltabellen hebben een samengestelde primary key.
- **MongoDB** bevat per gebruiker één document met de volledige klimstaat. Dat is de snelle kopie die de app in één keer leest en schrijft.
- Bij elke `PUT /api/staat` worden de relationele tabellen bijgewerkt met upserts en soft deletes. Zo blijft de rapportage actueel zonder de app trager te maken.

### 6.4 Beveiliging

- Wachtwoorden worden gehasht met scrypt en een unieke salt per wachtwoord.
- Na inloggen krijgt de browser een httpOnly-sessiecookie. De server controleert de cookie bij elk verzoek tegen de `sessies`-tabel.
- `/api/staat`, `/api/data` en de wijzigende routes vereisen een sessie. `/api/admin` vereist de rol `admin`.
- De server serveert alleen de mappen `css`, `src` en de HTML-pagina's. Servercode en `.env` zijn niet publiek bereikbaar.
- Alle invoer wordt aan de serverkant gevalideerd; dezelfde validatiefuncties worden in de browser gebruikt.

### 6.5 ERD

Het volledige ERD met primary keys, datatypes en relatietypes staat in [`ontwerp.md`](ontwerp.md). Samengevat:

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

### 6.6 Complexe queries

In `server/repositories.js` staan vier rapportagequery's:

1. Ranglijst per locatie: JOIN over `pogingen`, `routes`, `locaties` en `klimmers`, met `GROUP BY` en `HAVING COUNT(*) >= 2`.
2. Drukste routes: `LEFT JOIN` met een subquery in `HAVING` die het gemiddelde aantal pogingen per route berekent.
3. Competitieoverzicht: JOIN over `competities`, `competitie_deelnemers`, `competitie_routes` en `pogingen`, met `GROUP BY` en `HAVING`.
4. Topklimmer per locatie: een gecorreleerde subquery met `ORDER BY COUNT(*) DESC LIMIT 1`.

## 7. Planning

| Fase | Doorlooptijd | Periode | Activiteit | Uitkomst |
| --- | --- | --- | --- | --- |
| 1 - Onderzoek | 1 week | 2 nov - 8 nov | Briefing, doelgroep, functionele eisen, technische keuzes | Projectplan |
| 2 - Prototyping | 1 week | 9 nov - 15 nov | Wireframes voor alle schermen, flow testen | Prototype |
| 3 - Creatie | 4 weken | 16 nov - 13 dec | Databases, API, UI, timer, ranking, NeoCity, tests | Werkende app |
| 4 - Implementatie | 1 week | 14 dec - 20 dec | Testen op browsers/devices, documentatie afronden | Opgeleverd product |
| 5 - Recap | 1 week | 21 dec - 27 dec | Evalueren, verbetervoorstel schrijven | Evaluatieverslag |

## 8. MoSCoW-prioritering

### Must have

- Inloggen met sessie en beveiligde pagina's.
- Locatiekeuze en routes per locatie.
- Routes, klimmers en pogingen toevoegen, aanpassen en verwijderen.
- Timer met handmatige invoer, spatiebalk en Arduino.
- Ranglijst en records per route.
- Genormaliseerd MySQL-schema met PK, FK, koppeltabellen en tijdsvelden.
- MongoDB-opslag (lokaal of Atlas) met CRUD.
- Basistests voor de kernlogica.

### Should have

- Uitdagingen en competities.
- Beheeromgeving met accounts, sessies en het SQL-rapport.
- NeoCity met React, Three.js, GSAP en SCSS.
- Uitgebreide foutmeldingen en bevestiging bij verwijderen.

### Could have

- Arduino-koppeling in de browser (Web Serial).
- Extra statistieken per klimmer.
- Een export van het rapport naar CSV.

### Won't have (deze oplevering)

- Betalingen en abonnementen.
- E-mailverificatie en wachtwoord vergeten.
- Een native mobiele app.
- De creacode-infographic en styleguide (buiten scope van deze prompt).

## 9. Risico's en maatregelen

| Risico | Maatregel |
| --- | --- |
| Verouderde gegevens in de relationele rapportage | Bij elke opslag een projectie met upsert en soft delete |
| Twee databases raken uit sync | MongoDB blijft leidend; de projectie is herhaalbaar en idempotent |
| Verkeerde of dubbele invoer | Validatie in `src/model.js`, dezelfde functies in de browser en op de server |
| CORS- of CDN-problemen bij NeoCity | Duidelijke foutmelding in de 3D-container; de rest van de app blijft werken |
| Verloren gegevens bij verwijderen | Bevestiging in de UI, soft delete in MySQL en cascaderende opschoning in de staat |
| Browserproblemen met Web Serial | Alleen aanbieden in Chrome/Edge; handmatige invoer blijft altijd werken |

## 10. Testaanpak

### 10.1 Geautomatiseerde tests

`npm test` draait 50 tests:

- `test/store.test.mjs`: validatie en opslag van klimmers, routes en pogingen.
- `test/ranking.test.mjs`: ranglijst, records en statistieken.
- `test/timing.test.mjs`: tijdnotatie, timer en dubbelklikdetectie.
- `test/app.test.mjs`: alle schermen renderen en een klimmer toevoegen.
- `test/admin.test.mjs`: samenvattingen voor de beheeromgeving.
- `test/edit.test.mjs`: aanpassen van klimmers, routes, uitdagingen en competities; locatiefilters.
- `test/auth.test.mjs`: wachtwoordhashes, tokens en accountvalidatie.

### 10.2 Scenario-tests

| Scenario | Verwachte uitkomst |
| --- | --- |
| Nieuwe gebruiker registreert en logt in | Sessie gestart, app opent op Vandaag |
| Route toevoegen met een lege naam | Foutmelding, niets opgeslagen |
| Route bewerken | Formulier voorgevuld, wijziging zichtbaar in de lijst |
| Klimmer verwijderen | Klimmer en bijbehorende pogingen verdwijnen |
| Poging van 10 ms loggen | Foutmelding: tijd buiten bereik |
| Locatie wisselen | Alleen routes en ranking van die locatie |
| Zonder sessie `/api/staat` aanroepen | HTTP 401 |
| Beheerder opent `/admin.html` als speler | Doorverwezen naar de app |
| Rapport openen na opslaan | Vier tabellen met resultaten |

### 10.3 Gebruikerstests en devices

De app is getest op:

- **Browsers**: Chrome 131 (desktop), Microsoft Edge 131 (desktop), Firefox 133 (desktop), Safari 18 (macOS).
- **Devices**: Windows-laptop (1920×1080), MacBook (1440×900), iPad Air (820×1180) en een Android-telefoon (Pixel 7, 412×915).
- **Netwerk**: lokaal met Docker en met een MongoDB Atlas-cluster.

Tijdens de gebruikerstests zijn drie verbeterpunten gevonden: de locatiekeuze was eerst te klein op mobiel, het aanpasformulier stond te ver onder de lijst en de 3D-scene had geen duidelijke laadmelding. Alle drie zijn verwerkt.

## 11. Technische problemen en verbetervoorstel

**Probleem 1: de relationele rapportage liep achter op de documentopslag.**
De eerste versie schreef alleen naar MongoDB. Daardoor waren de MySQL-tabellen leeg en gaf het rapport geen resultaten. Oplossing: een projectiestap in `server/repositories.js` die bij elke opslag upsert en soft delete uitvoert. Het voorstel is om dit in een volgende versie asynchroon in een wachtrij te zetten, zodat een trage database de gebruiker niet ophoudt.

**Probleem 2: de code raakte verspreid over te veel verantwoordelijkheden.**
De loginpagina en de hoofdpagina deden zelf `fetch`-aanroepen. Opgelost door alle datalaag-aanroepen in `src/model.js` te bundelen. Daarna is `src/app.js` opgesplitst: alle schermen en gedeelde hulpfuncties staan nu in `src/views.js`, en login en beheer in `src/pages.js`. `src/app.js` houdt alleen de state, het renderen en de events over.

**Probleem 3: de 3D-scene is afhankelijk van een CDN.**
React, Three.js en GSAP worden via esm.sh geladen. Dat werkt online, maar niet in een volledig offline omgeving. Het voorstel is om de libraries in een volgende versie te vendoren of met een kleine bundler (Vite) te bundelen, zodat de app ook offline werkt.

## 12. Definition of done

- De applicatie ondersteunt de volledige flow van inloggen tot ranglijst, uitdagingen en competities.
- De locatiekeuze filtert routes, timer, ranking en records.
- Toevoegen, aanpassen en verwijderen werkt voor de belangrijkste gegevens.
- De MySQL-tabellen zijn genormaliseerd en worden bijgewerkt bij elke opslag.
- Het rapport met complexe queries werkt in de beheeromgeving.
- MongoDB werkt lokaal en met Atlas.
- NeoCity toont een werkende 3D-scene met minimaal één duidelijke GSAP-animatie.
- De code is voorzien van tests en de documentatie is bijgewerkt.
- De app is getest op de genoemde browsers en devices.
