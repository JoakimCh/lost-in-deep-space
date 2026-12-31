# game/tracks.js

[Source](../../src/game/tracks.js) · 178 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 7 | 8 |

**What it does.** Wet footprints: his own after water, and one trail of bare feet beside a pool, once in the whole game.
**Names.** *(corrected, see below)* `foot` is any point in `inShip`. `prints.js` does nearly the same: two files, two shaders for feet on the floor.
**Good.** Only shown where a clear way from the pool to a door exists.
**Redundant.** Could be one file with `prints.js`; both fade marks in a herd and both make a trail to a door.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `foot` → `point` or `step`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `game/insects.js`, `game/fauna.js`
- **Bound but never used:** `yaw` (const, line 148)
