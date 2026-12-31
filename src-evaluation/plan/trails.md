# plan/trails.js

[Source](../../src/plan/trails.js) · 136 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 7 | 7 |

**What it does.** The coloured lines on the floor: the shortest way from each lift and stairs to four kinds of medical rooms, and a board on a wall near each start to explain them.

**Bugs.** None found.

**Names** *(corrected, see below)*
- `from` means four things: the list of ways, a cell being tested, a cell in the loop, and a field. `way` is both a function (is this a corridor?) and a list of cells.
- `turn` is an entry `{ key, way }` in the boards and a direction above. `key` is the number of the line.
- `const count = get(...)` is a room number.
- `path` starts at the shaft and ends at the room; `best` is that path.

**Dead or redundant.** `start` in `for (const [start, list] of told)` is not used: `told.values()`.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `from` → `cell` or `ways`, `turn` → `entry`, `count` → `roomId`.

## Facts from the code

- **Used by:** `plan/draw.js`, `plan/planner.js`, `ship/trails.js`
- **Imports:** nothing
- **Bound but never used:** `start` (const, line 111)
