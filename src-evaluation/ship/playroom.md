# ship/playroom.js

[Source](../../src/ship/playroom.js) · 253 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The reading corner with a rug, cushions, the rabbit, planets on threads; the alphabet and the measuring board.
**Names.** *(corrected, see below)* `HALF` is a place along the wall. `tint` is an angle in the mobile and one end of a thread in `line(tint, tint2)`. `index` there is the size of a planet, `shade` its colour. `back` in `seat` is an angle. `corner` in `GAY.filter` is a colour. `width` counts beads.
**Good.** One of the rabbit's eyes is a button. The names on the measuring board repeat, as they would.

<!-- first scores 9 8 6 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `tint` → `angle` or `from`, `tint2` → `to`, `HALF` → `startX`, `index` → `size`, `shade` → `color`, `back` → `yaw`, `corner` → `other`, `width` → `bead`.

## Facts from the code

- **Used by:** `ship/cupboard.js`, `ship/family.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/cushion.js`, `ship/signs.js`
- **Bound but never used:** `dice` (param, line 17), `u` (param, line 110)
