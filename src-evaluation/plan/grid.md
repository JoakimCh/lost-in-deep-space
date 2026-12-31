# plan/grid.js

[Source](../../src/plan/grid.js) · 112 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** The squares of the ship and what one can ask of them: which room lies where, is there space, what lies round it. planShip() in planner.js begins with it, and every step after it adds to the same `ship`.

**Worth knowing.** Cut out of `plan/planner.js` on 31 December 2026; before that its code stood there. Everything else in `plan/` asks the squares through this file.

## Facts from the code

- **Used by:** `plan/planner.js`
- **Imports:** `plan/aboard.js`, `lib/chance.js`, `plan/cells.js`
