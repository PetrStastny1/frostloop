# Plán v1 – Frostloop

Cíl: plná první verze pro CrazyGames Basic Launch (zadání ředitele 18. 12. 2026), větev `release/v1` z `proto/critic-fixes`. Repozitář jen lokální, bez pushe a nasazení.

## Akceptační kritéria celku
1. Polar Night na všech obrazovkách (úvod, jezera, výsledky, vylepšení, album, denní, nastavení), telefon na výšku i na šířku, desktop.
2. 8 odlišných jezer s vlastním nebezpečím/pokladem, 3 mise na jezero, 2 odemknou další.
3. Ekonomika podle simulace: první vylepšení do 2–3 jízd, všechna jezera 30–60 min, žádný únik výdělku.
4. Denní jezero se sérií, album 24 relikvií, vylepšení a obleky.
5. Hudba a efekty, vypínače, ztlumení podle portálu a během reklamy.
6. Dvě poloviny (výchozí), jedno tlačítko, klávesnice; pauza Esc/P.
7. Ukládání s try/catch, migrace v1 → v2, hlášení „neukládá se“.
8. EN výchozí, CS podle jazyka portálu/prohlížeče.
9. CrazyGames adaptér (Basic bez reklam; Full s odměnou a midgame) + lokální adaptér, SDK volání jen v `src/platform`.
10. Build s relativními cestami, malé úvodní stažení (< 1 MB).
11. 60 fps na běžném telefonu, ≥ 50 fps při 4× zpomalení CPU; omezení pohybu.
12. Testy: unit (smyčka, tolerance, ekonomika, denní seed, migrace), e2e (první minuta telefon i desktop, bez chyb v konzoli).
13. Kritik „hratelná verze“ a „kontrola před odesláním“ bez blockerů; obálky, videa, srovnání, texty a balíček v `submission/` (neodesílat).

## Postup (jeden agent, balíčky za sebou)
V tomto běhu nešlo spouštět subagenty, role vývojáře, revieweru, QA, designéra a kritika dělal jeden agent jako oddělené průchody (LOG č. 25). Balíčky šly za sebou přímo do `release/v1` (bez worktree), každý s vlastním commitem a kontrolami:
1. Logika a obsah (jezera, mise, album, obleky, denní, ukládání v2) + unit testy + simulace ekonomiky.
2. Platforma (lokální + CrazyGames).
3. Vykreslení Polar Night (jezera, sprity, náhled smyčky, dvojčata, vítr, zóny).
4. UI a texty (všechny obrazovky, EN/CS), CSS.
5. E2E testy.
6. Výkon (vrstva ledu, sprity, adaptivní rozlišení).
7. Kontroly (review, QA, vizuální, kritik), opravy.
8. Obálky, videa, texty, balíček.
