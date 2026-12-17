# Stav – Frostloop (Smyčka)

Větev `proto/prototype-v1`, repozitář jen lokální (`/home/claude/smycka`).

## Hotovo
- Hratelný prototyp: 3 jezera, 3 vylepšení × 5 úrovní, mince, násobič smyčky, praskliny, sněhové koule, curlingový kámen, zlaté ryby, mise, ukládání postupu, EN/CS texty.
- Pocit: záblesk smyčky, odlet pokladů do počítadla, násobič s přestřelem, otřes podle násobiče, krátký hit-stop od ×3, střepy při přetržení, propadnutí ledu, sníh v zatáčkách, syntetizované zvuky, vibrace. Volby: otřesy 0–100 %, omezit blikání, zvuk.
- Ovládání: jedno tlačítko (výchozí) a dvě poloviny (volba). Myš, klávesnice, dotyk.
- Instrumentace `?debug=1`.
- Statický build `dist/` (relativní cesty), `dist/index.html`.
- Kontroly: lint, typecheck, 15 unit testů, 3 e2e testy (desktop i telefon s dotykem) – vše zelené.
- Fáze Design: 3 směry (title + hra, telefon + desktop), kontaktní archy `/mnt/user-data/outputs/sm-smer-{1,2,3}.jpg`, bible `docs/design/STYLE.md`, seznam obrázků `docs/design/assets/ASSETS.md`.
- Sebekritika hratelné verze `docs/review/CRITIC-hratelna-verze.md`.

## Čeká
- Petr: výběr směru vzhledu (brána vzhledu) a potvrzení názvu.
- Petr: test se 7 lidmi podle `docs/game/PROTOTYPE.md` (sekce Test) – rozhoduje o stavbě plné verze.
- Nezávislý `game-critic` na prototyp (tento běh ho neměl k dispozici).

## Další krok po testu
Když test projde: BRIEF.md podle skillu game-design, pak stavba plné verze podle vybraného směru. Když neprojde bod 1 nebo 4: přepnout výchozí ovládání na dvě poloviny a test zopakovat (přepínač už v Nastavení je).
