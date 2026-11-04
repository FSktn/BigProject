# Boulder Kingz

Klimapp voor boulderhal Boulder Kingz in regio Gooi. Je houdt per klimmer bij welke routes zijn geklommen, hoe lang ze erover deden en wie bovenaan de ranglijst staat.

## Wat doet de app

- Inloggen met een eigen account. In de topbalk staat wie je bent en met welke rol.
- Zes circuits met een eigen kleur en moeilijkheidsgraad, van groen (3–4) tot zwart (7A–7C).
- Routes toevoegen met een naam, graad, kleur, wand en setter.
- Een timer per poging, met handmatige invoer, de spatiebalk of een Arduino-knop.
- Persoonlijke records en de snelste tijd per route.
- Een ranglijst op punten per unieke route, met een filter per circuit.
- Uitdagingen, zoals de slab van de week: de snelste tijd of de meeste toppen binnen een periode.
- Competities waarin klimmers zich aanmelden en punten verzamelen.

## Snel starten

De applicatie gebruikt twee databases. Start die eerst met Docker:

```
npm run db:start
```

Dat start MySQL (poort 3306) en MongoDB (poort 27017). Daarna start je de app:

```
npm start
```

Open daarna http://localhost:8080. Je komt eerst op de inlogpagina. Log in met het standaard beheerdersaccount `admin` / `admin12345`, of maak een eigen account aan. Op het scherm Vandaag staat een knop om voorbeelddata te laden, zodat je de ranglijst en de uitdagingen meteen kunt bekijken.

Stoppen: `Ctrl+C` voor de app en `npm run db:stop` voor de databases.

## Beheeromgeving

Het beheer zit achter een eigen login, los van de spelerslogin:

| Pagina | Wie |
| --- | --- |
| `login.html` | Iedereen, om in te loggen of een account te maken |
| `admin-login.html` | Alleen de beheerder |
| `admin.html` | Alleen de beheerder |

Alleen accounts met de rol `admin` in MySQL komen door de beheerderslogin. Nieuwe accounts die zich via de app registreren krijgen altijd de rol `speler`, dus er kan niet per ongeluk een tweede beheerder ontstaan.

Op `admin.html` staat:

- het aantal accounts, beheerders, actieve sessies, klimmers en pogingen;
- per account de rol, het aantal actieve sessies en de bouldergegevens (klimmers, routes, pogingen);
- een knop om iemands sessies te beëindigen;
- een formulier om je eigen beheerderswachtwoord te wijzigen.

De beheerder komt uit `.env` (`SEED_ADMIN_NAAM` en `SEED_ADMIN_WACHTWOORD`) en wordt alleen aangemaakt als het account nog niet bestaat. Wil je een andere naam of wachtwoord? Kopieer `.env.example` naar `.env` en pas de waarden aan. Op een bestaande installatie wijzig je het wachtwoord via `admin.html`.

## Tests

```
npm test
```

De tests dekken de opslag van klimmers, routes en pogingen, de tijdnotatie en de timer, de ranglijst en de records, de beheerfuncties en het renderen van alle schermen.

## Projectstructuur

```
index.html              startpagina (na inloggen)
login.html              inlog- en registratiepagina
admin.html              beheeromgeving (alleen voor de beheerder)
admin-login.html        aparte beheerderslogin
css/style.css           styling
src/config.js           constanten, circuits en datumnotatie
src/store.js            klimmers, routes, pogingen, uitdagingen en opslag
src/ranking.js          records, ranglijst en uitdagingstanden
src/timing.js           timer en tijdnotatie
src/serial.js           koppeling met de Arduino-knop
src/app.js              interface en events
src/api.js              communicatie met de server
src/login.js            inlogformulier
src/admin.js            beheeroverzicht
src/admin-login.js      beheerderslogin
server/index.js         Express-server
server/db/              verbindingen met MySQL en MongoDB
server/repositories/    queries per database
server/routes/          auth-, staat- en beheer-eindpunten
server/middleware/      sessiecontrole
server/lib/             wachtwoordhashes, tokens en validatie
test/                   geautomatiseerde tests
docs/                   projectdocumentatie
docker-compose.yml      MySQL en MongoDB
```

## Datasplitsing: MySQL en MongoDB

De applicatie heeft twee soorten gegevens die heel verschillend zijn. Daarom is de opslag bewust gesplitst.

| Onderdeel | Database | Waarom |
| --- | --- | --- |
| Login, accounts en sessies | **MySQL** (relationeel) | Vaste structuur met unieke gebruikersnamen, rollen en sessies die aan een gebruiker hangen. Dat vraagt om kolommen, constraints en foreign keys. |
| Klimmers, routes, pogingen en uitdagingen | **MongoDB** (document) | Lijsten die bij één gebruiker horen en altijd in hun geheel gelezen en geschreven worden. Een hele klimstaat is één document, zonder joins over meerdere tabellen. |

### MySQL: `kotc_auth`

```
gebruikers                        sessies
----------------------------      ----------------------------
id              PK                token             PK
gebruikersnaam  UNIQUE            gebruiker_id      FK -> gebruikers.id
wachtwoord_hash                   verloopt_op
rol             admin | speler    aangemaakt_op
aangemaakt_op
```

De foreign key met `ON DELETE CASCADE` zorgt ervoor dat sessies automatisch verdwijnen als een account wordt verwijderd. Wachtwoorden worden opgeslagen als scrypt-hash met een eigen salt per wachtwoord.

### MongoDB: `kotc.staten`

Eén document per gebruiker, met daarin de hele klimstaat:

```
{
  eigenaarId,
  klimmers:  [ { id, naam, circuitId, sinds } ],
  klimmen:   [ { id, naam, graad, circuitId, wand, setter, vanDeMaand } ],
  pogingen:  [ { id, klimmerId, klimId, tijdMs, bron, datum } ],
  uitdagingen: [ { id, titel, klimId, type, start, eind } ],
  competities: [ { id, naam, start, eind, deelnemers, klimIds } ],
  lopendeTimer,
  volgendeId,
  bijgewerktOp
}
```

De pogingen verwijzen met `klimmerId` en `klimId` naar de lijsten in hetzelfde document. Omdat de app altijd de hele staat in één keer nodig heeft, is dit één document in plaats van vier tabellen met joins.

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
| PUT | `/api/staat` | MongoDB |
| DELETE | `/api/staat` | MongoDB |
| GET | `/api/admin/overzicht` | MySQL + MongoDB |
| POST | `/api/admin/gebruikers/:id/uitloggen` | MySQL |

## Documentatie

- [Projectplan](docs/projectplan.md)
- [Functioneel en technisch ontwerp](docs/ontwerp.md)
- [Prototype met wireframes](docs/prototype.md)
- [Logboek](docs/logboek.md)
- [Evaluatieverslag](docs/evaluatie.md)

## Techniek

De frontend is een statische webapp zonder buildstap. De server is een kleine Express-app die de bestanden serveert en de API aanbiedt. De kernlogica in `src/store.js`, `src/ranking.js` en `src/timing.js` is losgekoppeld van de interface, zodat dezelfde code in de browser en in Node getest kan worden.

De browser krijgt na het inloggen een httpOnly-sessiecookie. De server controleert die cookie bij elk verzoek tegen de `sessies`-tabel in MySQL. De klimgegevens worden via de API uit MongoDB geladen en na elke wijziging teruggeschreven. `localStorage` blijft in gebruik als lokale cache, zodat de app blijft werken als de server even wegvalt.

De server deelt alleen de mappen `css` en `js`. De servercode en het `.env`-bestand zijn niet via de browser bereikbaar.