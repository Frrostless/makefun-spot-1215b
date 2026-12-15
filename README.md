# makefun-spot-1215b

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Frrostless/makefun-spot-1215b/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Frrostless/makefun-spot-1215b/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Twinlight Atlas — a spot-the-difference game with 240 campaign boards across
12 worlds (5 to 12 differences per board), 8 difference tricks (vanish,
recolor, resize, shift, flip, pattern, twin, swap), 6 modes (Campaign,
Blitz 90s with +4s per find, Bot Duel, date-seeded Daily, Endless, Zen),
36 stamps, 24 achievements and 46 kinds of procedurally painted props.
Hint rings, a 2.1x magnifier lens, clock freeze and quadrant scan help when
the twin picture hides its secrets well. Wrong clicks cost 5 seconds.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
node --test tests/boards.test.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
