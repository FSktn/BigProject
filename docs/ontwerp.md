# Ontwerp - King of the Court

## 1. Functioneel ontwerp

### 1.1 Schermen

| Scherm | Doel |
| --- | --- |
| Inschrijven | Speler toevoegen met naam, leeftijd, geslacht en speelniveau |
| Deelnemers | Overzicht van alle inschrijvingen, beheer en demo-vulling |
| Loting | Groepen en eerste ronde genereren en tonen |
| Spelen | Wedstrijden van de huidige ronde per groep plus klassement |
| Mijn schema | Per speler alle wedstrijden met tijd, baan, partner en tegenstanders |
| Finale | Finale bepalen, uitslag invoeren en de winnaar tonen |

### 1.2 Belangrijkste user stories

- Als speler wil ik me kunnen inschrijven, zodat ik mee kan doen aan het toernooi.
- Als speler wil ik zien wanneer, op welke baan en met wie ik speel, zodat ik op tijd klaarsta.
- Als speler wil ik de uitslagen en het klassement kunnen bekijken.
- Als organisator wil ik de loting kunnen uitvoeren, zodat de indeling eerlijk gebeurt.
- Als organisator wil ik uitslagen kunnen invoeren, zodat het schema automatisch doorschuift.
- Als organisator wil ik de finale kunnen bepalen en de winnaar kunnen vastleggen.

### 1.3 Acceptatiecriteria

- Er kunnen maximaal 48 deelnemers en 2 reserves worden ingeschreven.
- Een reserve schuift automatisch door als een deelnemer afzegt.
- Loting kan pas als er 48 actieve deelnemers zijn.
- Beide groepen bevatten 24 spelers en een vergelijkbaar totaal speelniveau.
- Teams worden zoveel mogelijk gemengd op geslacht en leeftijd.
- Na een complete ronde wordt de volgende ronde automatisch gegenereerd.

## 2. Technisch ontwerp

### 2.1 Architectuur

De applicatie is een statische webapp zonder server en zonder buildstap. De browser laadt `index.html`, dat de styling en de JavaScript-modules inlaadt. Alle gegevens worden lokaal opgeslagen met `localStorage`, zodat de organisatie niet afhankelijk is van internet.

```
index.html
css/style.css
js/config.js       constanten en labels
js/store.js        spelers, validatie en opslag
js/loting.js       groepen, teams en baanindeling
js/competitie.js   rondes, baanrotatie, uitslagen, klassement en finale
js/app.js          interface en events
test/              geautomatiseerde tests
docs/              projectdocumentatie
```

De kernlogica (`store`, `loting`, `competitie`) is volledig losgekoppeld van de interface. Daardoor kan dezelfde code in de browser en in Node worden getest.

### 2.2 Datamodel

Speler:

```
{ id, naam, leeftijd, geslacht: "m" | "v" | "x", niveau: 1..5 }
```

Wedstrijd:

```
{ id, groep: "A" | "B", ronde, baan, teamA: [id, id], teamB: [id, id], scoreA, scoreB }
```

Toernooi:

```
{ groepen: { A: [id], B: [id] }, wedstrijden: [wedstrijd], finale, volgendeWedstrijdId }
```

Finale:

```
{ teamA: [id, id], teamB: [id, id], scoreA, scoreB }
```

### 2.3 Loting

1. Spelers worden geschud en daarna op speelniveau gesorteerd.
2. Via een snake-verdeling over een cyclus van vier komen de niveaus gelijkmatig over groep A en B.
3. Binnen een groep wordt elke speler gepaard aan een speler die zoveel mogelijk van een ander geslacht is, een verschillend leeftijdsniveau heeft en een ander speelniveau heeft. Zo ontstaan gebalanceerde teams.
4. De teams worden op sterkte gesorteerd en via een snake-patroon over de zes banen verdeeld, zodat elke baan een sterk en een minder sterk team krijgt.

### 2.4 Baanrotatie

Na elke ronde schuift een team op basis van het resultaat door:

| Nieuwe baan | Wie spelen er |
| --- | --- |
| 1 | winnaars baan 1 + winnaars baan 2 |
| 2 | verliezers baan 1 + winnaars baan 3 |
| 3 | verliezers baan 2 + winnaars baan 4 |
| 4 | verliezers baan 3 + winnaars baan 5 |
| 5 | verliezers baan 4 + winnaars baan 6 |
| 6 | verliezers baan 5 + verliezers baan 6 |

De winnaar van baan 1 blijft dus op baan 1, de verliezer van baan 6 blijft op baan 6. Op de nieuwe baan worden de teams opnieuw gevormd: van de twee binnenkomende teams speelt de eerste speler met de eerste speler van het andere team. Zo wisselen de spelers van medespeler.

### 2.5 Uitslagen, punten en klassement

- Een wedstrijd kan niet gelijk eindigen.
- Winnaar: 3 punten. Verliezer: 1 punt.
- Het klassement sorteert op punten, daarna op aantal overwinningen, daarna op het aantal wedstrijden op baan 1 en ten slotte op naam.
- Als een uitslag wordt gewijzigd, worden latere rondes van die groep verwijderd en opnieuw opgebouwd.

### 2.6 Tijdsindeling

Elke ronde duurt 20 minuten. Groep A en groep B wisselen elkaar af, dus:

| Slot | Wedstrijd |
| --- | --- |
| 1 | groep A, ronde 1 |
| 2 | groep B, ronde 1 |
| 3 | groep A, ronde 2 |
| ... | ... |
| 11 | groep A, ronde 6 |
| 12 | groep B, ronde 6 |
| 13 | finale |

De starttijd staat standaard op 13:00 en is aanpasbaar in `js/config.js`.

### 2.7 Finale

Zodra alle zes rondes van beide groepen zijn gespeeld, spelen de winnaars van baan 1 van groep A tegen de winnaars van baan 1 van groep B. Dat zijn de teams die zich in de laatste ronde naar de hoogste baan hebben gespeeld. De winnaar van deze wedstrijd is King of the Court.

Het klassement per groep blijft daarnaast zichtbaar. Dat is geen voorwaarde voor de finale, maar het geeft de organisatie een overzicht van alle uitslagen en punten.

### 2.8 Teststrategie

De kernlogica en de schermen worden getest met de ingebouwde testrunner van Node:

- `test/store.test.mjs`: inschrijving, validatie en reserveringen.
- `test/loting.test.mjs`: groepen, teams en baanverdeling.
- `test/competitie.test.mjs`: rondes, baanrotatie, partnerwissel, klassement en finale.
- `test/app.test.mjs`: alle schermen renderen en het inschrijfformulier werkt.

Uitvoeren met `npm test`.
