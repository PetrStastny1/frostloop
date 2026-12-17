# Prototyp Frostloop (Smyčka)

Spuštění: `npm run dev`, nebo otevřít `dist/index.html` přes libovolný statický server (`npx vite preview`). Pro test přidat `?debug=1`.

## Pravidla v prototypu
- Bruslař jede sám. **Jedno tlačítko:** drž = zatáčí doleva po kruhu o poloměru 52, pusť = rovně. **Dvě poloviny** (Nastavení → Řízení): levá polovina / ←, A = doleva, pravá / →, D = doprava.
- Stopa má omezenou délku (vylepšení Čepel), nejstarší konec mizí a slábne.
- Když nový úsek stopy protne starší, vznikne smyčka a stopa začne znovu. Vše uvnitř se sebere: mince 1, drahokam 3, zlatá ryba 8, krát násobič (1–2 ×1, 3–5 ×2, 6–9 ×3, 10+ ×5).
- Prasklina uvnitř smyčky: led se propadne, obsah zmizí, série se nuluje.
- Koule / kámen přes otevřenou stopu: stopa se roztříští, série se nuluje. Náraz do bruslaře: pád 1,5 s.
- Odraz od břehu jezera nic nestojí.
- Jízda 35 s (první 30 s), vylepšení Výdrž až 60 s.
- 45 % nových shluků má „dvojče“ 100 jednotek vedle: jedna velká smyčka kolem obou dá ×3 až ×5, ale potřebuje delší stopu (Čepel).
- Série smyček bez přetržení barví stopu: modrá → fialová (2+) → zlatá (4+).

## Jezera
| Jezero | Novinka | Mise (obě odemknou další) |
|---|---|---|
| Rybník u vsi | mince, drahokamy, 2 pomalé koule | 5 v jedné smyčce · 40 mincí za jízdu |
| Horské jezero | 5 prasklin, rychlejší koule | 8 v jedné smyčce · 4 smyčky v řadě |
| Noční fjord | 3 zlaté ryby pod ledem, curlingový kámen | 3 zlaté ryby za jízdu · 10 v jedné smyčce |

## Kontrola ovládání (autopilot, 40 jízd po 45 s)
`node tools/control-check.ts`

| Jezero | Jedno tlačítko: mince / smyčky / přetržení | Dvě poloviny |
|---|---|---|
| Rybník | 96 / 7,7 / 2,0 | 101 / 8,0 / 1,5 |
| Hory | 141 / 7,5 / 2,6 | 142 / 7,5 / 2,5 |
| Fjord | 149 / 7,6 / 3,2 | 160 / 7,8 / 3,3 |

Čas do první smyčky je v obou 3,1–3,5 s. Závěr: s rozumným plánováním jedno tlačítko skoro nic nestojí (−1 až −7 % mincí). Autopilot ale nemá problém, který mají lidé: načasování a otáčení jen doleva. Proto zůstává jedno tlačítko výchozí a dvě poloviny jsou připravené jako přepínač pro test.

## Test se 7 lidmi (dělá Petr, arkady.md sekce 6)
1. Každému dát odkaz s `?debug=1` na jeho vlastním zařízení (aspoň 4 telefony), nic nevysvětlovat.
2. Po sezení klepnout v panelu na „Copy JSON“ a uložit. Panel ukazuje: čas do první smyčky (`first loop … s after load`), počet jízd, čas sezení.
3. Kritéria: (1) 5/7 uzavře první smyčku do 20 s, (2) 5/7 odehraje 3+ jízd a medián sezení ≥ 6 min, (3) 4/7 viditelně dělá velké smyčky a obchází praskliny, (4) nikdo jako hlavní výtku neřekne „nejde to ovládat“.
4. „Reset all“ v panelu vrátí hru na začátek pro dalšího hráče na stejném zařízení.
