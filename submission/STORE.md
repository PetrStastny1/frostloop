# Frostloop – texty pro CrazyGames (připraveno, NEODESLÁNO)

## Název
Frostloop

## Kategorie / tagy (návrh)
Casual · Arcade · Skill · Relaxing · 1 player · Mobile friendly

## Krátký popis (EN)
Skate glowing loops around frozen treasure on twilight ice. Close the loop, keep everything inside.

## Popis (EN)
Frostloop is a skating arcade game. Your skater glides on their own and heads wherever you hold your finger or point the mouse, and the blade leaves a glowing trail. Cross your own trail to close a loop, and every coin, crystal and frozen relic inside flies into your pocket. Bigger loops pay bigger multipliers, but the trail only stretches so far, snowballs can snap it, and thin ice gives way if you circle a crack.

- Eight frozen lakes, each with its own twist: thin ice, snowdrifts, golden fish under the ice, wind gusts, fishing holes and hockey pucks, drifting aurora orbs.
- Earn up to three stars on every lake and finish its missions to open the next one. Upgrade your blade, skates and stamina, and collect eight skater outfits and eight blade trails.
- A collection album of 24 frozen relics to find.
- A new Daily Lake every day with its own twist and a streak to keep.
- Plays in portrait and landscape, on phone and desktop. Progress is saved in your browser.

## Ovládání (EN)
Phone and tablet: hold your finger anywhere on the screen and the skater heads toward it. Move your finger around the skater to carve a loop. In your first runs a ghost finger shows the way round the treasure, and your first loop is guided.
Desktop: click, then steer with the mouse (the skater heads for the cursor); ← / → or A / D also turn. Esc or P pauses.
Options in Settings: drag (floating joystick), finger (the skater follows your fingertip), two screen halves (hold left or right to turn), one button (hold anywhere to turn left).

## Popis (CS, pro případnou lokalizaci)
Frostloop je bruslařská arkáda. Bruslař jede sám a míří tam, kde držíš prst nebo kam ukazuje myš, a čepel za sebou nechává zářící stopu. Když stopu protneš, uzavřeš smyčku a všechno uvnitř je tvoje. Větší smyčka znamená větší násobič, jenže stopa má omezenou délku, sněhové koule ji přetrhnou a tenký led se pod smyčkou kolem praskliny propadne. Osm zamrzlých jezer s hvězdami a misemi, vylepšení, obleky, barevné stopy, album 24 relikvií a každý den nové denní jezero.

## Technické údaje
- Engine: vlastní TypeScript (Vite), 2.5D přes three.js (MIT, přibalený v buildu, žádné CDN) se skloněnou kamerou, HUD a menu v DOM.
- Velikost buildu: ~750 kB (gzip ~200 kB), 4 soubory, relativní cesty; three.js je samostatný soubor načítaný souběžně se SDK.
- Orientace: obě (hra se přizpůsobí, nezamyká se).
- Jazyky: angličtina (výchozí), čeština (podle locale SDK nebo prohlížeče).
- SDK: CrazyGames HTML5 SDK v3 (gameplayStart/Stop, happytime, loadingStop, muteAudio, locale, device). Basic Launch build bez reklam.
- Ukládání: localStorage (try/catch; v anonymním režimu hra jede a upozorní, že neukládá).
- AI: modely a textury jsou postavené a kreslené kódem (three.js primitiva, Canvas), žádné generované bitmapy; ikony Lucide (ISC).
