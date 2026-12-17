# Obrázky k vygenerování (Petr, ChatGPT / Codex)

Stav: návrh před bránou vzhledu, psaný pro **doporučený směr 1 Polar Night**. Když Petr vybere jiný směr, vymění se jen blok stylu (konec souboru), seznam zůstává. Prototyp ani mockupy žádné obrázky nepotřebují (vše je kreslené kódem); obrázky jsou pro plnou verzi a obálky.

Pravidla pro všechny: pohled **přímo shora** (kromě obálek a pozadí úvodu), světlo **shora zleva, studené měsíční + teplá záře zespodu**, žádný text, žádné vodoznaky, bez rámečku. PNG s alfou tam, kde je „ano“. Ukládat do `docs/design/assets/incoming/`.

## Seznam

| Soubor | Rozměr px | Alfa | Formát | Použití |
|---|---|---|---|---|
| lake-pond.webp | 2048 × 2048 | ne | WebP | led Rybník u vsi (pozadí jezera) |
| lake-mountain.webp | 2048 × 2048 | ne | WebP | led Horské jezero |
| lake-fjord.webp | 2048 × 2048 | ne | WebP | led Noční fjord |
| skater-sheet.png | 1024 × 1024 (8 snímků 256 × 512 ve 2 řadách) | ano | PNG | bruslař shora, cyklus jízdy |
| coin.png | 256 × 256 | ano | PNG | mince |
| gem.png | 256 × 256 | ano | PNG | drahokam |
| fish-gold.png | 512 × 256 | ano | PNG | zlatá ryba pod ledem |
| snowball.png | 256 × 256 | ano | PNG | sněhová koule |
| curling-stone.png | 256 × 256 | ano | PNG | curlingový kámen |
| crack-1.png … crack-3.png | 512 × 512 | ano | PNG | praskliny v ledu |
| relic-compass.png, relic-lantern.png, relic-watch.png, relic-key.png, relic-harmonica.png, relic-locket.png | 256 × 256 | ano | PNG | zamrzlé poklady (prvních 6 z 24 do alba) |
| title-backdrop-landscape.webp | 2560 × 1440 | ne | WebP | pozadí úvodní obrazovky, desktop |
| title-backdrop-portrait.webp | 1290 × 2796 | ne | WebP | pozadí úvodní obrazovky, telefon |
| cover-16x9.jpg | 1920 × 1080 | ne | JPG | obálka CrazyGames |
| cover-2x3.jpg | 800 × 1200 | ne | JPG | obálka CrazyGames |
| cover-1x1.jpg | 800 × 800 | ne | JPG | obálka CrazyGames |

Název „Frostloop“ se na obálky dosadí typograficky až potom (systémové písmo z bible), ne v generovaném obrázku.

## Blok stylu (vložit beze změny do každého promptu)

> Premium mobile game art, adult and elegant, not cartoonish or childish. A frozen lake at night seen from directly above. Deep navy-black clear ice with subtle frost texture, fine blade scratches and tiny frozen air bubbles. Soft glowing lights frozen deep under the ice in teal, amber and violet, very low intensity. Cold moonlight from the top left, warm golden glow from treasures. Materials: polished gold, faceted crystal, brushed brass, clear ice. Crisp edges, soft realistic shadows, no outlines, no text, no watermark, no frame.

## Dávka 1 – jezera (3 obrázky)
1. `lake-pond.webp`: [blok stylu] Seamless top-down texture of a small village pond frozen solid, dark teal ice, a few frozen reeds near one edge, faint under-ice glows. Even lighting across the whole image, no objects in the centre, 2048 × 2048, no transparency.
2. `lake-mountain.webp`: [blok stylu] Seamless top-down texture of a high mountain lake, blue-black ice with long pressure ridges and pale cold reflections, faint pink dawn tint in one corner. 2048 × 2048, no transparency.
3. `lake-fjord.webp`: [blok stylu] Seamless top-down texture of a deep fjord at night, nearly black ice with green and violet aurora reflections in soft bands, stronger under-ice glows. 2048 × 2048, no transparency.

## Dávka 2 – bruslař a nebezpečí (4 obrázky)
4. `skater-sheet.png`: [blok stylu] Sprite sheet, 8 frames in 2 rows of 4, each frame 256 × 512, of an adult ice skater seen from directly above, head at the top of each frame: dark navy wool coat, cream knit hat, long coral-red scarf trailing behind, arms swinging, a full stride cycle. Same scale and position in every frame, transparent background.
5. `snowball.png`: [blok stylu] A packed snowball seen from above, slightly irregular, soft blue shadow on the lower right, 256 × 256, transparent background.
6. `curling-stone.png`: [blok stylu] A polished grey granite curling stone with a brass handle, seen from directly above, 256 × 256, transparent background.
7. `crack-1.png`: [blok stylu] A star-shaped crack in clear ice seen from above, dark water visible in the fissures, thin bright white edges, 512 × 512, transparent background. (crack-2 a crack-3: stejný prompt, „a different crack pattern“.)

## Dávka 3 – předměty (6 obrázků)
8. `coin.png`: [blok stylu] A thick polished gold coin seen from directly above, embossed ring and a simple snowflake relief, bright specular highlight top left, 256 × 256, transparent background.
9. `gem.png`: [blok stylu] A cut aquamarine crystal seen from above, cyan to violet facets, one sharp sparkle, 256 × 256, transparent background.
10. `fish-gold.png`: [blok stylu] A golden koi-like fish seen from above as if under clear ice, slightly blurred and glowing warm, 512 × 256, transparent background.
11. `relic-compass.png`: [blok stylu] An antique brass compass with a red needle frozen inside a small clear ice cube, seen from above, 256 × 256, transparent background.
12. `relic-lantern.png`: [blok stylu] A small brass lantern with warm light frozen inside a clear ice cube, seen from above, 256 × 256, transparent background.
13. `relic-watch.png`: [blok stylu] An open gold pocket watch frozen inside a clear ice cube, seen from above, 256 × 256, transparent background.

## Dávka 4 – zbylé poklady (3 obrázky)
14. `relic-key.png`, 15. `relic-harmonica.png`, 16. `relic-locket.png`: [blok stylu] An antique brass {key | harmonica | heart locket} frozen inside a small clear ice cube, seen from above, 256 × 256, transparent background.

## Dávka 5 – úvod a obálky (5 obrázků)
17. `title-backdrop-landscape.webp`: [blok stylu] Wide cinematic view at a low angle over a frozen fjord at night, aurora in the sky, an adult skater carving a glowing golden loop around a cluster of gold coins and a frozen treasure chest on the ice, the left third of the image calm and dark for the logo. 2560 × 1440.
18. `title-backdrop-portrait.webp`: stejný prompt, „vertical composition, the top quarter calm and dark for the logo, the bottom quarter calm for buttons“, 1290 × 2796.
19. `cover-16x9.jpg`: [blok stylu] Game cover art: a glowing golden loop of light on dark ice enclosing gold coins, a crystal and a frozen compass, an adult skater exiting the loop with a coral scarf, sparks and a soft shockwave ring, one clear focal point in the centre, empty dark area at the top for the title. 1920 × 1080.
20. `cover-2x3.jpg`: stejný prompt, vertical composition, 800 × 1200.
21. `cover-1x1.jpg`: stejný prompt, square composition, 800 × 800.

## Bloky stylu pro ostatní směry (jen kdyby Petr vybral jiný)
- **Směr 2 Alpine Morning:** „Premium mobile game art, adult and clean. A frozen alpine lake on a crisp sunrise morning seen from directly above. Pale blue-white ice with white frost, long soft pink and peach sky reflections, gentle blue shadows. Bright, airy, high-key lighting from the top right. Polished gold and crystal objects with soft shadows. No outlines, no text, no watermark.“
- **Směr 3 Minimal Chart:** obrázky nepotřebuje kromě obálek: „Flat graphic illustration, premium editorial style, a lake drawn as a depth chart with thin contour lines on warm paper, a bold ink-black loop filled with flat ochre gold around simple geometric treasures, no gradients, no text.“
