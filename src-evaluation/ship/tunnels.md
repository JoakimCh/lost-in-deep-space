# ship/tunnels.js

[Source](../../src/ship/tunnels.js) · 525 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** The walk-in and crawl-in air tunnels, and the fans in them.
**Names.** *(corrected, see below)* `ordered(small, big)` picks one of two by the size of the tunnel: `bySize` would say so. In `seams`, `shade` is an angle and used as one. `to` in `fanFrame` is how far out the bolts sit. `count` in the moss is a patchiness from 0 to 1. `lay` is an offset into the colours. `text` in the loop over ends is a side and hides the function `text`.
**Dead or redundant.** `room.web` is never set, so `lair()` is never called and `sheets` is always empty: no weavers live on the planned ship. The header names `airBig()` and `ductAt()` in plan.js, which are gone. `blades` holds the same loop twice, for big and small.
**Shortcomings.** `tunnel` is 370 lines, with `seams` as a function in the middle of it.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `angle` → `small`, `angle0` → `large`, `ordered` → `bySize`, `shade` → `angle0`, `count` → `patchy`, `lay` → `color`, `text` → `side`.
- `room.web` and `room.lair` are set again (`ship/webs.js`), so the silk is drawn.

## Facts from the code

- **Used by:** `game/weaver.js`, `game/world.js`, `ship/doors.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/core.js`, `ship/signs.js`, `ship/plan.js`, `ship/vents.js`, `ship/lair.js`, `lib/chance.js`
- **Bound but never used:** `dice` (param, line 73), `col` (const, line 451)
