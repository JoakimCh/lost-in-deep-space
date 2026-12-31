# ship/loft.js

[Source](../../src/ship/loft.js) · 164 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The small air ducts above the corridors: where a grating can lie, the duct itself with its flanges, bumps and frames.
**Names.** *(corrected, see below)* `corner` is one of four directions. `to` in `busy.some(to => ...)` is a place that is taken. `board(u0, y, broad, u1, yy, wide)` and `hit(otherWide, y, innerWide, broad, yy, wide)` are the same six numbers under two sets of names. `end` is a colour and an index in the same function. `origin` is the finish. Option `c: site` still has one letter.
**Shortcomings.** `gratings` must know where `rooms.js` hangs its lamps and signs in a corridor (the `busy` list, by the same formula): change one and the other goes wrong without a word. `box(axis, ...)` hides both axes well.
**Good.** The plan decides, this file only builds.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `to` → `spot`, `origin` → `finish`, `end` → `index` or `tint`, `otherWide` → `u0` or `half`, `innerWide` → `v0`, `broad` → `u1` or `v0`, `wide` → `v1`, `corner` → `way`, `option c` → `site`.
- It draws a lair where a weaver lives (`room.loftLair`). `LOFT` has the middle and half the height too.

## Facts from the code

- **Used by:** `game/loft.js`, `game/weaver.js`, `ship/lair.js`, `ship/raise/openings.js`, `ship/raise/shell.js`
- **Imports:** `ship/geo.js`, `ship/core.js`, `ship/lair.js`, `ship/sections.js`, `lib/chance.js`
