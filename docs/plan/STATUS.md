# Stav – Frostloop (Smyčka)

Větev `proto/critic-fixes` (z `proto/prototype-v1`), repozitář jen lokální (`/home/claude/smycka`).

## Hotovo
- Hratelný prototyp: 3 jezera, 3 vylepšení × 5 úrovní, mince, násobič smyčky, praskliny, sněhové koule, curlingový kámen, zlaté ryby, mise, ukládání postupu, EN/CS texty.
- Pocit: záblesk smyčky, odlet pokladů do počítadla, násobič s přestřelem, otřes podle násobiče, krátký hit-stop od ×3, střepy při přetržení, propadnutí ledu, sníh v zatáčkách, syntetizované zvuky, vibrace. Volby: otřesy 0–100 %, omezit blikání, zvuk.
- Ovládání: dvě poloviny (výchozí) a jedno tlačítko (volba). Myš, klávesnice, dotyk.
- Opravy po nezávislé kritice (LOG.md body 15–24): tolerance chycení, start čeká na vstup s jistou první smyčkou, odezva při projetí mincí, přechod na odemčené jezero, přeladěný fjord, otočení telefonu, odlišná jezera, větší poklady na telefonu, hudba, blokace výsledků, nápověda po jízdách. Simulace `node tools/human-sim.ts`.
- Instrumentace `?debug=1`.
- Statický build `dist/` (relativní cesty), `dist/index.html`.
- Kontroly: lint, typecheck, 23 unit testů, 4 e2e testy (desktop i telefon s dotykem) – vše zelené.
- Fáze Design: 3 směry (title + hra, telefon + desktop), kontaktní archy `/mnt/user-data/outputs/sm-smer-{1,2,3}.jpg`, bible `docs/design/STYLE.md`, seznam obrázků `docs/design/assets/ASSETS.md`.
- Sebekritika hratelné verze `docs/review/CRITIC-hratelna-verze.md`.

## Čeká
- Petr: výběr směru vzhledu (brána vzhledu) a potvrzení názvu.
- Petr: test se 7 lidmi podle `docs/game/PROTOTYPE.md` (sekce Test) – rozhoduje o stavbě plné verze.
- Nezávislá kritika hotová (`/home/claude/research/frostloop-kritika.md`), změny 1–4 a 10 zapracované. Zbývají změny 5–9 (čitelná dvojčata, praskliny jako rozhodnutí, háčky na výsledcích, meta na 10+ min).

## Další krok po testu
Když test projde: BRIEF.md podle skillu game-design, pak stavba plné verze podle vybraného směru. Test spustit se dvěma polovinami jako výchozím ovládáním, jedno tlačítko jako druhá skupina.
