# Prototype - Boulder Kingz

Dit document legt het prototype vast dat in fase 2 is gemaakt. De wireframes zijn
bewust eenvoudig: één kolom, grote knoppen en veel tekst, zodat het prototype op
een telefoonscherm te lezen is. De styling is pas in fase 3 aan de orde.

## Uitgangspunten

- De locatiekeuze staat altijd bovenaan en is ook op mobiel goed bereikbaar.
- De hoofdapp gebruikt tabs: Vandaag, Routes, Timer, Ranking, Uitdagingen,
  Competities, Klimmers en NeoCity.
- Formulieren staan direct boven de lijst die ze aanpassen.
- Elke actie geeft feedback: een groene succesmelding of een rode foutmelding.
- Verwijderen vraagt om bevestiging.
- Beheer is een aparte omgeving met een eigen login.

## Flow

```mermaid
flowchart LR
  L[login.html] -->|ingelogd| V[Vandaag]
  V --> R[Routes]
  V --> T[Timer]
  V --> K[Ranking]
  V --> U[Uitdagingen]
  V --> C[Competities]
  V --> M[Klimmers]
  V --> N[NeoCity]
  V --> K2[Kaart]
  A[admin-login.html] -->|rol admin| B[admin.html]
  B -->|naar de app| V
```

## 1. Inloggen en registreren

```
+--------------------------------------+
|  BK   Boulder Kingz                   |
|  Log in om je klimtijden bij te houden|
|                                       |
|  [ Inloggen ] [ Account maken ]       |
|                                       |
|  Gebruikersnaam                       |
|  [________________________________]   |
|  Wachtwoord                           |
|  [________________________________]   |
|                                       |
|  [           Inloggen             ]   |
|                                       |
|  Account nodig? Klik op Account maken |
+--------------------------------------+
```

- Tabs wisselen tussen inloggen en registreren.
- Na een geslaagde login gaat de gebruiker naar `index.html`.
- Een bestaande sessie stuurt de gebruiker direct door.

## 2. Beheerlogin

```
+--------------------------------------+
|  Beheeromgeving                       |
|  Boulder Kingz                        |
|  Deze omgeving is alleen voor de      |
|  organisatie.                         |
|                                       |
|  Gebruikersnaam [__________________]  |
|  Wachtwoord     [__________________]  |
|  [     Inloggen als beheerder      ]  |
|                                       |
|  Terug naar de spelerslogin           |
+--------------------------------------+
```

- Alleen accounts met de rol `admin` komen door.
- De melding is bewust algemeen: onbekend account, fout wachtwoord en geen
  beheerdersrol geven dezelfde foutmelding.

## 3. Vandaag

```
+--------------------------------------+
| Boulder Kingz   Locatie [Noord v]    |
| accountnaam · Speler · [Uitloggen]   |
| [Vandaag][Routes][Timer][Ranking]... |
+--------------------------------------+
| Klim van de maand                    |
| [foto/kleur]  Chalk Dust · 6A        |
| Snelste: 1:04.37 · Sanne de Vries    |
+--------------------------------------+
| Timer                                |
| Klimmer [Sanne v]  Route [Chalk Dust]|
| [ Start ]  00:00.00                  |
+--------------------------------------+
| Cijfers                              |
| klimmers | routes | toppen | records |
+--------------------------------------+
| Laatste toppen                       |
| Sanne · Chalk Dust · 1:04.37         |
| Daan  · Kleine Beer · 1:12.20        |
+--------------------------------------+
| Actieve uitdagingen                  |
| Snelste top: Chalk Dust   [Timer]    |
+--------------------------------------+
```

- De knop **Voorbeelddata laden** vult de app met klimmers, routes, pogingen,
  uitdagingen en een competitie.
- **Alles wissen** maakt de staat leeg na bevestiging.

## 4. Routes

```
+--------------------------------------+
| Routes                       [ 14 ]  |
| [Alle][Groen][Blauw][Geel]...        |
+--------------------------------------+
| Nieuwe route                         |
| Naam  [___________________________]  |
| Graad [______] Circuit [Geel v]      |
| Locatie [Noord v]                    |
| Wand [______] Setter [______]        |
| Beschrijving [____________________]  |
| [ Toevoegen ]                        |
+--------------------------------------+
| Chalk Dust  6A  [Geel]               |
| Wand: Kantje · Setter: Elvis         |
| [Timer] [Bewerken] [x]               |
+--------------------------------------+
| Kleine Beer 4   [Groen]              |
| ...                                  |
+--------------------------------------+
```

- Filtert op de gekozen locatie en op circuit.
- **Bewerken** vult het formulier voor en scrollt ernaartoe.

## 5. Timer

```
+--------------------------------------+
| Timer                                |
| Klimmer [Sanne de Vries v]           |
| Route   [Chalk Dust · 6A v]          |
|                                      |
|            01:04.37                  |
|                                      |
| [ Start ] of [ Stop ]                |
+--------------------------------------+
| Handmatig loggen                     |
| Tijd [1:04.37]  [ Opslaan ]          |
+--------------------------------------+
| Recente pogingen                     |
| Sanne · Chalk Dust · 1:04.37 · PR    |
| Daan  · Kleine Beer · 1:12.20        |
+--------------------------------------+
| Arduino                              |
| Status: los   [ Verbinden ]          |
+--------------------------------------+
```

- De spatiebalk start en stopt de timer als de Timer-tab open is.
- De Arduino-knop werkt via Web Serial in Chrome en Edge.
- Een tijd buiten 1 seconde–30 minuten wordt geweigerd.

## 6. Ranking

```
+--------------------------------------+
| Ranking      Locatie: Noord          |
| [Alle][Groen][Blauw][Geel]...        |
+--------------------------------------+
| #  Klimmer            Punten  Tijd   |
| 1  Sanne de Vries      120   1:04.37 |
| 2  Daan Bakker          90   1:12.20 |
| 3  Emma Visser          60   1:20.10 |
+--------------------------------------+
| Records per route                    |
| Chalk Dust 6A                        |
| Snelste: Sanne · 1:04.37             |
| [Timer]                              |
+--------------------------------------+
```

- Punten komen uit unieke routes per circuit.
- Records tonen de snelste tijd per route.

## 7. Uitdagingen

```
+--------------------------------------+
| Uitdagingen                          |
| Nieuwe uitdaging                     |
| Titel [___________________________]  |
| Route [Chalk Dust v]                 |
| Type  [Snelste tijd v]               |
| Start [2026-12-01] Eind [2026-12-14] |
| [ Start uitdaging ]                  |
+--------------------------------------+
| Snelste top: Chalk Dust   [Loopt]    |
| 1 Sanne  1:04.37                     |
| 2 Daan   1:09.12                     |
| [Timer] [Bewerken] [x]               |
+--------------------------------------+
```

- De stand wordt berekend uit de pogingen binnen de periode.
- Type `meeste` sorteert op aantal toppen; `snelste` op tijd.

## 8. Competities

```
+--------------------------------------+
| Competities                          |
| Nieuwe competitie                    |
| Naam [___________________________]   |
| Start [2026-12-01] Eind [2026-12-31] |
| Routes: [x] Chalk Dust [x] Kleine Beer|
| [ Competitie starten ]               |
+--------------------------------------+
| Herfstcup 2026            [Loopt]    |
| 12 deelnemers · 7 routes             |
| [Openen] [Bewerken] [x]              |
+--------------------------------------+
| Stand                                |
| 1 Sanne de Vries   120 punten        |
| 2 Daan Bakker       90 punten        |
+--------------------------------------+
| Aanmelden                            |
| Klimmer [Emma Visser v] [Aanmelden]  |
+--------------------------------------+
```

- Deelnemers en routes worden aan de competitie gekoppeld.
- De stand telt alleen pogingen binnen de periode en op de gekozen routes.

## 9. Klimmers

```
+--------------------------------------+
| Klimmers                     [ 16 ]  |
| Nieuwe klimmer                       |
| Naam [___________________________]   |
| Niveau [Oranje (6A+–6B) v]           |
| [ Toevoegen ]                        |
+--------------------------------------+
| Klimmer            Niveau  Toppen    |
| Sanne de Vries     [Rood]    12      |
| Daan Bakker        [Zwart]    9      |
| [Bewerken] [x]                       |
+--------------------------------------+
```

- Een naam moet minimaal 2 tekens zijn en mag niet dubbel voorkomen.
- Verwijderen verwijdert ook de pogingen van die klimmer.

## 10. NeoCity

```
+--------------------------------------+
| NeoCity · 3D-boulderhal              |
| React · Three.js · GSAP             |
| Locatie [Noord v]                    |
| [Alle][Groen][Blauw][Geel]...        |
+--------------------------------------+
|                                      |
|        3D-scene met boulders         |
|                                      |
+--------------------------------------+
| Geselecteerde route                  |
| Chalk Dust · 6A · Setter Elvis       |
+--------------------------------------+
| Routelijst                           |
| Kleine Beer 4 [Groen]                |
| Chalk Dust 6A [Geel]                 |
+--------------------------------------+
```

- De scene laadt via een dynamische import.
- Bij een CDN-fout verschijnt een duidelijke melding; de rest van de app blijft
  werken.
- Bij het verlaten van de tab wordt de 3D-scene opgeruimd.

## 11. Kaart

```
+--------------------------------------+
| Kaart · plattegrond   Boulder Kingz   |
| [Alle][Groen][Blauw][Geel]...         |
+--------------------------------------+
|              NOORD                    |
|  [6A] [4]              [5+]           |
|                                       |
|        plattegrond van de hal         |
|                                       |
|  [6B]                [7A]             |
+--------------------------------------+
| Legenda: Groen 1 · Geel 2 · Rood 1    |
+--------------------------------------+
| Per wand                              |
| Blok A  [Chalk Dust 6A][Kleine Beer 4]|
| Slab    [Blauwe Maandag 5]            |
+--------------------------------------+
```

- De kaart toont dezelfde routes als de Routes-tab, gegroepeerd per wand.
- Klik op een routetag om die route in de timer te zetten.
- De circuitfilter en de locatiekeuze werken ook op deze tab.

## 12. Beheer

```
+--------------------------------------+
| Beheeromgeving                       |
| Boulder Kingz                        |
| accountnaam · Beheerder · [Uitloggen]|
+--------------------------------------+
| accounts | beheerders | sessies      |
| klimmers | pogingen                  |
+--------------------------------------+
| Accounts                             |
| #  Gebruiker   Rol   Sessies  Boulder|
| 1  admin       admin 2        16/14  |
| 3  klimmer-01  speler 0       —      |
| [Sessies beëindigen]                 |
+--------------------------------------+
| Rapport uit MySQL                    |
| Ranglijst per locatie                |
| Drukste routes                       |
| Competities                          |
| Topklimmer per locatie               |
+--------------------------------------+
| Wachtwoord wijzigen                  |
| Huidig [__________] Nieuw [________] |
| [ Opslaan ]                          |
+--------------------------------------+
```

## Aandachtspunten die in het prototype zijn verwerkt

- **Locatiekeuze**: bovenaan en groot genoeg voor mobiel.
- **Aanpasformulieren**: direct boven de lijst, voorgevuld met de bestaande
  gegevens.
- **Verwijderen**: altijd een bevestiging.
- **Feedback**: succes- en foutmeldingen bij elke actie.
- **3D-scene**: laadmelding en fallback bij een netwerkfout.
- **Toegankelijkheid**: semantische koppen, labels bij invoervelden en
  `aria-label` bij icoonknoppen.
