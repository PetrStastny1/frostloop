# Rozhodnutí – Smyčka / Frostloop

Formát: datum · otázka · rozhodnutí · důvod · stav.

## 2026-12-17

1. **Renderer: Canvas 2D, ne Three.js.** Hra je čistě shora (2D), laťka „Slice Master“ je o lesku a odezvě, ne o 3D. Canvas 2D s aditivním mícháním (`lighter`), gradienty a předpřipraveným ledem v offscreen canvasu zvládne záři, odlesky a částice za 60 fps i na telefonu; build má 55 kB JS (18 kB gzip) místo ~600 kB s Three.js; deterministická logika (pevný krok 1/60 s) zůstává oddělená od kreslení. Three.js by dávalo smysl jen pro skutečné 3D (kamera, stíny, odrazy) nebo post-processing bloom; bloom zatím nahrazují vrstvené tahy. Kdyby po bráně vzhledu vybraný směr potřeboval skutečný bloom nebo refrakci ledu, zvážit WebGL vrstvu jen pro efekty. · platí
2. **Stack** podle Parcel Pull: TypeScript 7, Vite 8 (`base: './'`), oxlint, `node --test`, Playwright. Jediná nová runtime závislost `lucide-static` (ISC) kvůli ikonám; do buildu jdou jen použité SVG. · platí
3. **Ovládání: výchozí jedno tlačítko** (drž = doleva, pusť = rovně), dvě poloviny obrazovky jako volba v Nastavení. Kontrola: stejný autopilot (`tools/control-check.ts`, 40 jízd × 3 jezera) získá s jedním tlačítkem o 1–7 % méně mincí než s dvěma polovinami, skoro stejný počet smyček a stejný čas první smyčky (3,1–3,5 s). Rozdíl je malý, jedno tlačítko je háček hry a portálová konvence. Autopilot ale není člověk: rozhodne test se 7 lidmi (arkady.md, kritérium 4). · k potvrzení testem
4. **Svět má pevnou kratší stranu 500 jednotek**, delší podle poměru obrazovky (max. 960). Na telefonu na výšku je jezero vysoké, na desktopu široké. Pravidla a rychlosti jsou v jednotkách světa, takže obtížnost je stejná; na desktopu je jen víc místa do šířky. · platí
5. **První jízda: shluk 4 mincí přímo před bruslařem a čárkovaný kruh** (jen v úplně první jízdě, do první smyčky). Bez kruhu první pokus často chytil jen 2 ze 4 mincí, protože nejmenší kruh má poloměr 52 jednotek. · platí
6. **Praskliny nikdy uvnitř shluku** (min. 85 jednotek od středu nového shluku). Prasklina uvnitř by shluk udělala nechytatelným; na okraji je to rozhodnutí. · platí
7. **Mise: 2 na jezero, obě odemknou další jezero** (rozsah prototypu podle arkady.md). Čísla: rybník 5 v jedné smyčce a 40 mincí za jízdu; hory 8 v jedné smyčce a 4 smyčky v řadě; fjord 3 zlaté ryby a 10 v jedné smyčce. · k doladění testem
8. **Vylepšení 3 × 5 úrovní**: čepel (stopa 520 → 1060), brusle (rychlost 170 → 240), výdrž (35 → 60 s). Ceny 15–230. Autopilot vydělá ~100 mincí za jízdu, člověk odhadem 30–60 (odhad). · k doladění testem
9. **Instrumentace jen lokálně** (`localStorage` klíč `smycka.playtest.v1`): počet sezení, čas sezení (jen viditelná stránka), počet a délka jízd, čas do první smyčky, posledních 60 jízd. Panel za `?debug=1` s exportem JSON. Nic neodchází ze zařízení. Před odesláním na portál panel odstranit (Poki pravidlo č. 16 v portal-strategy.md). · platí pro prototyp
10. **Anglický název: Frostloop** (pracovně Smyčka). Ověřeno hledáním 17. 12. 2026: nenašel jsem hru „Frostloop“; existují jam hry „Lasso Lake“ (itch.io) a „Loop Skate“ (LD47) a „Loop Skater“, proto ne „Loop Lake“/„Lasso Lake“. Před vydáním ověřit ochranné známky a obchody. · k potvrzení Petrem
11. **Repozitář jen lokální** `/home/claude/smycka`, větev `proto/prototype-v1` (na `main` se necommituje). Žádný GitHub, push ani nasazení (zadání ředitele). · platí
12. **Brána vzhledu: doporučuji směr 1 Polar Night.** Důvody v `docs/design/variants/README.md`. Výběr dělá Petr. · čeká na Petra
13. **Dvojice shluků (45 % nových shluků, 100 jednotek od sebe).** Sebekritika ukázala, že bez nich se skoro vždy vyplatí nejmenší kruh kolem jednoho shluku a rozhodnutí „velká smyčka kvůli násobiči“ (kritérium 3 testu) by v prvních jezerech chybělo. Smyčka kolem obou potřebuje ~520+ jednotek stopy, takže dává smysl vylepšovat Čepel. · k ověření testem
14. **Role kritika a designéra dělal tentýž agent** (v tomto běhu nebylo možné spustit samostatné subagenty). Sebekritika v `docs/review/CRITIC-hratelna-verze.md` proto není nezávislá; před stavbou plné verze ji zopakovat nezávislým `game-critic`. · otevřené

## 2026-12-18 – opravy po nezávislé kritice (`/home/claude/research/frostloop-kritika.md`)

15. **Výchozí ovládání: dvě poloviny** (dotyk vlevo/vpravo, na desktopu ←/→ nebo A/D), jedno tlačítko zůstává v Nastavení. Nahrazuje bod 3: simulace se zpožděním reakce 0,15 ± 0,08 s dává s dvěma polovinami 85 mincí za jízdu na rybníku, s jedním tlačítkem 54. Staré uložené hry si volbu nechávají. · platí, ověřit testem se 7 lidmi
16. **Tolerance chycení:** věc se počítá, když se smyčky dotkne aspoň okrajem (střed blíž než poloměr věci + 8 jednotek od hrany smyčky). Okno načasování pro shluk 4 mincí před bruslařem 0,29 s → 0,53 s (`tools/human-sim.ts`). Magnet z kritiky jsem nedělal, flyery už mince odnášejí. · platí
17. **Start čeká na první vstup** a po obou stranách bruslaře leží shluk 4 mincí přesně v nejmenším kruhu doleva i doprava. První podržení tak vždy uzavře smyčku s ×2 bez ohledu na reakční dobu. Nahrazuje bod 5 (čárkované kruhy jsou teď kolem obou shluků, jen v první jízdě). · platí
18. **Projetí mincí bez smyčky** dá odezvu: mince se zatřese, kolem ní se rozběhne čárkovaný kruh, tiché cinknutí, v prvních dvou jízdách do první smyčky i nápis „Circle it“. · platí
19. **Odemčené jezero je hned další cíl:** `applyRun` přepne `progress.lake` na nové jezero a hlavní tlačítko výsledků ukáže jeho název s ikonou přehrát. · platí
20. **Přeladění fjordu kvůli misi „10 v jedné smyčce“:** shluky 6–11 věcí (dřív 5–9), cíl 18 věcí, 4 zlaté ryby (dřív 3). Simulace, slušný hráč (reakce 0,15 ± 0,08 s, dvě poloviny), 120 jízd na jezero: rybník 98 % / 99 %, hory 74 % / 77 %, fjord ryby 38 % a 10 v jedné smyčce 64 % jízd. Pomalý hráč (0,25 s) 30 % u „10 v jedné smyčce“. Čísla misí beze změny. Výdělek ve fjordu je vyšší (≈ 250 mincí za jízdu), ekonomiku vylepšení jsem neměnil. · k doladění testem
21. **Otočení telefonu za jízdy** otočí celé jezero o 90° (tuhá rotace, tvary shluků i stopy zůstanou) a jízdu pozastaví. · platí
22. **Jezera se liší na první pohled:** rybník tyrkysové poledne se sněhem a rákosím, hory fialový soumrak s odrazy štítů a balvany, fjord noc s polární září a hvězdami. Na malých obrazovkách (měřítko < 0,9) se poklady a bruslař kreslí 1,3× větší; logické poloměry se nemění. · platí
23. **Hudba přes Web Audio** (84 BPM, Am9–Fmaj7–C–G, pad, basa, arpeggio, při sérii ×2+ vyšší vrstva). Vypínač na úvodní obrazovce a v Nastavení (`settings.music`), při skryté stránce se zvuk pozastaví. · platí
24. **Výsledky blokují tlačítka 0,7 s** proti ťuknutí, které dobíhá z jízdy. · platí

## 2026-12-18 – plná verze v1 (`release/v1`)

25. **Role bez subagentů.** V tomto běhu nebyl k dispozici nástroj na spouštění subagentů. Projektový manažer proto dělal vývoj, review, QA, vizuální kontrolu i kritiku sám jako oddělené průchody s vlastními zápisy v `docs/review/`. Nezávislost kontrol je tím omezená; před odesláním na portál doporučuji nezávislého kritika (skill portal-submit). · otevřené
26. **8 jezer místo 6** (koncept počítal s 8): rybník, hory (praskliny), borové jezero (závěje, jantar), fjord (ryby, kámen), ledovec (vítr), kanál (díry, puky), polární záře (plovoucí koule), kráter (vše). Každé jiná barva světel a břeh. · k potvrzení
27. **3 mise na jezero, 2 odemknou další**, každá mise dává mince, všechny tři na vybraných jezerech oblek. Poslední cíl („všechna jezera“) vede dál do alba, denního jezera a obleků, žádná mise není „skoro nesplnitelná“ (nejtěžší má u slušného hráče 3–15 % na jízdu a je třetí, nepovinná). · k doladění daty z portálu
28. **Ekonomika** laděná simulací se zpožděním reakce: slušný hráč 23 min, pomalý 38 min do konce jezer (`docs/game/SIM.txt`). Základní čepel 650 (kritika bod 5), aby smyčka kolem dvojčat šla bez vylepšení. Díry a puky ztlumené, protože v simulaci přetrhávaly stopu 10× za jízdu. · k doladění daty
29. **Praskliny jako rozhodnutí:** část prasklin vzniká 66–76 jednotek od středu nového shluku (vně nejmenšího kruhu) a zmizí se shlukem; během kreslení smyčky prasklina uvnitř bliká červeně, poklady uvnitř dostanou zlatý kroužek. · platí
30. **Denní jezero** podle UTC dne, z odemčených jezer, se zvláštností; odměna 40 + 10/den série (max 7). Bez backendu, stejné pro hráče se stejnými odemčenými jezery. · platí
31. **Album 24 relikvií**, ikony Lucide (ISC) v zamrzlé kostce; jedna relikvie za jízdu od 3. jízdy. · platí
32. **Debug panel a lokální instrumentace odstraněny** (požadavek portálu „žádný debug kód“). Test se 7 lidmi z prototypu se tím ruší; Petr rozhodování delegoval, data přinese Basic Launch. · k potvrzení
33. **Výkon:** led je samostatný canvas pozicovaný CSS (škrábance se kreslí přímo do něj), otřes obrazovky je CSS transformace, poklady a zóny jsou předkreslené sprity, HUD zapisuje do DOM jen při změně, rozlišení se samo sníží (1 → 0,8 → 0,65 → 0,5 násobek DPR), když průměr snímků klesne pod 55 fps. Měření `tools/capture/perf.ts` (Chrome headless, kráter, telefon 390×844 DPR 2): bez zpomalení 60 fps, při 4× zpomalení CPU 58 fps ustáleně. · platí
34. **CrazyGames SDK se načítá dynamicky jen v buildu `VITE_PLATFORM=crazygames`**; lokální/preview build nedělá žádný externí požadavek. Basic Launch build je bez reklam (`VITE_CG_LAUNCH` nenastaveno), Full přidá odměnu „dvojnásobek mincí“ a midgame. · platí
35. **HUD pilulky během jízdy bez živého rozmazání** (backdrop-filter se nad měnícím se ledem počítá každý snímek); na úvodu a v panelech rozmazání zůstává podle bible. · platí

## 2026-12-18 – řízení za prstem (`feat/follow-steering`)

36. **Výchozí řízení za prstem** (hráč nesnášel „drž polovinu obrazovky“). Bruslař míří na tečnu kružnice o poloměru 58 kolem prstu, takže prst podržený na shluku ho objede; dotah 0,45 rad do plného zatočení, změna zatočení max 7/s, mrtvá zóna 34 jednotek, po zvednutí prstu drží oblouk. Myš řídí po prvním kliknutí v jízdě, šipky ji přeberou do dalšího kliknutí. Volby: páčka, dvě poloviny, jedno tlačítko. · platí
37. **Migrace uložených her (verze 3):** „dvě poloviny“ ze staré verze se nedají odlišit od výchozího nastavení, proto se mění na řízení za prstem; „jedno tlačítko“ zůstává. Od verze 3 se ukládá jen skutečná volba. · platí
38. **Ekonomika po změně řízení:** simulace ukazuje s řízením za prstem 1,3–2,2× víc mincí za jízdu a konec jezer za 13 min místo 23. Zvedl jsem jen cíle misí „mince za jízdu“ (dvě poloviny a páčka zůstávají dohratelné: 26–42 min). Zvednutí misí na smyčky a úlovky by dvě poloviny zablokovalo, a délku kariéry za prstem téměř nezměnilo. Autopilot za prstem je horní hranice (zná nejlepší shluk), skutečné hraní bude delší. · k doladění daty z portálu

