# plan/ways.js

[Source](../../src/plan/ways.js) · 277 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** How one gets about: airlocks, doors, walkways of the tall rooms and their ladders. In the end everything can be reached. Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out (grid.js begins it); each takes what it needs and gives back what it adds.

**Worth knowing.** Cut out of `plan/planner.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `plan/planner.js`
- **Imports:** `plan/aboard.js`, `plan/cells.js`, `plan/crawl.js`, `plan/air.js`, `plan/basin.js`
