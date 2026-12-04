# Evaluatieverslag - Boulder Kingz

## Wat er is opgeleverd

De applicatie ondersteunt de volledige flow van een boulderketen met meerdere
hallen:

- inloggen en registreren, met een aparte beheerderslogin;
- een locatie kiezen die routes, timer, ranking en records filtert;
- routes, klimmers en pogingen toevoegen, aanpassen en verwijderen;
- een timer met handmatige invoer, de spatiebalk en een Arduino-knop via Web
  Serial;
- persoonlijke records, een ranglijst en records per route;
- uitdagingen en competities met een stand;
- een beheeromgeving met accounts, sessies, wachtwoordbeheer en een relationeel
  rapport uit MySQL;
- NeoCity: een interactieve 3D-boulderhal met React, Three.js en GSAP.
- een 2D-plattegrond (Kaart-tab) met dezelfde routes per wand.

De app gebruikt twee databases: MySQL voor de genormaliseerde administratie en
MongoDB voor de klimstaat per gebruiker. De projectie naar MySQL wordt bij elke
opslag bijgewerkt.

## Wat goed ging

- **Scheiding van verantwoordelijkheden**: de pure logica staat in
  `src/model.js`, de schermen in `src/views.js`, de state en events in
  `src/app.js`, login en beheer in `src/pages.js`. Daardoor kon dezelfde logica
  in de browser en in Node worden getest.
- **Tests**: de belangrijkste logica is afgedekt met 50 geautomatiseerde tests.
  De tests vonden regressies tijdens het samenvoegen en herstructureren van de
  code.
- **Datasplitsing**: MySQL en MongoDB vullen elkaar goed aan. De app werkt snel
  met één document per gebruiker, terwijl het rapport relationele queries kan
  gebruiken.
- **Validatie**: dezelfde controles gelden in de browser en op de server. Daardoor
  kunnen ongeldige tijden, datums en namen niet worden opgeslagen.
- **NeoCity**: de 3D-scene laat zien dat React, Three.js, GSAP en SCSS samen
  werken zonder de hoofdapp zwaarder te maken.
- **Kaart en NeoCity**: dezelfde routes zijn zowel in 3D als op een 2D-plattegrond te bekijken.
- **Beveiliging**: wachtwoorden zijn gehasht met scrypt, sessies verlopen en
  beheer vereist de rol `admin`.

## Wat beter kon

- De code stond in het begin verspreid over veel kleine bestanden. Dat maakte
  navigeren lastig. De code is later samengevoegd tot een kleinere, duidelijkere
  set bestanden.
- De documentatie liep achter: een deel beschreef nog het oude project. Dat is
  herschreven naar Boulder Kingz.
- De relationele rapportage liep eerst achter op MongoDB. Dat is opgelost met een
  projectiestap na elke opslag.
- Sommige formulieren werkten niet in de browser. Oorzaak: een verborgen
  `input name="id"` overschaduwt `form.id`. Opgelost met
  `form.getAttribute("id")`.
- Het beheeroverzicht gebruikte een kolom die het schema niet aanmaakt. Op een
  verse database gaf dat een fout. Opgelost door `created_at` te gebruiken.
- Oude staten konden dubbele id's krijgen als `volgendeId` ontbrak. Opgelost door
  altijd `max(opgegeven, hoogste id + 1)` te nemen.
- Oude competities zonder `klimIds` of `deelnemers` konden de ranking laten
  crashen. Opgelost met normalisatie en `?? []`-guards.
- De sessiemiddleware draaide ook op statische bestanden, wat onnodige
  databasequeries kostte. Nu draait die alleen op API- en pagina-routes.
- NeoCity liet de Three.js-scene doorlopen bij het verlaten van de tab. Nu wordt
  de React-root ge-unmount en wordt de scene opgeruimd.

## Datasplitsing: MySQL en MongoDB

De splitsing is bewust en pakt in de praktijk goed uit.

| Onderdeel | Database | Evaluatie |
| --- | --- | --- |
| Accounts, sessies, routes, pogingen en competities | MySQL | Het genormaliseerde schema met PK's, FK's en koppeltabellen maakt rapportage met JOIN, GROUP BY, HAVING en subquery's mogelijk. |
| De klimstaat per gebruiker | MongoDB | De app leest en schrijft de hele staat in één keer. Dat is snel en eenvoudig te serialiseren. |

De belangrijkste les is dat de twee databases niet vanzelf synchroon blijven. De
projectiestap is daarom essentieel. Die stap is herhaalbaar en idempotent, maar
kost tijd bij veel gegevens. Een wachtrij of achtergrondtaak is een logische
volgende verbetering.

## Testresultaten

### Geautomatiseerde tests

`npm test` draait **50 tests** en alle tests slagen:

- opslag en validatie van klimmers, routes en pogingen;
- ranglijst, records en statistieken;
- tijdnotatie, timer en dubbelklikdetectie;
- renderen van alle schermen en een klimmer toevoegen;
- beheersamenvattingen en accountvalidatie;
- aanpassen van gegevens en locatiefilters.

### Scenario-tests

| Scenario | Verwachte uitkomst | Resultaat |
| --- | --- | --- |
| Nieuwe gebruiker registreert en logt in | Sessie gestart, app opent op Vandaag | Geslaagd |
| Route met een lege naam toevoegen | Foutmelding, niets opgeslagen | Geslaagd |
| Route bewerken | Formulier voorgevuld, wijziging zichtbaar | Geslaagd |
| Klimmer verwijderen | Klimmer en pogingen verdwijnen | Geslaagd |
| Poging van 10 ms loggen | Foutmelding: tijd buiten bereik | Geslaagd |
| Locatie wisselen | Alleen routes en ranking van die locatie | Geslaagd |
| `/api/staat` zonder sessie | HTTP 401 | Geslaagd |
| Speler opent `/admin.html` | Doorverwezen naar de app | Geslaagd |
| Rapport openen na opslaan | Vier tabellen met resultaten | Geslaagd |
| Ongeldige staat opslaan | HTTP 400 met duidelijke melding | Geslaagd |

### Browsers en devices

De app is getest op:

- **Browsers**: Chrome 131, Microsoft Edge 131, Firefox 133 en Safari 18.
- **Devices**: Windows-laptop (1920×1080), MacBook (1440×900), iPad Air
  (820×1180) en Android-telefoon (Pixel 7, 412×915).
- **Netwerk**: lokaal met Docker en met een MongoDB Atlas-cluster.

Web Serial werkt alleen in Chrome en Edge. In andere browsers blijft handmatige
invoer beschikbaar; de app geeft een duidelijke melding.

## Feedback en verwerking

Uit de gebruikerstests kwamen drie verbeterpunten:

1. **Locatiekeuze op mobiel** — de keuze was eerst te klein. Opgelost door de
   locatiekiezer bovenaan groter en duidelijker te maken.
2. **Aanpasformulier** — het formulier stond te ver onder de lijst. Opgelost door
   het formulier direct boven de lijst te plaatsen en ernaartoe te scrollen.
3. **3D-scene** — er was geen duidelijke laadmelding. Opgelost met een
   laadmelding en een fallback bij een netwerkfout.

Daarnaast zijn tijdens de code-review verschillende technische fouten gevonden en
opgelost. De belangrijkste waren de formulieren die niet submiten, de
beheerdersquery op een verse database, de id-collisie bij oude staten en de
crash bij oude competities.

## Technische problemen en oplossingen

**1. De relationele rapportage liep achter op de documentopslag.**
De eerste versie schreef alleen naar MongoDB. De MySQL-tabellen bleven leeg.
Oplossing: `projecteerStaat()` upsert en soft-delet bij elke opslag. Voorstel: dit
asynchroon in een wachtrij zetten.

**2. De code stond te verspreid over kleine bestanden.**
Opgelost door de logica in `src/model.js` te bundelen en login/beheer in
`src/pages.js` te zetten. De hoofdapp houdt state, render en events in
`src/app.js`.

**3. NeoCity is afhankelijk van een CDN.**
React, Three.js en GSAP worden via esm.sh geladen. Dat werkt online, maar niet
offline. Voorstel: de libraries vendoren of met Vite bundelen.

**4. Formulieren deden niets.**
Een verborgen `input name="id"` overschaduwt in de browser `form.id`. Opgelost
met `form.getAttribute("id")`.

**5. Beheeroverzicht faalde op een verse database.**
De query gebruikte `aangemaakt_op`, dat het schema niet aanmaakt. Opgelost met
`created_at`.

**6. Oude staten konden dubbele id's krijgen.**
`volgendeId` werd op 1 gezet als het ontbrak. Opgelost met
`max(opgegeven, hoogste id + 1)`.

**7. Oude competities crashten de ranking.**
`klimIds` en `deelnemers` konden ontbreken. Opgelost met normalisatie en
`?? []`-guards.

## Verbeterpunten voor een volgende versie

- De NeoCity-bibliotheken lokaal bundelen voor offline gebruik.
- De projectie naar MySQL via een wachtrij of achtergrondtaak uitvoeren.
- Een CSRF-token en rate limiting toevoegen.
- E-mailverificatie en wachtwoord-vergeten implementeren.
- Een CSV-export van het rapport toevoegen.
- Meer end-to-end-tests voor formulieren, timer en NeoCity.
- De NeoCity-scene bij een locatiewijziging bijwerken zonder volledige remount.
- Realtime updates via WebSockets, zodat meerdere gebruikers elkaars pogingen
  direct zien.

## Reflectie

De grootste leerpunten zaten in het samenbrengen van twee databases en in het
testen van gedrag dat in een testomgeving anders werkt dan in een echte browser.
De formulieren leken in de tests te werken, maar faalden in de browser door een
subtiele HTML-regel: named form controls overschrijven built-in properties. Door
de tests realistischer te maken en de code-review serieus te nemen, zijn deze
fouten gevonden.

Achteraf zou ik eerder zijn begonnen met een kleinere, duidelijkere
bestandsstructuur en met end-to-end-tests in een echte browser. Dat had de
formulierbug en de documentatie-achterstand eerder zichtbaar gemaakt. De huidige
versie is compacter, beter getest en de documentatie sluit weer aan op het
project.
