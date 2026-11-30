# ridge-rumble

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/faiqrizkyw/ridge-rumble/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/faiqrizkyw/ridge-rumble/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ridge Rumble is an original two-player fighting game: Kibo, the ember fox of the dawn ridge, against Mira, the storm heron of the high wind. Two fighters on one screen, health bars, a 60-second round timer, best-of-three rounds, and moves with distinct reach and recovery — a fast jab, a long kick, a low sweep that trips, an anti-air uppercut that launches, a block that reads, and a meter-powered special projectile. Fill the meter and the special becomes a cinematic SUPER: the screen darkens, the super's name fills it, and a giant storm-charged orb cracks the ridge where it lands. Hits freeze the action for a beat, sparks fly, damage numbers float off every blow, combos count up, counter hits are called out, and the ridge itself breaks apart — rain, lightning, cracks in the ground, and a sheared-off edge by round three. A KO lands in slow motion with a FINISH! zoom. Synthesized WebAudio sounds sell every blow. No build step, no network: open it in desktop Chrome and fight.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## Controls

| | Move | Jump | Block | Jab | Kick | Sweep | Uppercut | Special (50 meter) / SUPER (100 meter) |
|---|---|---|---|---|---|---|---|---|
| Player 1 — Kibo | A / D | W | S | F | G | V | T | H |
| Player 2 — Mira | ← / → | ↑ | ↓ | K | L | . | / | ; |

Enter starts a fight, C toggles VS CPU mode, M mutes, P pauses. Clicking also starts the fight and rematches.

## How it is built

- `game/index.html` + `game/style.css` — the page and its chrome.
- `game/src/config.js` — tuning, fighters and the move table (six named moves per fighter, frame data included).
- `game/src/fighter.js` — the fighter state machine and physics.
- `game/src/combat.js` — hit resolution, hitstop, sparks, projectiles, floating damage numbers and counter hits.
- `game/src/storm.js` — the living arena: rain, lightning, and the ridge cracking and crumbling round by round.
- `game/src/input.js` — keyboard and mouse input, plus the CPU brain.
- `game/src/audio.js` — every sound synthesized with WebAudio.
- `game/src/render.js` — the storm ridge, the fighters and the HUD (HP numbers, combo counters, super meter), the title screen with its move list and frame-data table, and every banner. All drawn in code.
- `game/src/shots.js` — fixed poses for the maker's screenshots: the super, the ridge breaking, the finish, the face-off.
- `game/src/main.js` — the loop, the rounds, the timer, the cinematic super and slow-motion KO.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zbjspkgk&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
