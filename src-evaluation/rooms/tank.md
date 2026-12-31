# rooms/tank.js

[Source](../../src/rooms/tank.js) · 16 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign THE TANK is like. It is a record of data, no code.

- **Placed:** called "water tank" on the plan, zone life, 3 x 2 cells of 4 m, one for every 500 people
- **Sorts** (rooms that inherit from it): `fuel`
- **Also set here:** `behind`, `moss`

**Remarks.** The sort `fuel` inherits `behind` and `moss` from a water tank. Worth a look at whether moss belongs near fuel.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
