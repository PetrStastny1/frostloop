# Bible vzhledu – Frostloop (před bránou vzhledu)

Platí pro všechny tři směry. Rozdíly směrů jsou v poslední sekci; po výběru se odstraní.

## Společné
- **Písmo:** systémové `system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`; čísla `font-variant-numeric: tabular-nums`. Velké číslo (skóre, násobič) `ui-rounded` tam, kde je. SF Pro se nepřibaluje. Fallback v buildu: Inter (OFL), samohostovaný.
- **Škála:** 13 / 15 / 17 / 20 / 22 / 34 / 54+ px. Tloušťky 600, 700, 800 (logo 800–900).
- **Mřížka 4 px**, mezery 8 / 12 / 16 / 20 / 24. Cíle dotyku min. 44 × 44 px. Hlavní tlačítko 60–64 px vysoké.
- **Ikony:** Lucide (ISC), čára 1,75–2,25 podle směru, jen v tlačítkách a HUD.
- **Herní plocha:** jezero vyplní obrazovku pod HUD (telefon 390 × 844: HUD 64–78 px nahoře, jezero zbytek; desktop: jezero na šířku). Žádné prázdné pruhy kolem.
- **Předměty se liší tvarem:** mince = kruh, drahokam = brus/šestiúhelník, poklad = kostka s kompasem, ryba = silueta pod ledem. Nebezpečí: koule = kruh se stopou pohybu, prasklina = paprsky.
- **Hrdinský okamžik:** uzavřená smyčka = zlatá výplň + obrys + rázová vlna + jiskry + poklady letí po oblouku do počítadla + násobič a zisk nad středem.
- **Pohyb:** tap 100–120 ms, panel 260 ms pružina (`cubic-bezier(.34,1.56,.64,1)`), násobič 180 ms back-ease, výplň smyčky 450–600 ms ease-out, otřes 0,2–0,65 traumy podle násobiče, hit-stop 60 ms jen od ×3. `prefers-reduced-motion` a volby otřesů/blikání.
- **Zvuk:** cinknutí po tónech pentatoniky (každý poklad o tón výš), měkký „whoomp“ při uzavření, akord od ×3, sklo při přetržení, hluboké žbluňknutí při propadnutí, škrábání bruslí podle zatáčení.
- **Portály:** angličtina výchozí, obálka jen s názvem hry, bez textu v obrázcích, jednotný styl předmětů.

## Směr 1 – Polar Night (doporučený)
- Paleta: led `#0c2543 → #040e1d`, světla pod ledem `rgba(90,220,255)` / `rgba(255,190,90)` / `rgba(140,120,255)` nízká průhlednost, text `#eaf4ff` / `#9fb6cc`, akce zlatá `#ffcf5a → #eba53a` (text na ní `#2b1800`, kontrast > 10:1), stopa `#7ee8ff`, série fialová `#b9a3ff` a zlatá `#ffd86b`.
- Materiály: aditivní záře na stopě, mincích a smyčce; HUD jako průsvitné „pilulky“ s rozmazáním 14 px (jediné místo s průsvitností).
- Rozvržení: HUD tři pilulky nahoře; úvod na telefonu logo nahoře, scéna uprostřed, akce dole; na desktopu logo a akce vlevo, scéna vpravo.

## Směr 2 – Alpine Morning
- Paleta: led `#f6e9e6 → #b8d6ea`, nebe `#8fb9e8 → #ffe8cf`, hory `#a9bfdc / #7f9cc4 / #4d6f9c`, text `#0d2540`, akce kobaltová `#1f5eff` (bílý text 5,4:1), stopa kobaltová, smyčka zlatá `#f2a93b`.
- Materiály: bez záře; stíny měkké modrošedé; HUD plný bílý pruh; panely bílé karty.
- Rozvržení: úvod na telefonu panorama hor nahoře, jezero dole, bílá karta s akcemi; desktop bílý boční panel 460 px vlevo.

## Směr 3 – Minimal Chart
- Paleta: papír `#ece7de`, voda `#d3dfdc` s vrstevnicemi `rgba(21,32,46,.075)`, inkoust `#15202e`, zlatá `#e9b330`, korálová `#e8664f`.
- Materiály: ploché tvary, tvrdé obrysy 2–4,5 px, žádná záře; bruslař jako šipka.
- Rozvržení: HUD jen typografie v rozích (skóre 34 px vlevo, kruhový časovač vpravo); úvod s obřím slovním logem „Frost / loop“ (druhé slovo obrysově), černé tlačítko se zlatým kolečkem.

## Úprava v1.1 (LOG 46)
Polar Night zesvětlený do modrého soumraku: led jezer má světlost zhruba 0,3–0,55 (dřív 0,05–0,2), pozadí stránky `#12304f`, viněta 0,28. Identita zůstává: zlatá smyčka, světla pod ledem, tmavé sklo HUD. Obálky ze stejného rendereru bez světlého rámečku jezera.
