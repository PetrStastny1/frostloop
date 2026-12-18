# Předávací zpráva – Frostloop v1

Větev `release/v1` (lokální repozitář `/home/claude/smycka`, bez pushe, PR a nasazení – podle zadání). Statický náhled `dist/index.html` (relativní cesty), balíček pro CrazyGames `submission/` (neodesláno).

## K potvrzení Petrem (z `docs/decisions/LOG.md`)
- č. 10 anglický název **Frostloop** (ochranné známky neověřeny).
- č. 26 osm jezer a jejich témata; č. 27 tři mise na jezero, dvě odemykají.
- č. 28 ekonomika (simulace, ne lidé).
- č. 32 zrušen test se 7 lidmi a debug panel (data dodá Basic Launch).
- č. 25 kontroly dělal jeden agent – před odesláním nezávislý kritik.

## Akceptační kritéria celku (`PLAN.md`)
| # | Kritérium | Ověření | Stav |
|---|---|---|---|
| 1 | Polar Night na všech obrazovkách, telefon i desktop | snímky (ukázka `/mnt/user-data/outputs/frostloop-ukazka.jpg`) | splněno |
| 2 | 8 jezer, vlastní nebezpečí/poklady, 3 mise, 2 odemknou | unit testy, snímky všech jezer | splněno |
| 3 | ekonomika | `docs/game/SIM.txt`: 1. vylepšení po 1. jízdě, konec jezer 23 min (slušný) / 38 min (pomalý), výdělek 65 → 270 | splněno v simulaci, lidé neověřeni |
| 4 | denní jezero se sérií, album, vylepšení, obleky | unit testy, e2e | splněno |
| 5 | hudba, efekty, vypínače, ztlumení | kód, nastavení; poslech v tomto prostředí neověřen | splněno (neposlechnuto) |
| 6 | dvě poloviny, jedno tlačítko, klávesnice, pauza | e2e | splněno |
| 7 | ukládání try/catch, migrace, hláška | unit + e2e | splněno |
| 8 | EN výchozí, CS | e2e (cs-CZ) | splněno |
| 9 | CrazyGames adaptér Basic/Full + lokální | build obou módů; bez SDK hra běží | skutečné SDK neověřeno (blokovaná doména) |
| 10 | relativní cesty, malé stažení | 148 kB, 3 soubory | splněno |
| 11 | 60 fps / ≥50 fps při 4× | `tools/capture/perf.ts`: 60 / 58 fps (headless Chrome, ustáleně) | splněno; reálný telefon neověřen |
| 12 | testy | 44 unit, 6 e2e – vše zelené | splněno |
| 13 | kritik, obálky, videa, texty, balíček | `docs/review/CRITIC-v1.md`, `submission/` | hotovo; verdikt NEODESÍLAT do nezávislé kontroly a testu SDK |

## Kontroly
- lint, typecheck, test (44), build, e2e (6): zelené na posledním commitu.
- Review, QA, vizuální kontrola a kritika: jeden agent, oddělené průchody (nálezy a opravy v `docs/review/CRITIC-v1.md`). Druhý názor Codexu ani nezávislý reviewer neběžel (ukládání/odměny jsou citlivé – doporučuji před mergem `codex-review.sh`).
- CI: projekt nemá GitHub repozitář (zadání), CI neběželo.

## Co ověřené není
- Skutečné CrazyGames SDK (gameplayStart/Stop, muteAudio, locale, reklamy ve Full).
- Výkon na fyzickém telefonu, zvuk na iOS.
- Chování skutečných hráčů (ovládání, délka sezení, D1).

## Známá omezení
- Grafika je celá kreslená kódem (žádné AI bitmapy) – jednotná, ale skromnější než ručně malované sprity.
- Denní jezero je stejné jen pro hráče se stejnými odemčenými jezery (bez backendu).
