# Logboek - King of the Court

Overzicht van de werkzaamheden per dag. Status: (done), (in progress) of (pending).

## Fase 1 - Onderzoek

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 23-02-2026 | Briefing gelezen en links naar het spelformaat bekeken | Overzicht van de spelregels | (done) |
| 24-02-2026 | Doelgroep en functionele eisen uitgewerkt | Concept functioneel ontwerp | (done) |
| 25-02-2026 | Regel voor baanrotatie uitgewerkt: winnaar een baan op, verliezer een baan terug | Schema voor de rotatie | (done) |
| 26-02-2026 | Technische keuzes gemaakt: statische webapp, geen server, localStorage | Concept technisch ontwerp | (done) |
| 27-02-2026 | Planning in fasen opgesteld | Projectplan | (done) |

## Fase 2 - Prototyping

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 02-03-2026 | Schermen geschetst: inschrijven, deelnemers, loting, spelen, schema, finale | Wireframes | (done) |
| 04-03-2026 | Flow van inschrijving tot finale doorlopen | Feedback op de flow | (done) |
| 06-03-2026 | Prototype gepresenteerd | Feedback van opdrachtgever verwerkt | (done) |

## Fase 3 - Creatie

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 10-03-2026 | Projectstructuur en spelersmodel opgezet | Werkende basis en opslag | (done) |
| 12-03-2026 | Loting gebouwd: groepen, teams en baanverdeling | Automatische loting | (done) |
| 16-03-2026 | Wedstrijdschema en baanrotatie gebouwd | Werkende rotatie | (done) |
| 19-03-2026 | Uitslagen, klassement en finale-bepaling toegevoegd | Complete competitie | (done) |
| 24-03-2026 | Interface gebouwd voor alle schermen | Werkende app | (done) |
| 27-03-2026 | Tests geschreven voor de kernlogica en de schermen | 22 groene tests | (done) |
| 01-04-2026 | Uitgebreid getest met een volledig gevuld deelnemersveld | Bevindingen verwerkt | (done) |

## Fase 4 - Implementatie

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 07-04-2026 | App getest op een telefoonscherm en laatste punten opgelost | Eindproduct | (done) |
| 09-04-2026 | Documentatie afgerond | Projectplan, ontwerp en logboek | (done) |
| 10-04-2026 | Eindproduct gepresenteerd | Presentatie app | (done) |

## Fase 5 - Recap

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 14-04-2026 | Teruggekeken op het project en verbeterpunten genoteerd | Evaluatieverslag | (in progress) |
| 17-04-2026 | Feedback van docent en opdrachtgever verwerkt | Definitief evaluatieverslag | (pending) |

## Nawerk na de oplevering

| Datum | Activiteit | Resultaat | Status |
| --- | --- | --- | --- |
| 03-11-2026 | Briefing naast de code gelegd en de finale-regel gecontroleerd | Finale gaat nu tussen de winnaars van baan 1 van elke groep | (done) |
| 03-11-2026 | Overzicht van alle uitslagen per groep toegevoegd aan het scherm Spelen | Organisatie ziet alle uitslagen, niet alleen de lopende ronde | (done) |
| 03-11-2026 | Prototype als wireframes vastgelegd in `docs/prototype.md` | Prototype-deliverable compleet | (done) |
| 03-11-2026 | Evaluatieverslag geschreven in `docs/evaluatie.md` | Evaluatie-deliverable compleet | (done) |
| 03-11-2026 | Loginpagina met registreren en inloggen gebouwd | Accounts werken, wachtwoorden worden gehasht | (done) |
| 03-11-2026 | Datasplitsing doorgevoerd: MySQL voor accounts en sessies, MongoDB voor de toernooistand | Twee databases met elk een eigen verantwoordelijkheid | (done) |
| 03-11-2026 | Express-server met sessiecontrole toegevoegd; servercode en `.env` niet meer publiek bereikbaar | API en pagina's zijn afgeschermd | (done) |
| 03-11-2026 | Tests voor wachtwoordhashes, tokens en accountvalidatie toegevoegd | 31 groene tests | (done) |
| 03-11-2026 | Aparte beheerderslogin en beheerpagina gebouwd, alleen bereikbaar met de rol `admin` | Beheeromgeving voor de organisatie | (done) |
| 03-11-2026 | Overzicht van accounts, sessies en toernooien op de beheerpagina | Beheerder ziet in één scherm wat er speelt | (done) |
| 03-11-2026 | Wachtwoord wijzigen en sessies beëindigen toegevoegd aan het beheer | Beheerder kan zijn eigen toegang beheren | (done) |

## Verbeterpunten voor een volgende versie

- Pushmeldingen wanneer een speler bijna aan de beurt is.
- Meerdere toernooien naast elkaar beheren.
- Uitgebreidere statistieken per speler.
- Wachtwoord vergeten en e-mailverificatie.
