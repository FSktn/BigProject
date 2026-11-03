# Evaluatieverslag - King of the Court

## Wat er is opgeleverd

De applicatie ondersteunt de hele organisatie van het toernooi: inschrijven, deelnemers beheren, loten, spelen, uitslagen invoeren en de finale bepalen. Alle vier de doelen uit de briefing zijn afgedekt:

1. Inschrijving en deelnemersbeheer met maximaal 48 deelnemers en 2 reserves.
2. Automatische loting in twee groepen van 24, gebalanceerd op speelniveau en zoveel mogelijk gemengd op leeftijd en geslacht.
3. Wedstrijd- en baanschema per speler en een overzicht van alle uitslagen voor de organisatie.
4. Finale-bepaling tussen de winnaars van baan 1 van beide groepen.

## Wat goed ging

- De spelregels waren snel duidelijk. De baanrotatie ("winnaar een baan op, verliezer een baan terug, daarna partners wisselen") is als eerste gebouwd en met tests vastgelegd. Daardoor konden we de interface daarna zonder discussie aansluiten op de logica.
- De kernlogica staat los van de interface. Loting, rotatie en klassement zijn te testen zonder browser, wat het opsporen van fouten een stuk sneller maakte.
- Het werken met een volledig gevuld deelnemersveld (48 spelers) als testcase werkte goed: fouten in de rotatie kwamen daardoor meteen bovendrijven.
- De applicatie heeft geen server en geen buildstap nodig. Op het toernooi is een laptop of telefoon met een browser genoeg.

## Wat beter kon

- In de eerste versie was de finale gebaseerd op het klassement (de twee best geklasseerde spelers per groep). Dat is een eigen interpretatie; de briefing zegt dat de winnaars van baan 1 tegen elkaar spelen. Dat is later aangepast. Les: bij twijfel eerder terug naar de brontekst in plaats van een eigen regel te bedenken.
- De interface is in de creatiefase te lang vooruitgeschoven. Daardoor moest er achteraf nog veel tekst en opmaak worden aangepast. Een simpele versie vanaf het begin was sneller geweest.
- De twee reservespelers zijn functioneel (ze schuiven door als iemand afzegt), maar er is geen scherm waarin de organisatie ziet wie er als eerste reserve klaarstaat. Dat is nu impliciet: de statuskolom in het deelnemersoverzicht.
- Er is nog geen mogelijkheid om een speler tijdens het toernooi te vervangen. Dat is bewust buiten scope gelaten, maar in de praktijk wel de meest logische wens van een organisator.

## Feedback en verwerking

| Feedback | Verwerking |
| --- | --- |
| "Ik wil kunnen zien wanneer ik zelf moet spelen, niet het hele schema." | Scherm "Mijn schema" met een keuzelijst per speler. |
| "De uitslag invoeren moet snel gaan, we hebben maar 20 minuten." | Twee invoervelden en één knop per wedstrijd; de volgende ronde verschijnt automatisch. |
| "De finale is pas interessant als alle rondes klaar zijn." | De finale wordt pas bepaald als beide groepen zes rondes hebben gespeeld. |
| "Het moet ook gezellig blijven, niet alleen maar cijfers." | Namen staan voluit in beeld, geen spelersnummers; de titel King of the Court krijgt een eigen regel. |

## Verbeterpunten voor een volgende versie

- Een scherm voor de reservespelers, met een duidelijke volgorde.
- Een speler kunnen vervangen zonder het toernooi opnieuw te loten.
- Notificatie als een speler bijna aan de beurt is.
- Meerdere toernooien naast elkaar beheren.
- Uitgebreidere statistieken per speler, bijvoorbeeld het aantal keren op baan 1.

## Reflectie

Het lastigste onderdeel was niet het programmeren, maar het vertalen van de spelregels naar code die altijd hetzelfde doet. Zodra de rotatie in één functie stond met tests eromheen, werd de rest van het project overzichtelijk. De volgende keer begin ik met de spelregels op papier, dan een test, dan de code, en pas daarna de interface.
