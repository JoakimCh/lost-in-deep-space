# ship/shipmap.js

[Source](../../src/ship/shipmap.js) · 146 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 7 |

**What it does.** Two maps for corridor walls: the rooms of this section (`nearby`, drawn by PROPS.directory) and a plate with the whole deck and the ship from the side (`shipMap`). Both come from the plan.
**Names.** *(corrected, see below)* In `nearby`, `middle` and `uvs` are the directions right and down on the board, `lay` where it hangs, `y1 => y1[0]` a shape, `count` the size of a cell, handed on as `K`. In `flat`, the order of the arguments is x0, y0, x1, y1 but the callers and the body use x0, x1, y0, y1: it is right, only named wrongly.
**Shortcomings.** The result of `nearby` is lists read by position in props.js.

<!-- first scores 9 7 5 8 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `middle` → `rightDir`, `uvs` → `downDir`, `lay` → `origin`, `y1` → `shape`, `count` → `cellSize`, `x1` → `y0`, `x1b` → `x1`, `K` → `cellSize`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/core.js`, `ship/geo.js`, `ship/sections.js`, `plan/draw.js`, `plan/aboard.js`, `ship/plan.js`, `ship/signs.js`
- **Bound but never used:** `has` (const, line 36)
