# Lantern Moth

[![competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/armin-arlert-win/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/armin-arlert-win/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Lantern Moth** — a night-garden arcade game. You are a moth in a dark
garden, gathering glowing pollen orbs. Every orb brightens your glow and
raises your score multiplier (x1 up to x5) — but brighter light draws
faster, hungrier bats. Dodge the bats, slip free of spider webs, and
graze a bat's wing for a DARE near-miss bonus of +50.

One rule, learned in ten seconds: **bright = points, bright = danger.**

## How to play

- **Move:** WASD / arrow keys, or steer with the mouse
- **Flutter-dash:** SPACE — a burst of speed with a brief shield (2.4 s cooldown)
- **Restart instantly:** R (or SPACE on the game-over screen)
- **Lives:** 3 wings. A bat costs one wing and dims your glow.
- **Waves:** every 26 seconds (or 14 orbs) the garden gets busier — more
  bats, faster bats, and webs from wave 2 onward.
- **Combo:** orbs collected within 4 seconds of each other add bonus points.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no libraries — plain Canvas 2D and WebAudio
synthesis, all drawn and sounded in code.

## Layout

- `game/` — the playable game (`index.html` + `src/*.js`, one job per file)
- `screenshots/` — 4 real renders of the game
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Reference

r8j1sy7t
