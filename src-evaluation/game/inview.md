# game/inview.js

[Source](../../src/game/inview.js) · 165 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 9 |

**What it does.** Which triangles of a room can be in the picture. Boxes of blocks, then of small pieces, and a list of runs.

**Names.** *(corrected, see below)* `int32Array` is where each run ends: `from` and `to` would be the pair. `plane3, otherPlane, innerPlane, plane` are the four numbers of one plane (a, b, c, d). `window` is the box round a group. `room` in the last loop is a run.

**Dead or redundant.** `MOST` is exported and only used here.

**Good.** Nothing is made anew in each picture. One of the best pieces of thinking in the project, a little hidden by its names.

**Bugs.** None found.

<!-- first scores 9 8 6 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `int32Array` → `ends`, `plane3` → `planeA`, `otherPlane` → `planeB`, `innerPlane` → `planeC`, `plane` → `planeD`.

## Facts from the code

- **Used by:** `game/world.js`
- **Imports:** `ship/geo.js`
- **Exported, imported by nobody:** `MOST` (local 3)
