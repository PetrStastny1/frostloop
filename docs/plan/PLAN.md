# Plán prototypu – Frostloop (Smyčka)

Cíl: do 3 dnů ověřit, jestli jádro (smyčka ze stopy kolem pokladů, ovládání jedním tlačítkem) baví, a souběžně připravit bránu vzhledu. Podklad: `/home/claude/research/arkady.md`, sekce 3 a 6.

Malý projekt (jedna oblast), řízený jako série balíčků bez worktree:

1. Logika (`src/game/logic/`): geometrie, simulace jízdy s pevným krokem, jezera, vylepšení, mise, autopilot. Unit testy včetně determinismu 60/144 Hz.
2. Kreslení a pocit (`src/game/render/`, `src/game/feedback/`).
3. Obrazovky a HUD (`src/ui/`, `src/app/`), ukládání, instrumentace.
4. Kontrola ovládání (`tools/control-check.ts`).
5. Design: 3 směry v `docs/design/variants/`, kontaktní archy.
6. Sebekritika hratelné verze.

## Akceptační kritéria prototypu
1. Jízda se ovládá jedním tlačítkem (myš, mezerník, dotyk); dvě poloviny jako volba.
2. Uzavřená smyčka sebere vše uvnitř, násobič 1–2 ×1, 3–5 ×2, 6–9 ×3, 10+ ×5.
3. Prasklina uvnitř smyčky propadne led a obsah zmizí; koule přetrhne otevřenou stopu; náraz do koule = pád 1,5 s.
4. 3 jezera s odemykáním přes mise, 3 vylepšení za mince, uložený postup.
5. Šťáva při smyčce, přetržení a propadnutí; otřes roste s násobičem.
6. `?debug=1` ukáže počet jízd a čas sezení z `localStorage`.
7. `dist/` funguje s relativními cestami.
