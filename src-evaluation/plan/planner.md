# plan/planner.js

[Source](../../src/plan/planner.js) · 173 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** Lays out the whole ship from a seed: hull, corridors, tram, shafts, districts, rooms, side corridors, doors, reachability, ladders, ranks and kinds, pipes, damp and wear. Then hands over to `power`, `crawl`, `air`, `streets`, `infest` and `trails`. Returns one plain object, `plan`, that world, map and signs read.

**Bugs.** None found in the arithmetic. Everything is checked at the end: what cannot be reached gets a door, or the ship is laid out anew with other dice.

**Fragile**
- `plan.doorAt = early.doorAt` (line 1423): `early` has no such field here. It is put there by `wallsOf` in `sketch.js` as a side effect of the first call. Works, but nobody can see it from this file.
- `wearOut` goes on with the dice called "layout", so a change in room placing changes which fuses blow.

**Names (wrong)** *(corrected, see below)*
- `nearRoom` is **the room itself**, and `room` is **its kind** (`const room = ROOMS[nearRoom.type]`). Nothing about it is near. The same pair is in `basin`, `infest`, `manifest`, `rules`, `sketch` and `streets`. Suggestion everywhere: `room` and `kind`.
- `nearRoom.rotation`: this is **rot** in the wood. It comes from `rot` and means decay.
- Corridors: `last` is the **first** x and `count` the last one, hiding the outer `count`.
- Side corridors: `for (const [u, speed] of SIDES)`: `speed` is the step in z. `width` and `depth` there are a position. `best.k` is the length.
- Ladders: `const width = from + to >> 1` is the x in the middle.
- `damp`: `give(cellId, line)`: `line` is the share that gets through.
- `fit`: `side` is the name of a feature. `wishe` is a machine's singular of `wishes`. `.map(up => up.district)` says nothing.
- A room's `height` is its size in **z**. In the rooms of the game (`sections.js`) `height` is upwards and z is `depth`. Of all the names in the project this one is the most likely to cause a real mistake.

**Shortcomings.** `layOut` is one function of about 1,350 lines whose steps share some forty variables. The section comments already show where it wants to be cut: hull and corridors, shafts, districts, placing, side corridors, swapping, doors, pipes, damp, condition. A `grid` object holding `cell`, `above`, `get`, `own`, `add`, `empty` and `around` would let each become its own file.

**Good.** The comments give the reason for the odd choices, and say what was tried and gained nothing.

<!-- first scores 9 6 4 3 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `room` → `kind` or `companion` or `child` or `other` or `beside`, `nearRoom` → `room`, `last` → `from`, `count` → `to`, `width` → `middleX`, `u` → `stepX`, `speed` → `stepZ`, `line` → `share`, `up` → `spot`, `side` → `name`, `wishe` → `wish`, `nearRoom.rotation` → `room.rot`, `best.k` → `best.long`.
- **Cut by subject** into `cells`, `grid`, `frame`, `placing`, `ways`, `ranks`, `lines` and `wear`. Here only the order of the steps is left. The plan of the ship is the same to the last number. The `height` of a planned room is called `depth` now.

## Facts from the code

- **Used by:** `blueprint/main.js`, `blueprint/viewer.js`, `game/dev.js`, `plan/worker.js`
- **Imports:** `plan/sketch.js`, `plan/streets.js`, `plan/infest.js`, `plan/trails.js`, `plan/aboard.js`, `plan/power.js`, `plan/crawl.js`, `plan/air.js`, `plan/frame.js`, `plan/placing.js`, `plan/ways.js`, `plan/ranks.js`, `plan/lines.js`, `plan/wear.js` and 2 more
