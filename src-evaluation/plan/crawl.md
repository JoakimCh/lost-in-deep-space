# plan/crawl.js

[Source](../../src/plan/crawl.js) · 230 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 7 | 7 |

**What it does.** The robots' crawlways: which wall of each main corridor holds one, where the hatches are, and the shortest ways from the hatches to a robot bay.

**Bugs.** None found.

**Names** *(corrected, see below)*
- `runs.push({ ..., normal: count })` and `[...load].map(([cell, normal])`: a **length** and a **number of ways**. From `n`, taken for a normal vector.
- `serviceWalls`: `nextX = at(...)` is a cell, not an x. In `spots` the same name really is an x.
- `for (const [list, kind, step])`: `step` is how many hatches are wanted.
- `runs` have ends `a` and `b`, which `draw.js` unpacks as `from` and `to`: name them so here.
- `NEXT` is the four directions.

**Dead or redundant.** `THIN` is exported and used nowhere. `over: cell => over(cell)` is just `over`. `normal` on the finished runs is read by nobody.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `nearRoom` → `room`, `nextX` → `cell`, `step` → `want`, `normal` → `ways`, `room` → `beyond`, `run.normal` → `run.long`.
- `THIN` and the unused number on every run are gone.

## Facts from the code

- **Used by:** `plan/draw.js`, `plan/planner.js`
- **Imports:** `plan/basin.js`
- **Exported, imported by nobody:** `THIN` (NOWHERE)
