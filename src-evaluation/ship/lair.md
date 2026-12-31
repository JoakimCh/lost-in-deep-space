# ship/lair.js

[Source](../../src/ship/lair.js) · 352 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 7 | 6 | 8 | 6 | 7 |

**What it does.** Where a weaver lives: silk, bundles, bones, the wheel-shaped webs and the funnel.
**Dead or redundant.** `room.web` and `room.lair` are read here and in tunnels, rooms, game and records, but **nothing sets them any more** since the new ship came. The weaver and its lair no longer occur; only `deadRat`, `bones` and `litter` are still used by others. Either the planner gives a tunnel its weaver again or this goes: a question for the owner. The header names `weaverAt()` in plan.js, which no longer exists.
**Names.** *(corrected, see below)* `tube` in `deadRat` is the colour of the fur; `lay`, `next` = thickness and length. `cat` is whether it is a cat. `at` inside the loose ends hides the `at` of the tunnel. `ring3`, `otherRing`, `innerRing`, `ring` are four corners.
**Good.** The idea itself: he who looks at the floor knows in time.

<!-- first scores 7 6 6 6 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `tube` → `fur`, `next` → `thick` or `round`, `at` → `end`, `ring3` → `cornerA`, `otherRing` → `cornerB`, `innerRing` → `cornerC`, `ring` → `cornerD`, `depth` → `middle`.
- `funnel` and `looseEnds` are functions of their own now, and `loftLair` draws the same in a small duct. The whole file is in use again.

## Facts from the code

- **Used by:** `game/pack.js`, `game/weaver.js`, `ship/lockers.js`, `ship/rooms.js`, `ship/tunnels.js`
- **Imports:** `ship/geo.js`
- **Exported, imported by nobody:** `bundle` (local 1)
- **Bound but never used:** `dice` (param, line 17)
