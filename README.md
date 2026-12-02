# aurora-harvest-20261202

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/heruruben-hub/aurora-harvest-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/heruruben-hub/aurora-harvest-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Aurora Harvest** — pilot a salvage skiff along a neon reef under the aurora. Catch falling star shards (+10), golden comets (+50, fast and rare), and blast void mines with bolts (+25). A mine that touches the skiff costs one of your three lives. Consecutive catches raise a combo multiplier up to x5; dropping a shard breaks it. Every 12 catches advances a wave (+100 bonus, faster spawns, more mines).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: all art is drawn on canvas and all sound is synthesised with WebAudio.

## How it plays

| Thing | Points | Note |
| --- | --- | --- |
| Star shard | +10 × combo | the combo multiplier grows with each catch, up to x5 |
| Golden comet | +50 × combo | fast, rare, wobbles as it falls |
| Void mine blasted | +25 | shoot it before it reaches the skiff |
| Wave cleared (12 catches) | +100 | spawns get faster and mines more common |
| Mine touches the skiff | −1 life | 3 lives; a dropped shard breaks the combo |

## Controls

- Move: mouse or ← / → (A / D)
- Fire: click or Space
- Pause: P · Restart: R · Mute: M

## Files

- `game/index.html` + `game/src/` — the game (config, audio, input, entities, world, render, screenshot scenes, main loop)
- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `screenshots/` — the game running (cover first)

---

<sub>Entered on [make.fun](https://make.fun/?ref=kh6903y0&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
