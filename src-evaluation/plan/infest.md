# plan/infest.js

[Source](../../src/plan/infest.js) · 39 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 9 | 8 |

**What it does.** Ranks the rooms where the brood may nest: damp, dark, near food, 24 cells from the cryo bays and 16 from each other. Returns up to 32 rooms and how many are usually taken.

**Bugs.** None found in the logic. `NEVER` and `FOOD` are lists of room names, so a new kind of room is silently allowed; the project's own rule puts such facts in the room's file.

**Names.** *(corrected, see below)* `nearRoom`/`room` as in the planner. `value` in `larder.some(value => ...)` and `out.every(value => ...)` is a room.

<!-- first scores 8 8 6 9 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `value` → `other`, `room2` → `other`, `room` → `kind`, `nearRoom` → `room`.
- `botbay` is out of the list: no room is called that.

## Facts from the code

- **Used by:** `plan/planner.js`, `ship/later.js`
- **Imports:** `plan/aboard.js`, `plan/basin.js`, `rooms/index.js`
