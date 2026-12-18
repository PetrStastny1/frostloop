# Předávací zpráva – ovládání v3: směr k prstu (`feat/2-5d`)

Petr na iPhonu: držení prstu bylo nejlepší, jenže přes prst neviděl bruslaře; tažení palcem daleko pod bruslařem nesedělo. Nové výchozí ovládání na dotyku je jako ve slither.io. Drž prst kdekoli a bruslař jede od svého místa na obrazovce k prstu. Kamera ho nese s sebou, takže k prstu nedojede a prst ho nezakryje.

## Výsledek
- Zatáčení stejné jako dosud (max zatočení, slew 7/s). Puštění i prst přímo na bruslaři (36 px) drží oblouk. Pro palec bez obíhací pomoci (LOG 58), myš ji v prvních jízdách má.
- Kamera na dotyku: 1,3× blíž, bruslař ve 44 % výšky uprostřed, zastaví se na koncích jezera (blízký břeh ≤ 62 %, vzdálený ≥ 30 %, boky ≤ 22 % břehu).
- Ukazatel: tečky a šipka na ledu od bruslaře k prstu, max 150 jednotek. Nápověda jeden řádek s piktogramem (EN/CS).
- Uložené hry: `follow` (staré výchozí tažení) dostane nové výchozí, `drag`, `joystick`, dvě poloviny a jedno tlačítko zůstávají; `joystick` z verze ≤ 3 (páčka) → `drag`.
- Simulace: na jezerech stejné jako tažení, takže hvězdy, mise a ceny beze změny; slušný hráč 26,9 min ke všem jezerům (dřív 26,9).

## Kontroly
- lint, typecheck, 74 unit testů, build, 19 e2e (E2E_PORT 43731): zelené.
- e2e nově: nápověda a piktogram EN/CS, pět voleb, migrace, prst vede bruslaře a zůstává ≥ 120 px od něj, prst na bruslaři nic nepřehodí.

## Co ověřené není
- Pocit z ovládání na skutečném iPhonu (e2e jen emuluje dotyk) a jestli nevadí užší záběr jezera.
- Lidé: simulace je bot se zpožděním reakce.

---

# Předávací zpráva – Frostloop 2.5D (`feat/2-5d`)

Stejná hra (pravidla, ekonomika, uložení v4, ovládání, obsah), vykreslená ve 2.5D přes three.js. Logika `src/game/logic` beze změny; nová je projekční vrstva `src/game/view/camera.ts`, renderer `src/game/render3d/` a promítaná 2D vrstva `src/game/render/overlay.ts`. 2D verze zůstává na `feat/follow-steering`.

## Výsledek
- Kamera 40°, FOV 20°; na dotyku sleduje bruslaře a drží ho nad zónou palce, s myší ukazuje celé jezero.
- Světlý soumrak: průměrný jas ~200 (v1 ~86), obálky 200–207.
- Velikost: úvodní JS 39,4 kB gzip (v1 40,9), three.js chunk 155,4 kB gzip; celkem +~153 kB gzip.
- CPU na snímek (krokovaný čas, kráter): telefon 3,2 / 8,6 ms při 4×, desktop 2,2 / 8,4 ms při 4× (v1 1,0 / 4,3 a 0,6 / 2,8 ms).

## Kontroly
- lint, typecheck, 71 unit testů (5 nových pro kameru), build, 17 e2e (vlastní E2E_PORT): zelené.
- Review, QA a vizuální kontrola jako oddělené průchody jednoho agenta (`docs/review/VISUAL-2-5d.md`).

## Co ověřené není
- Fps na skutečné GPU (stroj nemá GPU, SwiftShader dává 3–25 fps); podmínka „≥55 fps na středním telefonu“ čeká na Petrův telefon.
- Zvuk a chování lidí (beze změny proti v1).

## Známá omezení
- Na telefonu zabírá jezero horních ~60 % obrazovky (šířka světa 500 jednotek), dole je dekorace v zóně palce.
- Bez WebGL hra neběží (hláška EN/CS místo úvodu).

---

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
