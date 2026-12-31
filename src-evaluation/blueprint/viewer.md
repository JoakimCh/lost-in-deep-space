# blueprint/viewer.js

[Source](../../src/blueprint/viewer.js) · 621 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 7 | 5 | 7 |

**What it does.** Draws the planned ship deck by deck in seven views (rooms, damp, condition, pipes, power, crawlways, air) and describes the chosen room. Used by the map page and by the game's test panel.

**Bugs.** None found that change what is shown.

**Names** *(corrected, see below)*
- `const fill = (room, props) => ... layout.damp[props]`: `props` is a **cell number**.
- `dot(x, y, room, kiosk)`: the last two are **radius and colour**.
- `plan()`: `const room = width($.wrap)` is a width in dots, beside many real rooms.
- `sheet(...)`: `seconds` is the screen's pixel density.
- `.map(([line, cause]) => ...)`: `cause` is a colour; `line` stands for a view, a state and a pipe in turn.
- "Mend": `const place = lit() - was` is a difference, and hides the function `place`.
- A room's `height` here is its extent in z, seen on the plan. In the game's rooms `height` is upwards and this is `depth` (see `plan/planner.md`).

**Shortcomings.** 520 lines in one function with many inner ones; `info()` and `key()` are long ladders of `? :`. A table with one entry per view (`fill`, `extra`, `key`, `info`) would replace five of those ladders.

<!-- first scores 9 6 5 5 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `props` → `cell`, `room` → `radius`, `kiosk` → `color`, `seconds` → `dotRatio`, `cause` → `color`, `line` → `state`, `place` → `gained`.

## Facts from the code

- **Used by:** `blueprint/main.js`, `game/dev.js`
- **Imports:** `plan/planner.js`, `plan/cells.js`, `plan/aboard.js`, `plan/rules.js`, `plan/power.js`, `plan/basin.js`, `plan/draw.js`
