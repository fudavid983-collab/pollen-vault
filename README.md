# Pollen Vault

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/{owner}/{repo}/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/{owner}/{repo}/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Pollen Vault is a browser roguelike deckbuilder set in a subterranean seed bank. Plant Pollen, harvest it for burst damage, and chart a six-chamber route to the Gilded Regent. Canvas illustrations, card designs and synthesized audio were made for this game.

## Run it

```sh
node tools/serve.mjs
```

Open http://127.0.0.1:8080 in a desktop or mobile browser. The game uses local static files and starts in combat. Node is only needed to serve, test or package it. You can also serve `game/` from any static server.

- Click or tap cards to play them. Use **1–8** on a keyboard.
- Click **End turn** or press **Space** to resolve the displayed enemy intent, replenish energy and deal a fresh hand.
- **D** opens the deck. **?** opens the field guide. Use **Tab** and **Enter** for route and reward choices.
- Apply Pollen with Seed cards and cash it in with Harvest. The map branches through fights, elite encounters, caches and grafting benches. A win or defeat leads to a run summary and replay options.

The default expedition resumes on reload when browser storage is available. **New expedition** offers a fresh seed or a retry. Add `?seed=123` to play a reproducible separate expedition.

## Build and verify

Use Node.js 22.18+ and a local Chrome or Chromium installation. On Windows PowerShell, run the following from the repository root.

```powershell
npm.cmd ci
npm.cmd test
$env:MAKEFUN_OUTPUT_DIR = 'out'
node main.ts
```

Set `CHROME_PATH` when the browser is installed in a different location. The dependencies are only for the headless tests. `npm run screenshots` captures the four dossier images directly from real playthroughs. `node main.ts` copies the checked-in screenshots and game to the output directory and builds the official dossier.

The badge paths retain the official `{owner}/{repo}` template placeholders for a GitHub repository. The referral code is a template placeholder as well.

---

<sub>Prepared for [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
