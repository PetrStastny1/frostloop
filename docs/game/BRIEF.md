# Frostloop – zadání plné verze (v1)

Navazuje na `PROTOTYPE.md`, nezávislou kritiku `/home/claude/research/frostloop-kritika.md` a schválený směr vzhledu Polar Night (`docs/design/STYLE.md`, `/mnt/user-data/outputs/sm-smer-1.jpg`).

## Jádro
Bruslař jede sám. Řízení za prstem (výchozí): bruslař zatáčí k prstu, na počítači ke kurzoru po prvním kliknutí (jako Paper.io); rychlost zatáčení je omezená nejmenším kruhem, u prstu na bruslaři platí mrtvá zóna, po zvednutí prstu drží bruslař svůj oblouk. Prst podržený na místě = bruslař ho objede nejmenším kruhem (první smyčka kolem úvodních mincí do 3 s). Klávesy ←/→, A/D fungují vždy. Volby v Nastavení: plovoucí páčka (objeví se pod palcem), dvě poloviny obrazovky, jedno tlačítko (drž kdekoli = doleva). Stopa má omezenou délku. Když se stopa protne, vznikne smyčka a vše, čeho se smyčka dotkne aspoň okrajem, je sebráno. Násobič 1–2 ×1, 3–5 ×2, 6–9 ×3, 10+ ×5. Prasklina uvnitř smyčky = propadnutí (nic, série se nuluje). Koule, kámen nebo puk přes otevřenou stopu ji přetrhne, náraz do bruslaře = pád 1,5 s. Jízda 30 s (první), pak 35–62 s podle Výdrže.

Čitelnost (kritika, body 5 a 6): dvojčata shluků mají společnou zlatou čárkovanou elipsu; poklady uvnitř rozdělané smyčky mají zlatý kroužek, prasklina uvnitř rozdělané smyčky bliká červeně ještě před uzavřením.

## Jezera (8) – každé má vlastní nebezpečí nebo poklad
| # | Jezero | Novinka | Mise (2 ze 3 odemknou další) |
|---|---|---|---|
| 1 | Village Pond | mince, krystaly, 2 pomalé koule | 6 v jedné smyčce · 70 mincí · 3 smyčky v řadě |
| 2 | Mountain Lake | praskliny (statické a u okraje shluků) | 8 v jedné smyčce · 4 v řadě · 130 mincí |
| 3 | Pine Lake | závěje zpomalí bruslaře, jantar (4) | 5 jantarů · 9 smyček · 190 mincí |
| 4 | Night Fjord | zlaté ryby pod ledem (8), curlingový kámen | 2 ryby · 10 v jedné smyčce · 240 mincí |
| 5 | Glacier Bay | poryvy větru (ohlášené 1,2 s předem) | 12 krystalů · 5 smyček před 1. přetržením · 270 |
| 6 | Frozen Canal | rybářské díry (podrazí), rychlé puky | 11 smyček · 4 v řadě · 290 |
| 7 | Aurora Lake | koule polární záře plují (5) | 3 koule · 10 v jedné smyčce · 310 |
| 8 | Star Crater | vše dohromady | 5 smyček před 1. přetržením · 2 ryby · 380 |

Každá mise má odměnu v mincích. Všechny 3 mise na jezeře 2, 4 a 7 dají oblek.

## Meta
- **Vylepšení** 3 × 8 úrovní (Čepel 650→1240, Brusle 170→240, Výdrž 35→62 s). Ceny 12–600.
- **Bruslař:** 8 obleků (4 za mince, 3 za dokončená jezera, 1 za celé album).
- **Album:** 24 zamrzlých relikvií, 3 na jezero. Od 3. jízdy se v každé jízdě v 7. s vynoří jedna chybějící relikvie daného jezera; počítá se jen, když ji hráč objede.
- **Denní jezero:** od dokončení rybníka. Den (UTC) určuje jezero z odemčených a zvláštnost (krystalová horečka, dlouhá čepel, rychlé brusle, pole pokladů, klidný led). Cíl v mincích; první splnění za den dá 40 + 10 za každý další den série (max +70). Série se zlomí vynechaným dnem.
- **Výsledky:** počítadlo, mise s postupem, odměny, nová relikvie/oblek/jezero, osobní rekord, „ještě X mincí na Čepel 3“, tlačítko na nové jezero. Blokace tlačítek 0,7 s.

## Ekonomika (ověřeno `tools/human-sim.ts`, výstup `docs/game/SIM.txt`)
Simulace = autopilot se zpožděním reakce, pro každé řízení zvlášť (za prstem: prst na nejbohatším shluku ±10 jednotek; páčka: palec ±0,15 rad). Za prstem: všechna jezera za 13–14 min (slušný i pomalý hráč), dvě poloviny 26/42 min, páčka 26/28 min. Cílové mince v misích „mince za jízdu“ zvednuté (rybník 70→85 … kráter 380→480), splněné staré mise se převádějí. Autopilot plánuje lépe než člověk, skutečná doba bude delší (odhad 30–60 min), plus album, denní jezero a obleky. Výdělek za jízdu roste 65–80 → 220–270 mincí, žádné jezero neutíká (fjord 150–200).

## Platforma
CrazyGames SDK v3 v `src/platform/crazygames.ts` (build `VITE_PLATFORM=crazygames`). Basic: bez reklam, gameplayStart/Stop, happytime, loadingStop, muteAudio z portálu, jazyk z `systemInfo.locale`. Full (`VITE_CG_LAUNCH=full`): odměnová reklama „dvojnásobek mincí“ na výsledcích (vedle stejně velkého „Pokračovat“), midgame mezi jízdami (od 4. jízdy, nejdřív 3 min po startu). Lokální build bez SDK.
