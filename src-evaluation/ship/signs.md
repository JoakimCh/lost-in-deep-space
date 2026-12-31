# ship/signs.js

[Source](../../src/ship/signs.js) · 226 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Writes text on plates, and hangs the boards in corridors. Each arrow is worked out from the real doors.
**Names.** *(corrected, see below)* `cell(channel)`: `channel` is a letter. In `routes`, `world` is a section and `idx` gives a room's number; `width` and `depth` are section numbers. In `hangSigns`, `layers` is how many boards; `for ([text, routes] of runs)` are the place and radius of a pipe and hide the two functions of the same name; `n` is the number of doors on the way.
**Shortcomings.** `adj` holds numbers of rooms and names of sections in one list, told apart by `typeof`.
**Good.** Breadth first from all doors at once gives the nearest door without extra work.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `channel` → `letter`, `world` → `section`, `idx` → `roomNumber`, `width` → `sx`, `depth` → `sz`, `layers` → `boards`, `text` → `place`, `routes` → `radius`, `n` → `there`.

## Facts from the code

- **Used by:** `game/crane.js`, `render/atlas.js`, `ship/aqua.js`, `ship/bath.js`, `ship/boat.js`, `ship/botbay.js`, `ship/bots.js`, `ship/box.js`, `ship/cab.js`, `ship/carton.js`, `ship/cells.js`, `ship/clocks.js`, `ship/coldwall.js`, `ship/cupboard.js` and 63 more
- **Imports:** `ship/core.js`, `ship/sections.js`, `ship/geo.js`, `ship/layout.js`, `ship/plan.js`, `rooms/index.js`
