# Kritika v1 – „hratelná verze“ a „kontrola před odesláním“

**Upozornění:** v tomto běhu nešlo spustit samostatného agenta `game-critic`. Kritiku dělal projektový manažer, který hru stavěl, jako oddělený průchod podle `game-critic.md` (LOG č. 25). Není tedy nezávislá. Skill `portal-submit` před skutečným odesláním vyžaduje nového nezávislého kritika – to tímto dokumentem nahradit nejde.

Hráno: build `dist/` v Chrome (Playwright), telefon 390×844 s dotyky (nový hráč, 3 jízdy, náhodné ťukání), desktop 1366×768 / 1440×900 / 800×450 s klávesnicí, telefon na šířku 844×390, čeština. Snímky `/tmp/np`, `/tmp/s4`, `/tmp/small` (ukázka v `/mnt/user-data/outputs/frostloop-ukazka.jpg`). Simulace `docs/game/SIM.txt`. Konzole bez chyb a varování ve všech sezeních (i e2e).

## Režim „hratelná verze“
**Jádro funguje.**
- První smyčka je jistá: start čeká na první dotyk, po obou stranách bruslaře leží shluk v nejmenším kruhu, nápověda „Hold left / Hold right“ je na polovinách obrazovky. Simulovaný nováček s náhodným ťukáním měl první ×2 do 3 s.
- Rozhodování: dvojčata (zlatá elipsa → ×3/×5), praskliny u okrajů shluků s červeným varováním před uzavřením, zlaté kroužky na pokladech uvnitř rozdělané smyčky, každé jezero přidá jeden nový problém.
- Odezva: záblesk zlaté smyčky, odlet pokladů do počítadla, násobič, otřes, hit-stop od ×3, zvuky po tónech; přetržení střepy a sklo.
- Další jízda: výsledky ukazují mise s postupem, odměny, „ještě X mincí na …“ nebo „můžeš koupit …“, nové jezero jako hlavní tlačítko.

## Režim „kontrola před odesláním“ (CrazyGames Basic Launch)

### Nálezy
- **[major → opraveno]** Na telefonu na šířku byly tlačítka výsledků pod okrajem panelu (nutné scrollovat). Opraveno: krátké výšky schovají statistiky a seznam misí.
- **[major → opraveno]** Panely obchodu/jezer/alba nešly na dotykovém telefonu posouvat (globální blokace touchmove). Opraveno: posun uvnitř panelu je povolený.
- **[major → opraveno]** Nápověda „Hold left/right“ zakrývala úvodní shluky a bruslaře. Posunuta do středu polovin.
- **[major → opraveno]** Na 4× zpomaleném CPU 13–20 fps. Opraveno (LOG č. 33): 58+ fps ustáleně.
- **[major, otevřené – proces]** Skutečné SDK CrazyGames nebylo možné spustit (doména blokovaná v prostředí). Ověřeno jen chování bez SDK. Před odesláním otestovat build `submission/build-crazygames` v QA nástroji Developer Portalu (desktop i telefon): gameplayStart/Stop, muteAudio, locale.
- **[major, otevřené – proces]** Kritika není nezávislá (viz výše). Před odesláním spustit nového `game-critic` podle `portal-submit`.
- **[minor]** Tmavá paleta (Polar Night) je podle Poki statisticky slabší pro proklik; obálky to vyvažují zlatým ohniskem a velkým názvem. Ověří CTR v Basic Launch.
- **[minor]** Ekonomika je laděná autopilotem se zpožděním reakce; skutečný čas do konce jezer odhaduji 30–60 min. Doladit podle dat z Basic Launch.
- **[minor]** Podobnost s Paper.io (uzavření stopou) je na první pohled možná; herně je to jiná hra (sběr pokladů do smyčky, bez soupeřů a teritoria). Obálka ukazuje poklady uvnitř smyčky, ne „zabírání území“.
- **[minor → opraveno]** „Nový rekord na tomto jezeře“ se ukazoval i u první jízdy na novém jezeře.

### Kontrola podle tvrdých pravidel (`/home/claude/research/portal-strategy.md`)
| # | Požadavek | Stav |
|---|---|---|
| 1–5 | velikost | 148 kB, 3 soubory, gzip ~40 kB |
| 7 | hratelné do 20 s | úvod za ~0,3–0,6 s lokálně |
| 8 | relativní cesty | ano (`base: './'`) |
| 9 | žádné externí požadavky | lokální build 0; CG build jen SDK |
| 12 | delta time | pevný krok 1/60, test 60/144 Hz |
| 13 | bez chyb | konzole čistá (e2e) |
| 15 | anonymní režim | e2e „browser that refuses storage“ |
| 16 | bez debug kódu | autoplay/capture jen v dev serveru, v buildu 0 výskytů |
| 17 | stránka se neposouvá | touchmove/wheel blokované mimo panely |
| 18–24 | zařízení, orientace, safe-area | telefon na výšku i šířku, desktop, 800×450, `env(safe-area-inset-*)` |
| 25 | user-select none | ano |
| 26 | zařízení přes SDK | `systemInfo.device.type`, jinak `pointer: fine` |
| 28–30 | pauza Esc/P, žádné vlastní fullscreen tlačítko | ano |
| 32–35 | zvuk iOS, ztlumení, reklamy | resume v pointerdown/touchend, vypínače, `muteAudio`, ztlumení během reklamy |
| 37–43 | SDK a reklamy | Basic bez reklam; Full: odměna vedle stejně velkého „Znovu na led“, fialová s ikonou filmu, odměna jen po `adFinished`; midgame mezi jízdami |
| 46 | jedna měna | ano (mince) |
| 48 | ne pro děti | dospělý noční styl, bez kreslených postaviček |
| 50 | angličtina výchozí, locale ze SDK | ano |
| 60 | ukládání | localStorage v2 s migrací |
| 62–64 | rovnou do hry, onboarding bez textu | jedno klepnutí „Skate“, první smyčka jistá |
| 70–72 | obálky a video | 3 obálky jen s názvem, 2 videa 17 s bez zvuku začínající obálkou |

### Verdikt
**NEODESÍLAT zatím** – ne kvůli hře, ale kvůli dvěma procesním krokům: (1) nezávislý kritik podle `portal-submit`, (2) test skutečného SDK v QA nástroji CrazyGames. Šanci na schválení v Basic Launch po těchto krocích odhaduji jako **střední až vysokou**: hra je originální, čitelná do 10 s, má obsah na 30–60 min, denní háček a vyladěný vzhled. Největší neznámá je reakce skutečných hráčů na ovládání (dvě poloviny) a CTR tmavé obálky.
