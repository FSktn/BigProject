# Projectplan - King of the Court

## Projectgegevens

| Veld | Waarde |
| --- | --- |
| Projecttitel | King of the Court |
| Projectnummer | 2026#002 |
| Opdrachtgever | Padel Kingz |
| Contactpersoon | Elvis Peddel |
| Datum briefing | 22 februari 2026 |
| Doorlooptijd | 8 weken |
| Deliverables | Projectplan, prototype, mobiele applicatie, logboek, evaluatieverslag |

## Achtergrond

Padel is een snelgroeiende sport waarin snelheid, samenwerking en plezier centraal staan. Padel Kingz organiseert een King of the Court-toernooi voor enthousiaste padelspelers van alle leeftijden. Het evenement is naast sportief ook sociaal: gezelligheid is voor de deelnemers net zo belangrijk als het spel.

Een King of the Court-toernooi werkt met wisselende teams en wisselende banen. Dat is handmatig lastig te organiseren. Daarom bouwen we een applicatie die de volledige organisatie ondersteunt: van inschrijving tot finale.

## Doelgroep

Padelspelers van alle leeftijden en niveaus die meedoen aan het toernooi, plus de organisatie van Padel Kingz die het toernooi begeleidt.

## Doel van de applicatie

1. Inschrijving en deelnemersbeheer: maximaal 50 inschrijvingen (48 deelnemers en 2 reservespelers), met naam, leeftijd, geslacht en speelniveau.
2. Automatische loting: willekeurige indeling van 48 spelers in twee groepen van 24, rekening houdend met speelniveau en zoveel mogelijk mixend op leeftijd en geslacht.
3. Wedstrijd- en baanschema: per speler is te zien wanneer, op welke baan en met wie wordt gespeeld, plus de uitslagen.
4. Adminpanel: overzicht van het actuele deelnemersveld en alle uitslagen.
5. Finale-bepaling: registratie van uitslagen en bepaling welke spelers om de titel spelen.

## Spelvorm

- Maximaal 48 actieve deelnemers, verdeeld over twee groepen van 24.
- Per ronde spelen 24 spelers tegelijk op 6 banen, 4 spelers per baan.
- Een wedstrijd duurt 20 minuten.
- Na elke wedstrijd schuiven de winnaars een baan op en de verliezers een baan terug.
- Op de nieuwe baan wisselen de spelers van medespeler.
- Daarna is de andere groep van 24 aan de beurt.
- Elke groep speelt zes wedstrijden.
- De winnaars van baan 1 spelen daarna de finale om de titel King of the Court.

## Fasering en planning

| Fase | Doorlooptijd | Periode | Activiteit | Uitkomst |
| --- | --- | --- | --- | --- |
| 1 - Onderzoek | 1 week | 23 feb - 1 mrt | Onderzoek en planning, functioneel en technisch ontwerp | Projectplan |
| 2 - Prototyping | 1 week | 2 mrt - 8 mrt | Prototypes maken en testen | Presentatie prototypes |
| 3 - Creatie | 4 weken | 9 mrt - 5 apr | Product uitwerken en testen | Digitaal prototype |
| 4 - Implementatie | 1 week | 6 apr - 12 apr | Eindproduct opleveren en presenteren | App en logboek |
| 5 - Recap | 1 week | 13 apr - 19 apr | Evalueren en reflecteren | Evaluatieverslag |

## Aanpak

We werken in korte stappen. Elke stap levert iets werkends op dat we direct kunnen testen. De kernlogica (loting, baanrotatie, uitslagen) bouwen we los van de interface, zodat we die met geautomatiseerde tests kunnen controleren. De interface houden we in deze fase bewust eenvoudig en functioneel.

## Randvoorwaarden en afbakening

- In scope: inschrijving, deelnemersbeheer, loting, schema, uitslagen, klassement en finale.
- Buiten scope voor deze fase: betalingen, accounts met wachtwoorden, meerdere toernooien tegelijk.
- De applicatie draait zonder server: alle gegevens staan lokaal in de browser (localStorage).

## Risico's en maatregelen

| Risico | Maatregel |
| --- | --- |
| Onvolledig deelnemersveld bij de loting | Loting pas toestaan bij 48 actieve deelnemers |
| Afzeggingen op de dag zelf | Twee reservespelers die automatisch doorschuiven |
| Verwarring over baanrotatie | Vaste regel: winnaar een baan op, verliezer een baan terug, daarna partners wisselen |
| Wijzigen van een uitslag | Latere rondes worden automatisch herberekend |

## Definition of done

- De applicatie ondersteunt de volledige flow van inschrijving tot finale.
- De kernlogica is gedekt met geautomatiseerde tests.
- De documentatie (projectplan, ontwerp, logboek) is bijgewerkt.
- Het eindproduct is te openen in een browser en werkt op een telefoonscherm.
