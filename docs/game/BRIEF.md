# Frostloop – zadání plné verze (v1)

Navazuje na `PROTOTYPE.md`, nezávislou kritiku `/home/claude/research/frostloop-kritika.md` a schválený směr vzhledu Polar Night (`docs/design/STYLE.md`, `/mnt/user-data/outputs/sm-smer-1.jpg`).

## Jádro
Bruslař jede sám. Výchozí řízení „Tažení“: na dotyk palec kamkoli (typicky dole) a bruslař zatáčí směrem tahu (plovoucí páčka), takže prst nezakrývá dění; na počítači jede za kurzorem po prvním kliknutí (jako Paper.io). Po zvednutí prstu drží bruslař svůj oblouk. V prvních dvou jízdách bruslař sám objede shluk (pomoc 1, 1, 0,6, 0,3, pak 0) a do první smyčky ho držený palec, ťuknutí nebo tah ke shluku dovede kolem úvodních mincí (nejpozději po 2,5 s); pak smyčky kreslí hráč. Klávesy ←/→, A/D fungují vždy. Volby v Nastavení: za prstem (bruslař míří na špičku prstu), dvě poloviny obrazovky, jedno tlačítko (drž kdekoli = doleva). Stopa má omezenou délku. Když se stopa protne, vznikne smyčka a vše, čeho se smyčka dotkne aspoň okrajem, je sebráno. Násobič 1–2 ×1, 3–5 ×2, 6–9 ×3, 10+ ×5. Prasklina uvnitř smyčky = propadnutí (nic, série se nuluje). Koule, kámen nebo puk přes otevřenou stopu ji přetrhne, náraz do bruslaře = pád 1,5 s. Jízda 30 s (první), pak 35–62 s podle Výdrže.

Čitelnost (kritika, body 5 a 6): dvojčata shluků mají společnou zlatou čárkovanou elipsu; poklady uvnitř rozdělané smyčky mají zlatý kroužek, prasklina uvnitř rozdělané smyčky bliká červeně ještě před uzavřením.

## Jezera (8) – každé má vlastní nebezpečí nebo poklad
| # | Jezero | Novinka | Mise (další jezero: 2 mise + 2 hvězdy) |
|---|---|---|---|
| 1 | Village Pond | mince, krystaly, 2 pomalé koule | 6 v jedné smyčce · 3 v řadě · 6 smyček |
| 2 | Mountain Lake | praskliny (statické a u okraje shluků) | 8 v jedné smyčce · 4 v řadě · 4 čisté smyčky |
| 3 | Pine Lake | závěje zpomalí bruslaře, jantar (4) | 5 jantarů · 7 smyček · 9 v jedné smyčce |
| 4 | Night Fjord | zlaté ryby pod ledem (8), curlingový kámen | 2 ryby · 10 v jedné smyčce · 4 v řadě |
| 5 | Glacier Bay | poryvy větru (ohlášené 1,2 s předem) | 12 krystalů · 5 smyček před 1. přetržením · 10 v jedné smyčce |
| 6 | Frozen Canal | rybářské díry (podrazí), rychlé puky | 9 smyček · 4 v řadě · 4 jantary |
| 7 | Aurora Lake | koule polární záře plují (5) | 3 koule · 10 v jedné smyčce · 4 čisté smyčky |
| 8 | Star Crater | vše dohromady | 4 smyčky před 1. přetržením · 2 ryby · 12 v jedné smyčce |

Každá mise má odměnu v mincích. Všechny 3 mise na jezeře 2, 4 a 7 dají oblek.

## Meta
- **Hvězdy:** skóre jezera = součet 3 nejlepších jízd, 3 hvězdy za prahy (rybník 100/200/330 … kráter 520/1050/1600).
- **Vylepšení** 3 × 8 úrovní (Čepel 650→1240, Brusle 170→240, Výdrž 35→62 s). Ceny 12–140 do 4. úrovně, pak 400–1 400 (celkem 11 070).
- **Stopy čepele:** 8 barev, 0–3 200 mincí (celkem 10 550), dlouhodobé utrácení po vylepšeních.
- **Bruslař:** 8 obleků (4 za mince, 3 za dokončená jezera, 1 za celé album).
- **Album:** 24 zamrzlých relikvií, 3 na jezero. Od 3. jízdy se v každé jízdě v 7. s vynoří jedna chybějící relikvie daného jezera; počítá se jen, když ji hráč objede.
- **Denní jezero:** od dokončení rybníka. Den (UTC) určuje jezero z odemčených a zvláštnost (krystalová horečka, dlouhá čepel, rychlé brusle, pole pokladů, klidný led). Cíl v mincích; první splnění za den dá 40 + 10 za každý další den série (max +70). Série se zlomí vynechaným dnem.
- **Výsledky:** počítadlo, mise s postupem, odměny, nová relikvie/oblek/jezero, osobní rekord, „ještě X mincí na Čepel 3“, tlačítko na nové jezero. Blokace tlačítek 0,7 s.

## Ekonomika (ověřeno `tools/human-sim.ts`, výstup `docs/game/SIM.txt`)
Simulovaní hráči: slušný (reakce 0,15 s, pohled každých 0,1 s, rozptyl ±10) a pomalý (0,32 s, 0,25 s, ±20); s myší kreslí prstem kruh kolem shluku, s páčkou míří po tečně. 16 kariér, medián. Výchozí tažení: slušný všechna jezera 26,9 min, vše vylepšeno 41,4 min; pomalý 42,3 / 57,9 min. Myš: slušný 26,9 / 38,8, pomalý 58,4 / 64,6. První vylepšení po 1. jízdě. Výdělek slušného hráče za jízdu ~90 (rybník) → ~330 (kráter). Nováček na telefonu: první smyčka do 10 s ve 100 % (držení, ťukání i náhodné tahy). Lidé neověřeni.

## Platforma
CrazyGames SDK v3 v `src/platform/crazygames.ts` (build `VITE_PLATFORM=crazygames`). Basic: bez reklam, gameplayStart/Stop, happytime, loadingStop, muteAudio z portálu, jazyk z `systemInfo.locale`. Full (`VITE_CG_LAUNCH=full`): odměnová reklama „dvojnásobek mincí“ na výsledcích (vedle stejně velkého „Pokračovat“), midgame mezi jízdami (od 4. jízdy, nejdřív 3 min po startu). Lokální build bez SDK.
