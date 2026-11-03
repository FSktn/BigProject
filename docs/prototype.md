# Prototype - King of the Court

Dit document legt het prototype vast dat in fase 2 is gemaakt. De wireframes zijn bewust eenvoudig: één kolom, grote knoppen en veel tekst, zodat het prototype op een telefoonscherm te lezen is. De styling is pas in fase 3 aan de orde.

## Uitgangspunten

- Mobiel eerst: één kolom, geen horizontaal scrollen, knoppen minimaal 44 pixels hoog.
- De speler hoeft maar twee dingen te weten: waar moet ik zijn en met wie speel ik.
- De organisator moet zonder uitleg een ronde kunnen afsluiten en de volgende ronde kunnen starten.
- Het evenement is ook sociaal, dus namen staan voluit in beeld en nergens alleen een nummer.

## Flow

```
Inschrijven -> Deelnemers -> Loting -> Spelen (6 rondes) -> Finale
                    ^                       |
                    +---- uitslag wijzigen --+
```

Per ronde speelt eerst groep A (20 minuten) en daarna groep B (20 minuten). De app houdt die volgorde zelf bij.

## 1. Inschrijven

```
+------------------------------+
| King of the Court            |
| [Inschrijven] Deelnemers ... |
+------------------------------+
| 12 van 50 plekken bezet      |
|                              |
| Naam      [_____________]    |
| Leeftijd  [____]             |
| Geslacht  [Man       v]      |
| Niveau    [Gevorderd v]      |
|                              |
| [   Inschrijven   ]          |
+------------------------------+
| Ingeschreven spelers         |
| Naam      Lft  Niv  Status   |
| Sanne A    25  Gev  Deelnemer|
| Daan B     31  Exp  Deelnemer|
+------------------------------+
```

## 2. Deelnemers

```
+------------------------------+
| Deelnemersbeheer             |
| [48 demo-spelers vullen]     |
| [Loting resetten]            |
| [Alles wissen]               |
+------------------------------+
| 48/48 deelnemers, 2/2 reserve|
| Naam     Lft Gesl Niveau     |
| ...                          |
+------------------------------+
```

De eerste 48 inschrijvingen zijn deelnemer, de laatste twee zijn reserve. Zegt iemand af, dan schuift de eerste reserve automatisch door.

## 3. Loting

```
+------------------------------+
| Loting                       |
| 48 van 48 deelnemers         |
| [   Loot het toernooi   ]    |
+------------------------------+
| Groep A                      |
| Sanne A, Bram C, ...         |
| Baan 1 - 13:00               |
|   Sanne A & Lotte G          |
|   tegen                      |
|   Bram C & Thijs H           |
| ...                          |
+------------------------------+
```

Na de loting is te zien in welke groep een speler zit en hoe de eerste ronde eruitziet.

## 4. Spelen

```
+------------------------------+
| Groep A - ronde 3 van 6      |
| Baan 1 - 14:20               |
|   Sanne A & Daan B           |
|   tegen                      |
|   Julia C & Bram D           |
|   [ 6 ] - [ 4 ]  (Opslaan)   |
| ...                          |
+------------------------------+
| Stand groep A                |
| #  Naam      G  W  V  Ptn    |
+------------------------------+
| Uitslagen groep A            |
| Ronde Baan Team A   Uitslag  |
+------------------------------+
```

Zodra de zes wedstrijden van een ronde zijn opgeslagen, verschijnt de volgende ronde. Wie wint schuift een baan op, wie verliest een baan terug en de teams worden opnieuw gevormd.

## 5. Mijn schema

```
+------------------------------+
| Mijn schema                  |
| Speler [Sanne A        v]    |
+------------------------------+
| Tijd   Groep Rnd Baan Met    |
| 13:00  A     1   1    Lotte  |
| 14:20  A     3   1    Daan   |
+------------------------------+
| Tegen: Julia & Bram          |
| Uitslag: 6 - 4               |
+------------------------------+
```

## 6. Finale

```
+------------------------------+
| Finale - 17:00               |
| Baan 1                       |
|   Groep A: Sanne A & Daan B  |
|   tegen                      |
|   Groep B: Milan C & Tess D  |
|   [ 6 ] - [ 3 ]  (Opslaan)   |
+------------------------------+
| King of the Court:           |
| Sanne A & Daan B             |
+------------------------------+
```

## Aandachtspunten die in het prototype zijn verwerkt

- De organisator wil in één oogopslag zien welke ronde er loopt, dus de ronde staat in de titel van het scherm.
- Spelers vragen naar hun eigen tijden, niet naar het volledige schema. Daarom is "Mijn schema" een eigen scherm met een keuzelijst.
- De uitslag invoeren moet met één hand kunnen: twee kleine invoervelden en één knop.
- De finale mag pas zichtbaar worden als echt alle rondes klaar zijn, anders is het onduidelijk waarom de knop nog niet werkt.
