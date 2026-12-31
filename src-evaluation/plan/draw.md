# plan/draw.js

[Source](../../src/plan/draw.js) · 364 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 7 |

**What it does.** Paints a deck of the plan in metres: rooms, walls, doors, windows, shafts, crawlways, air tunnels, painted trails and fire equipment. Shared by the map page, the game's map and the maps on the walls, so they always agree.

**Bugs.** None found.

**Names** *(corrected, see below)*
- `thick(...)`: `wide` and `reach` are the left and top edge, `width` an offset, and `[depth, amount]` a from and a to.
- In the walls: `width` and `depth` are positions. `metresX`/`metresZ`, used further down, are the better words.
- `for (let depth = 0, long = ...)`: `depth` counts the steps of a ladder.
- `panesOf`: a `pane` is the whole table; the table is called `glass`, the exported thing `windows`.
- `paintTrails`: `cur` is a cell.

**Shortcomings.** The comment about hoses, extinguishers and sprinklers has ended up above `paintTrails`; it belongs to `paintSafety`. The two colour fills in `paintCrawl` repeat the same four-part rectangle.

<!-- first scores 9 7 5 8 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `wide` → `left`, `reach` → `top`, `width` → `offset` or `metresX`, `depth` → `from` or `metresZ` or `rung`, `amount` → `to`, `cur` → `cell`, `pane` → `table`.

## Facts from the code

- **Used by:** `blueprint/viewer.js`, `game/map.js`, `ship/shipmap.js`
- **Imports:** `plan/trails.js`, `plan/aboard.js`, `plan/planner.js`, `plan/crawl.js`
- **Bound but never used:** `cell` (param, line 124)
