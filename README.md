# Ember Isle — Survive the Night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/015NB666/ember-isle-survive-the-night/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/015NB666/ember-isle-survive-the-night/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete, original 2D survival game for the make.fun bounty
**“Make the best survival game”** (`best-survival-game-20261130-2200`).

You wash up on Ember Isle with nothing but an axe and a lantern. Gather
wood, stone and berries by day, build a campfire and a shelter before dark,
and survive the wolves until dawn.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder with
`node serve.ts` and visit http://localhost:8080). No network, no build step.

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| E | Gather / chop (tree, rock, berry bush) |
| Space / click | Swing the axe |
| B | Build a campfire — 5 wood + 3 stone |
| N | Build a shelter — 8 wood |
| F | Eat a berry (+22 hunger) or cooked meat (+38 hunger, +8 HP) |
| R | Restart after winning or losing |

## Survival rules

- **Day / night:** 75 seconds of daylight, then 75 seconds of night. Survive
  the night until dawn to win.
- **Hunger** drains steadily; starving drains health. Berries and wolf meat
  restore it.
- **Warmth** drains at night unless you stand by a campfire; a shelter helps
  you recover. Freezing drains health.
- **Wolves** spawn at night, chase you and bite. Killing one drops 2 meat.
- **Health** reaches zero and the isle claims you.

## Screenshots

`shots.json` lists the staged shots; each is a real render of the game's own
code in a browser, taken with `?shot=…&seed=1`:

1. `1-start.jpg` — title screen
2. `2-play.jpg` — daytime gathering, HUD with health / hunger / warmth and inventory
3. `3-night.jpg` — night at the campfire, two wolves closing in
4. `4-end.jpg` — “You survived” victory screen

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the kit's
`vendor/makefun-game.ts`. Run it locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

---

Entered on [make.fun](https://make.fun/?ref=s5xzv85w&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards
