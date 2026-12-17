# Kritik – režim „hratelná verze“ (sebekritika)

Build: `proto/prototype-v1`, `dist/index.html`. Hráno skriptovaným vstupem v Playwright na 1366 × 768 a 390 × 844 (snímky v `docs/review/shots/`), plus autopilot 240 jízd (`tools/control-check.ts`). **Upozornění:** tutéž hru jsem stavěl, posudek tedy není nezávislý, a pocit z ruky nejde změřit skriptem. Pass/fail kritéria z arkady.md (sekce 6) stojí na testu se 7 lidmi; ten jsem neudělal a nahradit ho nejde.

## Verdikt
**Jádro funguje – předběžně.** Mechanika je srozumitelná bez textu, uzavření smyčky je uspokojivé a čitelné, riziko (přetržení, praskliny) je vidět. Rozhoduje test s lidmi; do té doby nestavět plnou verzi.

## Co funguje
- **Prvních 10 s:** úvodní shluk 4 mincí přímo před bruslařem a čárkovaný kruh ukazují, kudy jet; autopilot uzavře první smyčku za 3,1–3,5 s, skriptovaný „hráč“ do 4 s (`shots/m-firstloop.png`). Kritérium 1 (smyčka do 20 s) vypadá splnitelně.
- **Odezva:** smyčka = záblesk výplně, rázová vlna, jiskry, poklady letí po oblouku do počítadla, „×2/×3“ vyskočí s přestřelem, otřes roste s násobičem, od ×3 krátký hit-stop a akord. Přetržení = střepy stopy + sklo. Odezva do jednoho snímku.
- **Smyčka hry:** souhrn s misemi a průběhem (33/40), svítící ceny vylepšení, první vylepšení po 1–2 jízdách. Jízda 30–35 s je dobrá délka pro „ještě jednu“.
- **Ovládání:** autopilot s jedním tlačítkem ztrácí proti dvěma polovinám jen 1–7 % mincí. Jedno tlačítko tedy rozhodování nebere.

## Nálezy
- **[major] Rozhodnutí „velká smyčka kvůli násobiči“ je slabé v prvních dvou jezerech.** Nejmenší kruh (poloměr 52) pojme celý shluk 4–7 pokladů, ×2–×3 je skoro zadarmo a ×5 (10+) bez delší čepele nejde. Částečně opraveno: 45 % shluků má dvojče 100 jednotek vedle (LOG č. 13). Ověřit testem (kritérium 3); když lidé dál krouží jen malé kruhy, zvýšit prahy násobiče (např. ×2 od 4, ×3 od 8) nebo přidat drobné mince mezi shluky.
- **[major] Praskliny skoro nerozhodují.** Kvůli pravidlu „ne uvnitř shluku“ (≥ 85 od středu) se autopilot propadne jen 0,1× za jízdu. Pro Horské jezero dát část prasklin cíleně mezi dvojčata shluků, aby velká smyčka musela obloukem kolem.
- **[major] Riziko ovládání u lidí (kritérium 4):** jen doleva znamená, že na cíl vpravo se jede přes 270° oblouk a u břehu se to láme. Skript to nezachytí. Přepínač „Dvě poloviny“ je připravený; kdyby test selhal v bodě 1 nebo 4, přepnout výchozí a test opakovat (postup z arkady.md).
- **[minor] Telefon:** bruslař má ~16 px, mince ~16 px. Čitelné, ale bez rezervy; v plné verzi zvětšit bruslaře a ikonu nebezpečí.
- **[minor] Odraz od břehu** dělá ostré lomy stopy; působí to spíš jako chyba než jako dovednost. Zvážit měkké stočení podél břehu.
- **[minor] Bez hudby** a bez zvuku dopadu jednotlivé mince do počítadla (cinkání běží podle plánu, ne podle dopadu).
- **[minor] Ekonomika** je laděná na autopilota (~100 mincí za jízdu). Člověk odhadem 30–60; po testu doladit ceny podle `recentRuns` z `?debug=1`.

## Co změnit v mechanice před testem
Nic dalšího: dvojčata shluků jsou už v buildu. Body o prasklinách a prazích násobiče řešit až podle dat z testu, aby se ladilo podle lidí, ne podle autopilota.
