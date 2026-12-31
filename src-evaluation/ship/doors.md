# ship/doors.js

[Source](../../src/ship/doors.js) · 342 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** The leaves of all doors: wooden, wiped-down shells with portholes, plates, the heavy leaf between corridors, vents with louvres, fans, the watertight door, and the grips and little windows in them.
**Names.** *(corrected, see below)* `door = {...}` in `grip` is the material (handed over as `o`, though nobody hands it over). `renderer` in `shell` is the size of a porthole. In `tint.map(x1 => x1 * .3)` a colour is called `x1`; in `sort((a, y0) => ...)` a condition is called `y0`. `nextRoom` and `nearRoom` are the rooms on the two sides. `[step, index, width, height]` for the vent are x0, y0, x1, y1. `share` in the lock is a thickness.
**Shortcomings.** Imports stand in three places, two of them in the middle of the file. `kindOf` and `'office library ...'.includes(type)` are lists of rooms, which belong in `src/rooms/`; there is already a `door` field there. `includes` on a string also finds parts of words.
**Good.** `lookThrough` uses dice of its own and puts the old ones back, so a door with a window throws as often as one without.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `door` → `material` or `part`, `renderer` → `porthole`, `step` → `x0`, `index` → `y0`, `width` → `x1`, `height` → `y1`, `x1` → `v`, `y0` → `b`, `nextRoom` → `roomA`, `nearRoom` → `roomB`, `share` → `thick`, `a` → `x0`.

## Facts from the code

- **Used by:** `game/doorways.js`, `game/world.js`, `ship/worker.js`
- **Imports:** `ship/geo.js`, `ship/names.js`, `ship/signs.js`, `ship/tram.js`, `ship/layout.js`, `ship/tunnels.js`, `ship/plan.js`, `lib/chance.js`, `rooms/index.js`
