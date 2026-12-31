# ship/gallery.js

[Source](../../src/ship/gallery.js) · 346 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 6 | 7 |

**What it does.** What is high up in the large halls: railings, walkways all round with ladders between them (`around`), balconies where a crane or screen is in the way (`balcony`), and the great hall with trees and kiosks (`HALL`).
**Names.** *(corrected, see below)* `left` in `railing` is a point of the rail. `free` in `balcony` is a direction, in `around` a list of places. `way` is how wide a walkway is. In `for (let u = ..., count, i ...) const x = u + ...` the `u` never moves.
**Dead or redundant.** `DEEP` is exported and only used here. In the great hall every walkway first sets a material that is replaced at once.
**Shortcomings.** The ladder is written out twice (balcony and around): stiles, rungs, the line he climbs, the two uses and the bar over the gap. One function would do. `RING` is a list of rooms by name; it belongs in `src/rooms/`. `{ n: count }` still has an old short name.
**Good.** `around` hands back the floor that must stay free, so nobody puts a crate under the ladder.

<!-- first scores 8 8 7 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `left` → `point`, `free` → `dir` or `places`, `way` → `walkWide`.

## Facts from the code

- **Used by:** `ship/raise/shell.js`, `ship/raise/walls.js`, `ship/raise/wells.js`
- **Imports:** `plan/kiosks.js`, `ship/kiosk.js`, `ship/core.js`, `ship/geo.js`, `ship/giant.js`, `lib/chance.js`, `rooms/index.js`
