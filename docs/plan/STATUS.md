# Stav – Frostloop v1

## Kontrola před odesláním (21. 12. 2026, větev `fix/qa-gate` z `release/v1`)
- Verdikt ODESLAT do Basic Launch (~70 %), bez blokeru kromě „odeslat jen `release/v1`“. Drobnosti opraveny (LOG 76), CG buildy znovu sestavené. Kontroly: lint, typecheck, 108 unit, build, 22/22 e2e.
- Čeká na Petra: iPhone (plynulost, zvuk, prst na bruslaři, výřez na šířku), nejslabší notebook/Android, QA nástroj v Developer Portalu, souhlas s merge a odesláním.

## Opravy po finální kritice (větev `fix/final-critic` z `release/v1` c7a5700, pushnuto, nemergováno)
- Hotovo: Major 1 koučink prvních tří jízd beze slov (pulzující cíl, duchová cesta, duchový palec, postrčení po 8 s) a dokreslení napůl nakreslené smyčky (LOG 69–71). Major 2 výkon: p95 při 4× zpomalení 6,8–10 ms (telefon) a 6,5–8,2 ms (desktop) proti 9,8–12,7 / 9,8–10,4 ms na `release/v1`, alokace ~110 → ~63 kB na snímek (LOG 72). Obálky bez „×5“, STORE.md s ovládáním „drž kdekoli“, video na výšku v okně telefonu (LOG 73). Telefon: kamera 1,2× místo 1,3×, vidět 98–99 % šířky jezera (LOG 74).
- Kontroly: lint, typecheck, 108 unit, build, 22 e2e (E2E_PORT 45717) zelené; dist/ a oba CrazyGames buildy přestavěné. Simulace `docs/game/SIM.txt` (koučink, kariéra). Prohlížeč `tools/capture/coach.ts`, výkon `tools/capture/frametime.ts`.
- Čeká na Petra: zahrát první tři jízdy na iPhonu (rozumí duchovému palci bez textu?), fps na telefonu, merge `fix/final-critic` (stojí na `release/v1`, který už obsahuje 2.5D a opravy po Codexu).
- Otevřené: měření na slabém zařízení (bez GPU tu nejde); QA nástroj CrazyGames.

## Opravy po druhém názoru Codexu (větev `fix/codex-review` z `release/v1`, pushnuto, nemergováno)
- Hotovo: poškozené uložení nespadne (validace po polích, záloha nečitelného uložení), uložení v5 s otevřenými jezery (staré uložení jezera nezavře), denní odměna jen za den po posledním vyplaceném, limit inicializace SDK 6 s, synchronní výjimka z reklamy = neúspěch a UI se obnoví, záloha za Canvas `roundRect()`. LOG 63–68.
- Kontroly: lint, typecheck, 100 unit, build, 21 e2e (E2E_PORT 45317) zelené. CrazyGames buildy přestavěné.
- Čeká na Petra: merge `fix/codex-review` do `release/v1`. Citlivá změna (ukládání, odměny): nezávislé review na Opusu před merge zatím neběželo.
- Otevřené: mimo zadání nic nového.


## Ovládání v3: směr k prstu (větev `feat/2-5d`, pushnuto, nemergováno)
- Hotovo: výchozí dotyk „Směr k prstu“ (držíš prst kdekoli a bruslař jede k němu), kamera sleduje bruslaře v obou osách (44 % výšky, 1,3× blíž), tečkovaná šipka na ledu, jednořádková nápověda EN/CS s piktogramem, myš stejně, migrace (`follow` → nové výchozí, stará páčka → `drag`), pět voleb v Nastavení. LOG 56–62.
- Kontroly: lint, typecheck, 74 unit, build, 19 e2e (E2E_PORT 43731) zelené. Simulace `docs/game/SIM.txt`: časy jezer a prahy hvězd platí beze změny ekonomiky.
- Čeká na Petra: zahrát na iPhonu (hlavně jestli nevadí, že jezero už není vidět celé na šířku, LOG 57). Snímek `docs/review/ovladani-v3.jpg`.

## 2.5D (větev `feat/2-5d`, z `feat/follow-steering` de56980, jen lokálně)
- Hotovo: three.js renderer (skloněná kamera, sledování na dotyku, low-poly bruslař s náklonem a vlající šálou, zářící stopa, výplň smyčky s vlnou, 3D poklady a nebezpečí s animací, 8 světlých jezer s obzorem), světlý HUD, 3D portréty obleků v obchodě, obálky a obě videa z 2.5D hry, CrazyGames buildy. LOG 48–55.
- Kontroly: lint, typecheck, 71 unit, build, 17 e2e zelené. Vizuální kontrola `docs/review/VISUAL-2-5d.md`, srovnání `docs/review/2d-vs-2-5d.jpg`.
- Čeká na Petra: zahrát na telefonu (fps na skutečné GPU tu ověřit nejde), rozhodnout 2D vs 2.5D (2D na `feat/follow-steering`).
- Otevřené: výkon na reálném středním Androidu; druhý názor Codexu na v4 migraci (z minula).


Větev `release/v1`, repozitář jen lokální `/home/claude/smycka`. Bez pushe a nasazení. Souhrn `docs/plan/REPORT.md`.

## Hotovo
- Plná verze: 8 jezer, 24 misí, vylepšení 3×8, 8 obleků, album 24 relikvií, denní jezero se sérií, ukládání v2, EN/CS, Polar Night na všech obrazovkách, hudba a zvuky, CrazyGames adaptér (Basic/Full).
- Ekonomika: `npm run sim` → `docs/game/SIM.txt`.
- Výkon: 60 fps, 58 fps při 4× zpomalení (`node tools/capture/perf.ts <url> 4`).
- Testy: 44 unit, 6 e2e, lint, typecheck, build – zelené.
- Kritika a nálezy: `docs/review/CRITIC-v1.md` (verdikt NEODESÍLAT do nezávislé kontroly a testu SDK).
- Balíček `submission/` (buildy, obálky, videa, compare.jpg, STORE.md). Náhled `dist/`. Ukázka `/mnt/user-data/outputs/frostloop-ukazka.jpg`.

## Opravy po kritice v1 (větev `feat/follow-steering`, LOG 39–47)
- M1: obíhání jen v prvních jízdách (1, 1, 0,6, 0,3, 0); slušný vs. pomalý 302 vs. 183 mincí/jízdu (myš), 283 vs. 208 (tažení); konec jezer 26,9 vs. 42–58 min.
- M2: hvězdy (3 nejlepší jízdy) + 2 mise odemykají, vylepšení od 5. úrovně 400–1 400, stopy čepele 0–3 200; slušný 26,9 min jezera, 39–41 min vylepšení.
- M3 + Petr (iPhone): výchozí dotyk = tažení (palec mimo dění), vedená první smyčka do 10 s (simulace 100 %, e2e 390×844 a 360×740), nápověda a čip mise nahoře.
- Jas: modrý soumrak místo černé, obálky bez rámečku a světlejší, video na šířku s větším UI, úvod 58–60 fps při 4×.
- Otevřené: volba „dvě poloviny“ je s novou ekonomikou pomalá (LOG 44); test s lidmi; Codex druhý názor na migraci v4.

## Čeká
1. Petr: potvrzení bodů „k potvrzení“ v LOG.md (název, jezera, ekonomika, zrušený test).
2. Nezávislý `game-critic` „kontrola před odesláním“ + Codex review citlivých částí (ukládání, odměny).
3. Test `submission/build-crazygames` v QA nástroji CrazyGames Developer Portalu.
4. Odeslání jen přes `portal-submit` s Petrovým souhlasem.
