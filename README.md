# King of the Court

Applicatie voor het King of the Court-padeltoernooi van Padel Kingz (project 2026#002). De app ondersteunt de hele organisatie: van inschrijving tot finale.

## Wat doet de app

- Inloggen met een eigen account. In de topbalk staat wie je bent en met welke rol.
- Inschrijven van maximaal 48 deelnemers en 2 reservespelers (naam, leeftijd, geslacht en speelniveau).
- Automatische loting: twee groepen van 24, gebalanceerd op speelniveau en zoveel mogelijk gemengd op leeftijd en geslacht.
- Per ronde spelen 24 spelers tegelijk op 6 banen, met wedstrijden van 20 minuten.
- Na elke wedstrijd schuift de winnaar een baan op en de verliezer een baan terug. Op de nieuwe baan wisselen de spelers van medespeler.
- Per speler is te zien wanneer, op welke baan en met wie wordt gespeeld, plus de uitslagen.
- Uitslagen en klassement per groep, met een overzicht van alle gespeelde wedstrijden.
- Finale: de winnaars van baan 1 van groep A en groep B spelen om de titel King of the Court.

## Snel starten

De applicatie gebruikt twee databases. Start die eerst met Docker:

```
npm run db:start
```

Dat start MySQL (poort 3306) en MongoDB (poort 27017). Daarna start je de app:

```
npm start
```

Open daarna http://localhost:8080. Je komt eerst op de inlogpagina. Log in met het standaard beheerdersaccount `admin` / `admin12345`, of maak een eigen account aan. Op het scherm Deelnemers staat een knop om snel 48 demo-spelers toe te voegen, zodat je de loting direct kunt uitproberen.

Stoppen: `Ctrl+C` voor de app en `npm run db:stop` voor de databases.

## Beheeromgeving

Het beheer zit achter een eigen login, los van de spelerslogin:

| Pagina | Wie |
| --- | --- |
| `login.html` | Iedereen, om in te loggen of een spelersaccount te maken |
| `admin-login.html` | Alleen de beheerder |
| `admin.html` | Alleen de beheerder |

Alleen accounts met de rol `admin` in MySQL komen door de beheerderslogin. Nieuwe accounts die zich via de app registreren krijgen altijd de rol `speler`, dus er kan niet per ongeluk een tweede beheerder ontstaan.

Op `admin.html` staat:

- het aantal accounts, beheerders, actieve sessies en toernooien;
- per account de rol, het aantal actieve sessies en de stand van het toernooi (spelers, gespeelde wedstrijden, finale);
- een knop om iemands sessies te beëindigen;
- een formulier om je eigen beheerderswachtwoord te wijzigen.

De beheerder komt uit `.env` (`SEED_ADMIN_NAAM` en `SEED_ADMIN_WACHTWOORD`) en wordt alleen aangemaakt als het account nog niet bestaat. Wil je een andere naam of wachtwoord? Kopieer `.env.example` naar `.env` en pas de waarden aan. Op een bestaande installatie wijzig je het wachtwoord via `admin.html`.

## Tests

```
npm test
```

De tests dekken de inschrijving, de loting, de baanrotatie, het klassement, de finale en het renderen van alle schermen.

## Projectstructuur

```
index.html              startpagina (na inloggen)
login.html              inlog- en registratiepagina
admin.html              beheeromgeving (alleen voor de beheerder)
admin-login.html        aparte beheerderslogin
css/style.css           styling
js/config.js            constanten en labels
js/store.js             spelers, validatie en lokale opslag
js/loting.js            groepen, teams en baanindeling
js/competitie.js        rondes, baanrotatie, uitslagen, klassement en finale
js/app.js               interface en events
js/api.js               communicatie met de server
js/login.js             inlogformulier
js/admin.js             beheeroverzicht
js/admin-login.js       beheerderslogin
server/index.js         Express-server
server/db/              verbindingen met MySQL en MongoDB
server/repositories/    queries per database
server/routes/          auth-, toernooi- en beheer-eindpunten
server/middleware/      sessiecontrole
server/lib/             wachtwoordhashes, tokens en validatie
test/                   geautomatiseerde tests
docs/                   projectplan, ontwerp, prototype, logboek en evaluatie
docker-compose.yml      MySQL en MongoDB
```

## Datasplitsing: MySQL en MongoDB

De applicatie heeft twee soorten gegevens die heel verschillend zijn. Daarom is de opslag bewust gesplitst.

| Onderdeel | Database | Waarom |
| --- | --- | --- |
| Login, accounts en sessies | **MySQL** (relationeel) | Vaste structuur met unieke gebruikersnamen, rollen en sessies die aan een gebruiker hangen. Dat vraagt om kolommen, constraints en foreign keys. |
| Spelers, loting, wedstrijden en uitslagen | **MongoDB** (document) | Diep geneste gegevens die per ronde veranderen. Een hele toernooistand is één document dat in één keer gelezen en geschreven wordt. |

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

### MongoDB: `kotc.toernooien`

Eén document per gebruiker, met daarin de hele toernooistand:

```
{
  eigenaarId,
  spelers: [ { id, naam, leeftijd, geslacht, niveau } ],
  toernooi: {
    groepen: { A: [id], B: [id] },
    wedstrijden: [ { id, groep, ronde, baan, teamA: [id, id], teamB: [id, id], scoreA, scoreB } ],
    finale: { teamA, teamB, scoreA, scoreB }
  },
  volgendeId,
  bijgewerktOp
}
```

De lijst met wedstrijden is diep genest en groeit per ronde. In een relationele database zou dat een extra tabel met een join per wedstrijd opleveren, terwijl de app altijd de hele stand in één keer nodig heeft. Daarom staat dit deel in MongoDB.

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

De frontend is een statische webapp zonder buildstap. De server is een kleine Express-app die de bestanden serveert en de API aanbiedt. De kernlogica in `js/store.js`, `js/loting.js` en `js/competitie.js` is nog steeds losgekoppeld van de interface, zodat dezelfde code in de browser en in Node getest kan worden.

De browser krijgt na het inloggen een httpOnly-sessiecookie. De server controleert die cookie bij elk verzoek tegen de `sessies`-tabel in MySQL. De toernooigegevens worden via de API uit MongoDB geladen en na elke wijziging teruggeschreven. `localStorage` blijft in gebruik als lokale cache, zodat de app blijft werken als de server even wegvalt.

De server deelt alleen de mappen `css` en `js`. De servercode en het `.env`-bestand zijn niet via de browser bereikbaar.