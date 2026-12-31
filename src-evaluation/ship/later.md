# ship/later.js

[Source](../../src/ship/later.js) · 187 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** What came after the plan: nests that spread, rooms on no list, dens, dead doors, and the pages of one person's diary. Runs the same in every worker.
**Names.** *(corrected, see below)* The weakest names of an otherwise clear file:
- `halfWide` is a room in `other`, and whether the corridor comes first in `thick`.
- `_Door` is an ordinary door; `site` one end of it; `types` a section; `state` a section.
- `near` is a function (close to where he starts), then a list of hatches. `far` is a door's room, how deep the chain of odd rooms goes, and a count of dead doors.
- `leaf` is a function (a room with one door), and inside `become` and the loop a room.
- `far` in `become(leaf, far)`: how deep. `left` a count, then a list of rooms.
**Dead or redundant.** `'botbay'` in `NONEST` is no kind of room.
**Shortcomings.** `NONEST` is a list of rooms by name outside `src/rooms`. One function of 160 lines holds six separate subjects that each deserve a name.
**Good.** The order (nests first, then the rest keeps out of the way) is right, and all chance comes from the section.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `halfWide` → `first` or `corridorFirst`, `_Door` → `door`, `site` → `end`, `types` → `section`, `state` → `section`, `near` → `hatches`, `far` → `beyond` or `depth` or `deadDoors`, `leaf` → `room` or `next`, `left` → `places`.
- It calls `webs()` for the lairs of the weavers.

## Facts from the code

- **Used by:** `ship/sections.js`
- **Imports:** `plan/basin.js`, `plan/infest.js`, `ship/core.js`, `ship/crawlway.js`, `ship/odd.js`, `lib/chance.js`, `rooms/index.js`
- **Bound but never used:** `z` (param, line 24), `section` (param, line 29)
