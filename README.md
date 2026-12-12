[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/hz2008729-star/inkscroll-labyrinth/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/hz2008729-star/inkscroll-labyrinth/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# 墨卷迷踪 Inkscroll Labyrinth

An original ink-scroll maze game, built for the make.fun bounty
["Make the best maze game"](https://make.fun/bounty/best-maze-game-20261212-1200)
(best-maze-game-20261212-1200).

You are the scribe of a living archive. Each of the five scrolls is a maze
drawn in brush ink on parchment: walk it and the map in the side panel
fills in tile by tile. The cinnabar gate 出 is marked from the start but
sealed — find every golden seal 印 hidden at the dead ends, then escape
before the ink-time runs out.

## Play

Open `game/index.html` in a desktop browser (or serve the folder with any
static server — `node serve.ts` — and open http://localhost:8080). No network
access needed; everything is local.

- **WASD / arrows** — walk · **click a corridor** — pathfind there
- **Shift** — dash (stamina) · **Space** — compass needle to the next seal
- **F** — freeze talisman · **C** — chalk breadcrumb · **P** pause · **M** mute · **R** restart

## Rules

Five scrolls, each larger, with more seals, thorn cracks, ink whirlpool
portals and bronze paperweight sentries 鎮 that patrol and chase — a stamp
costs a heart and throws you back to the entrance; three stamps end the run.
Step on a bronze plate 銅 to rotate its gate wall open or shut: a shortcut,
or a door slammed on a pursuer. Hourglasses add ink-time, ink-lamps widen
the radius your map fills at, page scraps and explored tiles feed the score.
Every run is timed and counted: countdown, steps, mapped percent, seals,
scraps and score are always on screen, and clearing a scroll earns a star
rating from time left and map coverage.

## Shots

`screenshots/` holds four real renders: mid-run on Scroll I (cover), the
title over Scroll I, violet Scroll IV, and the archive-master seal
(`?shot=play|start|deep|end&seed=7` reproduces them deterministically).

## License

MIT — see LICENSE.
