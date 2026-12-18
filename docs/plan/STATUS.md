# Stav – Frostloop v1

Větev `release/v1` (z `proto/critic-fixes`), repozitář jen lokální `/home/claude/smycka`. Bez pushe a nasazení.

## Hotovo
- Logika plné verze: 8 jezer, 24 misí s odměnami, album, obleky, denní jezero, ukládání v2 s migrací (`src/game/logic`). Unit testy.
- Ekonomika laděná `node tools/human-sim.ts` (výstup `docs/game/SIM.txt`).
- Platforma: `src/platform` (lokální, CrazyGames Basic/Full).
- Vzhled Polar Night: `src/game/render` (lakes.ts, sprites.ts, scene.ts), `src/styles/main.css`, obrazovky `src/ui/screens.ts`, texty EN/CS.
- E2E `e2e/game.spec.ts` (6 testů).
- Výkon: `node tools/capture/perf.ts <url> 4` → 58+ fps ustáleně.

## Čeká (pořadí)
1. Kontrolní průchody (review, QA, vizuální, kritik „hratelná verze“) → `docs/review/`.
2. Obálky, videa, srovnání, texty → `submission/`.
3. Kritik „kontrola před odesláním“, opravy, finální `dist/`, `REPORT.md`, ukázka `/mnt/user-data/outputs/frostloop-ukazka.jpg`.

## Jak navázat
`npm run dev`, nebo `npx vite build && npx vite preview --port 4173`. Snímky: `node tools/capture/shots.ts http://127.0.0.1:4173/ /tmp/out` (SHOTS=lakes pro všechna jezera).
