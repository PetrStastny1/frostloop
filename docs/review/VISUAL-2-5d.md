# Vizuální kontrola 2.5D (feat/2-5d)

18. 12. 2026. Samostatný průchod po portu, srovnání s hity v Arcade na CrazyGames (Paper.io 2, Hole.io, Stone Grass: skloněná kamera, světlá scéna, čitelná postava, objekty s objemem). Snímky ze skutečné hry: telefon 390 × 844, desktop 1366 × 768, všech 8 jezer, úvod, obchod, obálky.

## Nálezy a co se s nimi stalo

| # | Nález | Závažnost | Stav |
|---|---|---|---|
| 1 | Stopa v barvě „frost“ (#7ee8ff) skoro mizí na světlém tyrkysovém ledu | major | opraveno: pruh stopy je barva stopy ztmavená k inkoustově modré, nad ním bílé jádro, kolem aditivní záře |
| 2 | Telefon: čip mise zakrývá horní okraj jezera i bruslaře u vzdáleného břehu | major | opraveno: na dotyku začíná vzdálený břeh pod čipem |
| 3 | Zlatá výplň smyčky se aditivně slila do bílé | major | opraveno: výplň normálním mícháním, vlna a jiskry navrch |
| 4 | Úvod na telefonu: logo a podtitulek splývají se sněhem | minor | opraveno: víc oblohy nad jezerem, inkoustový okraj loga, bílý podtitulek se stínem |
| 5 | Sníh od bruslí bílý na bílém ledu | minor | opraveno: modrý okraj vloček |
| 6 | Relikvie v ledové kostce malá | minor | opraveno: kostka 2,2× poloměr, glyf na tmavém disku |
| 7 | Telefon: spodních ~35 % obrazovky je sníh (zóna palce) | minor | zmírněno: chata, sněhuláci, smrky a kameny; jezero samo je na šířku obrazovky omezené (logika, svět 500 jednotek) |
| 8 | Zálohy sněhu na březích působí jako řada vatových koulí | minor | otevřené (styl, nezhoršuje čitelnost) |
| 9 | Bruslař na telefonu ~40 px vysoký, menší než postavy v Hole.io/Stone Grass | minor | otevřené: větší by na šířku 500 jednotek zakrýval poklady za sebou |

## Proti v1 (2D)
- Petrovo „shora je bruslař o ničem“: postava má tvář, čepici s bambulí, šálu, která vlaje, odraz bruslí a náklon do zatáčky.
- „Moc tmavé“: obálky mají průměrný jas 200–207 (cíl ≥ 115), hra na všech jezerech světlý soumrak.
- „Prst zakrývá bruslaře“: na telefonu je jezero v horních ~60 % obrazovky a kamera bruslaře drží nad 58 % výšky.

## Proti hitům
- Shoda: skloněná kamera, světlá scéna, objem a stíny, jasná postava na obálce (pravidla CG obálek).
- Slabší: jezero na telefonu menší než hrací plocha v Paper.io 2 (to roluje po velké mapě); bez skutečné GPU není ověřený výkon.
