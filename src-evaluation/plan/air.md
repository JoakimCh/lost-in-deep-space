# plan/air.js

[Source](../../src/plan/air.js) · 213 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 7 | 7 | 7 |

**What it does.** The air tunnels: large ones along the hull with ladders and fans (`tunnels`), their doors (`tunnelDoors`), and small ones above the corridors with fans and grilles (`lofts`).

**Bugs.** None found.

**Names (many wrong)** *(corrected, see below)*
- `spots.sort((cellId, b) => b.score - cellId.score)` and `cut.sort((cellId, b) => ...)`: neither is a cell or an id. A replacement of `a` that spread too far.
- `pick = cellId => cellId[...]`: the argument is a list.
- `for (const [cellId, way] of near[room.id])`: here it is a **room** number.
- `lofts`: `key` is a cell; `next` is the four steps to a neighbour; `side` is a function and, inside a filter, a number.
- `tunnels`: `index` counts down how many tunnels are still wanted: `left`.

**Dead or redundant.** `at` is taken from the plan in `lofts` and not used. `trunk` is written on the fan room and never read.

**Shortcomings.** Turning a cell into x, z and deck is written out by hand four times here, and again in `crawl.js`, `draw.js` and `viewer.js`. One helper on the plan would do.

<!-- first scores 9 6 4 7 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `nearRoom` → `room` or `roomId`, `cellId` → `a` or `list` or `roomId` or `cell`, `index` → `left`, `key` → `cell`, `side` → `way`, `next` → `steps`.

## Facts from the code

- **Used by:** `plan/planner.js`
- **Imports:** nothing
- **Bound but never used:** `at` (const, line 133)
