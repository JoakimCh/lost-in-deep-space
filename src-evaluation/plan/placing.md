# plan/placing.js

[Source](../../src/plan/placing.js) · 527 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 8 |

**What it does.** Where every room goes: what the ship cannot do without first, then the large ones, then small ones until nothing is left, and side corridors to what would lie out of reach. Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out (grid.js begins it); each takes what it needs and gives back what it adds.

**Worth knowing.** Cut out of `plan/planner.js` on 31 December 2026; before that its code stood there. The longest of the steps. Everything it does depends on the order.

## Facts from the code

- **Used by:** `plan/planner.js`
- **Imports:** `plan/cells.js`, `plan/aboard.js`, `plan/kiosks.js`
