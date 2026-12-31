# ship/access.js

[Source](../../src/ship/access.js) · 140 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** After a room is furnished: can he walk from the doors to every use and every find? If not, the room is built again, each time without one piece near the trouble, until all can be reached.
**Names.** *(corrected, see below)* `int32Array` is the stack of places still to look at. `no` is the map of what is shut. `least` in `fill` is how many are waiting, `layers` in `arm` how many rings of cells to look through. `lost(room, stood)`: `stood` is the furnished room.
**Dead or redundant.** `lost` is exported but used only here. In the list `SKIP` the type `arbor` should be checked against the kinds in `src/rooms/`.
**Good.** Simple, checked by a second program in `tools/reach.mjs`, and it changes as little as it can.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `int32Array` → `queue`, `no` → `blocked`, `least` → `waiting`, `layers` → `rings`, `stood` → `loaded`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/core.js`, `ship/layout.js`
- **Exported, imported by nobody:** `lost` (local 2)
