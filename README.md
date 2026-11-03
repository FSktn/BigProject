# King of the Court

Applicatie voor het King of the Court-padeltoernooi van Padel Kingz (project 2026#002). De app ondersteunt de hele organisatie: van inschrijving tot finale.

## Wat doet de app

- Inschrijven van maximaal 48 deelnemers en 2 reservespelers (naam, leeftijd, geslacht en speelniveau).
- Automatische loting: twee groepen van 24, gebalanceerd op speelniveau en zoveel mogelijk gemengd op leeftijd en geslacht.
- Per ronde spelen 24 spelers tegelijk op 6 banen, met wedstrijden van 20 minuten.
- Na elke wedstrijd schuift de winnaar een baan op en de verliezer een baan terug. Op de nieuwe baan wisselen de spelers van medespeler.
- Per speler is te zien wanneer, op welke baan en met wie wordt gespeeld, plus de uitslagen.
- Uitslagen en klassement per groep, met een overzicht van alle gespeelde wedstrijden.
- Finale: de winnaars van baan 1 van groep A en groep B spelen om de titel King of the Court.

## Snel starten

De app heeft geen server of buildstap nodig. Start eenvoudig een statische server:

```
npm start
```

Open daarna http://localhost:8080 in de browser. Op het scherm Deelnemers staat een knop om snel 48 demo-spelers toe te voegen, zodat je de loting direct kunt uitproberen.

## Tests

```
npm test
```

De tests dekken de inschrijving, de loting, de baanrotatie, het klassement, de finale en het renderen van alle schermen.

## Projectstructuur

```
index.html          startpagina
css/style.css       styling
js/config.js        constanten en labels
js/store.js         spelers, validatie en lokale opslag
js/loting.js        groepen, teams en baanindeling
js/competitie.js    rondes, baanrotatie, uitslagen, klassement en finale
js/app.js           interface en events
test/               geautomatiseerde tests
docs/               projectplan, ontwerp, prototype, logboek en evaluatie
```

## Documentatie

- [Projectplan](docs/projectplan.md)
- [Functioneel en technisch ontwerp](docs/ontwerp.md)
- [Prototype met wireframes](docs/prototype.md)
- [Logboek](docs/logboek.md)
- [Evaluatieverslag](docs/evaluatie.md)

## Techniek

De app is een statische webapp zonder externe dependencies. De kernlogica staat los van de interface, zodat dezelfde code in de browser en in Node getest kan worden. Gegevens worden lokaal opgeslagen met localStorage.