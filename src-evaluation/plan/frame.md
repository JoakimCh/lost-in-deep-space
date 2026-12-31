# plan/frame.js

[Source](../../src/plan/frame.js) · 183 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The bones of the ship: corridors, the tram, the shafts, and which district lies where. Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out (grid.js begins it); each takes what it needs and gives back what it adds.

**Worth knowing.** Cut out of `plan/planner.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `plan/planner.js`
- **Imports:** `plan/cells.js`, `plan/aboard.js`
