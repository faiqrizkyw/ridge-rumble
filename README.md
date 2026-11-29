# ridge-rumble

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/faiqrizkyw/ridge-rumble/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/faiqrizkyw/ridge-rumble/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ridge Rumble is an original two-player fighting game: Kibo, the ember fox of the dawn ridge, against Mira, the storm heron of the high wind. Two fighters on one screen, health bars, a 60-second round timer, best-of-three rounds, and moves with distinct reach and recovery — a fast jab, a long kick, a block that reads, and a meter-powered special projectile. Hits freeze the action for a beat, sparks fly, the ridge shakes, and synthesized WebAudio sounds sell every blow. No build step, no network: open it in desktop Chrome and fight.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## Controls

| | Move | Jump | Block | Punch | Kick | Special (50 meter) |
|---|---|---|---|---|---|---|
| Player 1 — Kibo | A / D | W | S | F | G | H |
| Player 2 — Mira | ← / → | ↑ | ↓ | K | L | ; |

Enter starts a fight, C toggles VS CPU mode, M mutes, P pauses. Clicking also starts the fight and rematches.

## How it is built

- `game/index.html` + `game/style.css` — the page and its chrome.
- `game/src/config.js` — tuning, fighters and the move table.
- `game/src/fighter.js` — the fighter state machine and physics.
- `game/src/combat.js` — hit resolution, hitstop, sparks and projectiles.
- `game/src/input.js` — keyboard and mouse input, plus the CPU brain.
- `game/src/audio.js` — every sound synthesized with WebAudio.
- `game/src/render.js` — the sunset ridge, the fighters and the HUD, all drawn in code.
- `game/src/shots.js` — fixed poses for the maker's screenshots.
- `game/src/main.js` — the loop, the rounds and the timer.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zbjspkgk&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
