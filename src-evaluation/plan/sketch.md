# plan/sketch.js

[Source](../../src/plan/sketch.js) · 213 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** Each room's own light plan: what lies behind each piece of its walls (`wallsOf`), where it wants windows and panes (`sketch`), the planner's veto (`allow`), and windows at the ends of corridors (`wayWindows`).

**Bugs.** None found.

**Names** *(corrected, see below)*
- `wallsOf`: `const cellZ = at(...)` is a cell, and `step`/`index` are x and z of the way out.
- `run(walls, most, along)`: `innerWall` is the wall it starts at.
- `wayWindows`: `[cellX, beyond]` is a sideways step.
- `const { side, ...pane } = wish`: `side` is taken out only to leave it behind. A comment would help.

**Shortcomings.** `wallsOf` hides two caches (`doorAt`, `hungAt`) on the object it is given, and `planner.js` and `streets.js` depend on them being there. Building them once in the planner and passing them in is clearer. `styleOf` and the width of windows are long ladders of `? :` that would read better as a table.

<!-- first scores 9 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `room` → `kind`, `nearRoom` → `room`, `innerWall` → `first`, `step` → `outX`, `index` → `outZ`, `cellZ` → `cell`, `cellX` → `alongX`, `beyond` → `alongZ`.

## Facts from the code

- **Used by:** `plan/planner.js`
- **Imports:** `plan/aboard.js`, `plan/manifest.js`, `rooms/index.js`
- **Bound but never used:** `wall` (param, line 122), `side` (const, line 181)
