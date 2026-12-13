# Q18 report · Pollen Vault

## Game and controls

Pollen Vault is an original browser roguelike deckbuilder set in a subterranean seed bank. A Pollen card prepares the enemy for a Harvest attack, while blocking on the right turn preserves vitality. A six-chamber run offers branching routes, card drafts, elites, relic caches, healing and permanent card upgrades. The final chamber houses the Gilded Regent, who changes intent patterns in Royal Fury. Both endings show the expedition record and offer a same-seed retry or a fresh run.

From the project root, run `node tools/serve.mjs` and open http://127.0.0.1:8080. Click or tap cards or use **1–8**. Press **Space** or click **End turn** to act on the enemy telegraph. **D** opens the deck, **?** opens the field guide, and **Tab** plus **Enter** works for room, draft and relic choices. The default expedition saves in browser storage when available.

## Official requirements and scope

The public API and kit were fetched through `http://127.0.0.1:7890`. The API returned an open competition and `entry_fee: null`. The kit gives the opening as **2026-12-13 00:00 China Standard Time (UTC+08:00)**. The API gives the deadline as **2026-12-14 00:00 China Standard Time**. The current Codex session began at **2026-12-13 08:06:04.682 China Standard Time**, according to the local session record. Build work stayed in that session.

The official kit adds a root `main.ts` for Node 22.18+, the unchanged dossier builder, deterministic packaging, an OSI license and screenshot size limits. This pass applies them to the local deliverables. The API and kit references are available here. [Official requirements](https://make.fun/api/competitions/best-roguelike-deckbuilder-game-20261212-1600/requirements) · [Official kit](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600/kit)

| Requirement | Local evidence |
| --- | --- |
| Original complete deckbuilder | `game/catalog.js`, `game/expedition.js`, `game/illustration.js` and the original UI and audio code. |
| First screen shows deck, hand, energy, intent and room map | `01-nursery.jpg` and headless first-frame assertions. |
| Branches, card rewards, elites, relics, grafts, boss, victory and defeat | Alternate routes in the playthroughs below. Screenshots document opening, boss and both endings. |
| Desktop keyboard and mouse | Card shortcuts, end-turn key, deck, guide, mouse controls and route clicks exercised in headless Chrome. |
| Mobile | Touch playthroughs at 520 × 1080 and 390 × 844. These are emulated touch viewports. |
| Static browser game and local references | Seven loopback static file loads per boot. Zero external requests and zero additional requests during the full runs with Chromium offline after boot. |
| Kit output and deterministic packaging | `main.ts` copies the game and captures and calls the kit's `buildDossier`. Two independent output trees matched byte for byte. The vendored builder's SHA-256 matched the kit copy. |
| Screenshot gate | Four complete JPEG renders captured directly from browser play. All pass the local count, dimensions, name and byte-size checks. |
| License and README badges | MIT license. The README uses the three official badge template URLs. `{owner}/{repo}` and `{referral_code}` remain placeholders for a future GitHub identity and referral code. |
| Local Git and session timing | Initial build commit below. The official transcript gate evaluates uploaded logs and was outside this local pass. |
| Formal entry and platform-side checks | Public repository or signed source bundle, transcript upload, wallet signing, submission, and sealed grading are formal-entry steps. This pass was local only. |

No entry fee was paid. No formal submission, push, account registration, wallet action or shutdown was performed. The two public downloads required no CAPTCHA.

## Headless self-test

Node.js 24.16.0, Chrome 159.0.8154.59, Playwright Core 1.65.2. The suite passed against both `game/` and `out/game/`. Every run had zero console errors, warnings, page exceptions, failed requests, external requests and gameplay requests.

| Run | Viewport | Result | Evidence |
| --- | --- | --- | --- |
| Desktop keyboard and mouse victory | 1280 × 880 | Victory · 62/66 vitality | Cache, elite, heal, boss and save/resume |
| Mobile touch victory and graft | 520 × 1080 | Victory · 31/66 vitality | Alternate route, one card graft, elite and boss |
| Compact mobile touch victory | 390 × 844 | Victory · 62/66 vitality | Cache, elite, heal and boss via touch |
| Desktop defeat and retry | 1280 × 880 | Defeat · 0/66 vitality | Zero vitality, defeat summary and same-seed retry |

A Chromium canvas acceleration issue on this machine initially made the specimen art, card symbols and room connections disappear. The game now uses software-backed 2D canvas contexts, and the self-test checks for painted pixels in all three areas before capturing.

## Screenshots and dossier

The four JPEGs live under `screenshots/` and are copied byte for byte to `out/screenshots/`. The first by name is the cover.

| File | Pixels | Bytes | Scene |
| --- | --- | ---: | --- |
| `01-nursery.jpg` | 1280 × 880 | 175,092 | Opening battle with deck, hand, energy, enemy intent and full map |
| `02-regent-mobile.jpg` | 520 × 1080 | 118,606 | Mobile boss fight with six-card hand, four energy, intent and route history |
| `03-vault-blooms.jpg` | 1280 × 880 | 158,892 | Victory summary and replay choices |
| `04-expedition-lost.jpg` | 1280 × 880 | 151,082 | Defeat summary and replay choices |

`out/dossier.json` is **865,233 bytes**. SHA-256 is `bfa00715aee2992cb0acf5e101193ed732fb8b4cb28602168ef80d158803320b`. The output tree contains **12 files** totaling **1,526,438 bytes**.

## File inventory and Git

Git HEAD of the verified game build is `fdbbd4678914872cebf68ccdaee407247383fc69`. The report is committed separately so it can name the build commit. `out/` is generated locally from that commit.

| Tracked build file | Bytes |
| --- | ---: |
| `.gitattributes` | 8 |
| `.gitignore` | 31 |
| `LICENSE` | 1,189 |
| `README.md` | 3,015 |
| `game/catalog.js` | 4,139 |
| `game/expedition.js` | 8,173 |
| `game/illustration.js` | 7,747 |
| `game/index.html` | 3,208 |
| `game/interface.js` | 13,208 |
| `game/vault.css` | 14,282 |
| `game/vault.js` | 6,776 |
| `main.ts` | 2,394 |
| `package-lock.json` | 654 |
| `package.json` | 317 |
| `screenshots/01-nursery.jpg` | 175,092 |
| `screenshots/02-regent-mobile.jpg` | 118,606 |
| `screenshots/03-vault-blooms.jpg` | 158,892 |
| `screenshots/04-expedition-lost.jpg` | 151,082 |
| `tools/self-test.mjs` | 10,141 |
| `tools/serve.mjs` | 1,442 |
| `tools/test-strategy.mjs` | 1,692 |
| `vendor/makefun-game.ts` | 56,282 |
