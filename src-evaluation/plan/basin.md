# plan/basin.js

[Source](../../src/plan/basin.js) · 77 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 8 | 8 |

**What it does.** Makes the bow end of the lowest deck a flooded, watertight compartment: takes the other doors away, gives cut-off rooms a new door on their own side, and picks a pump room above. Puts everything back if it cannot be done.

**Possible bugs.** `relinked()` is called only when it fails and restores. On success it relies on `join` having kept the links in order after `linked.delete`; worth a check when that code is touched.

**Names** *(corrected, see below)*
- `tight(nearRoom, room)`: two rooms on either side of a door: `one, other`.
- `has [key] of near`: room numbers.
- `for (const [side, v] of was[1]) linked.set(side, v)`: a pair of rooms and a door, not a side.
- `was = [doors, linked]` by position: two names would be clearer.

<!-- first scores 8 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `nearRoom` → `room` or `one` or `roomA`, `room` → `other` or `roomB`, `side` → `pair`, `v` → `door`, `key` → `roomId`.

## Facts from the code

- **Used by:** `blueprint/viewer.js`, `plan/crawl.js`, `plan/infest.js`, `plan/planner.js`, `ship/later.js`, `tools/plan.mjs`
- **Imports:** `plan/aboard.js`
