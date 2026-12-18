# Stav – Frostloop v1

Větev `release/v1`, repozitář jen lokální `/home/claude/smycka`. Bez pushe a nasazení. Souhrn `docs/plan/REPORT.md`.

## Hotovo
- Plná verze: 8 jezer, 24 misí, vylepšení 3×8, 8 obleků, album 24 relikvií, denní jezero se sérií, ukládání v2, EN/CS, Polar Night na všech obrazovkách, hudba a zvuky, CrazyGames adaptér (Basic/Full).
- Ekonomika: `npm run sim` → `docs/game/SIM.txt`.
- Výkon: 60 fps, 58 fps při 4× zpomalení (`node tools/capture/perf.ts <url> 4`).
- Testy: 44 unit, 6 e2e, lint, typecheck, build – zelené.
- Kritika a nálezy: `docs/review/CRITIC-v1.md` (verdikt NEODESÍLAT do nezávislé kontroly a testu SDK).
- Balíček `submission/` (buildy, obálky, videa, compare.jpg, STORE.md). Náhled `dist/`. Ukázka `/mnt/user-data/outputs/frostloop-ukazka.jpg`.

## Čeká
1. Petr: potvrzení bodů „k potvrzení“ v LOG.md (název, jezera, ekonomika, zrušený test).
2. Nezávislý `game-critic` „kontrola před odesláním“ + Codex review citlivých částí (ukládání, odměny).
3. Test `submission/build-crazygames` v QA nástroji CrazyGames Developer Portalu.
4. Odeslání jen přes `portal-submit` s Petrovým souhlasem.
