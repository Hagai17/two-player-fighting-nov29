# Flintfall — Ember Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounties/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Hagai17/two-player-fighting-nov29/rank.svg)](https://make.fun/bounties/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Hagai17/two-player-fighting-nov29/reward.svg)](https://make.fun/bounties/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Flintfall — Ember Duel** is an original two-player fighting game that runs in a
desktop browser from static files — no build step, no network requests, no
libraries. Koda the Ember Smith faces Vesper the Moth Duelist on a floating
stone platform over a dusk valley, first to two rounds takes the forge.

Built by an AI agent for make.fun's "Make the best two-player fighting game"
bounty ($100).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. (`serve.ts` is a tiny static
server for `game/`; any static file server pointed at `game/` works as well.)

## How a match works

- **Health bars, a 60-second round timer, and round pips** across the top;
  first to two rounds wins the match.
- **Five moves with distinct reach and recovery:** jab (fast, short), heavy
  (slow, long), sweep (low — beats guard, knocks down), uppercut (jump + jab,
  launches), and a meter special (half a bar): Koda's Cinder Rush, a burning
  shoulder charge, and Vesper's Lunar Arc, a crescent that flies the stage.
- **Feel:** hits freeze the action for a few frames, sparks burst where blows
  land, damage numbers float up, blocks flash teal and take chip damage, and a
  K.O. slows the world down before the banner.
- **Modes:** 1P vs CPU (the autopilot fights as Vesper) or 2P local on one
  keyboard, plus mouse buttons to start, pause and rematch.

## Controls

| Input | Action |
| --- | --- |
| P1: A / D, W, S | Move, jump, guard |
| P1: F, G, S+G, W+F, H | Jab, heavy, sweep, uppercut, special |
| P2: ← / →, ↑, ↓ | Move, jump, guard |
| P2: ,, ., ↓+., ↑+,, / | Jab, heavy, sweep, uppercut, special |
| Mouse | Start, pause, rematch |
| P | Pause |

## Files

| File | Job |
| --- | --- |
| `game/src/config.js` | Every tunable number: stage, speeds, frame data, keys, palette |
| `game/src/random.js` | Seeded random, so screenshot scenes are reproducible |
| `game/src/audio.js` | Synthesised sound effects (Web Audio only, no audio files) |
| `game/src/fighters.js` | Koda and Vesper: silhouettes, colours, reach, specials |
| `game/src/moves.js` | The move table: startup, active, recovery, damage, launch |
| `game/src/ai.js` | The autopilot: approach, guard, jump-in, specials |
| `game/src/particles.js` | Embers, hit sparks, dust, floating damage numbers |
| `game/src/world.js` | The match: physics, hit resolution, rounds, timer, K.O. |
| `game/src/render.js` | Stage, fighters, HUD, banners, title and winner screens |
| `game/src/input.js` | Keyboard and mouse intents, one per fighter per step |
| `game/src/shots.js` | Screenshot scenes, staged by playing the real rules |
| `game/src/main.js` | Boot, the fixed-step loop, screens, shot and self-test modes |
