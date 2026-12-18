# Balíček pro CrazyGames – Frostloop v1 (NEODESLÁNO)

Nic z toho nebylo nikam odesláno. Odeslání jen přes skill `portal-submit` po Petrově souhlasu.

| Soubor | Co to je |
|---|---|
| `build-crazygames/` | Build pro Basic Launch (SDK v3, bez reklam). Nahrát jako zip obsahu složky. |
| `build-crazygames-full/` | Build pro Full Launch (odměna „dvojnásobek mincí“, midgame). Až po postupu do Full Launch. |
| `covers/cover-1920x1080.jpg`, `cover-800x1200.jpg`, `cover-800x800.jpg` | Obálky 16:9, 2:3, 1:1 (+ PNG originály). Jediný text je název hry. Vykresleno skutečným rendererem hry (`tools/capture/cover.html`). |
| `video/frostloop-landscape-1920x1080.mp4`, `video/frostloop-portrait-1080x1620.mp4` | 17 s, 30 fps, H.264, bez zvukové stopy, první 1,5 s statická obálka, pak skutečná jízda (Noční fjord) z buildu. |
| `compare.jpg` | Obálka vedle snímků hry (kontrola, že obálka neslibuje jinou hru). |
| `STORE.md` | Název, popisy EN/CS, ovládání, technické údaje. |

Přegenerování: `npm run build:crazygames`, `npm run build:crazygames-full`; média: `npm run dev -- --port 5180 --host 127.0.0.1` a `npm run media -- http://127.0.0.1:5180 submission`.

Neověřeno v tomto prostředí: skutečné SDK CrazyGames (doména sdk.crazygames.com je tu blokovaná). Ověřeno jen, že při nedostupném SDK hra běží jako lokální build. Před odesláním otestovat v nástroji QA v CrazyGames Developer Portalu (preview) na desktopu i telefonu.
