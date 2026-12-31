# rooms/cargobay.js

[Source](../../src/rooms/cargobay.js) · 18 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign CARGO BAY is like. It is a record of data, no code.

- **Placed:** called "cargo bay" on the plan, zone cargo, 8 x 5 cells of 4 m, 2 decks high, one per ship, only on ships from 9000 people
- **Also set here:** `behind`, `moss`, `loot`

**Remarks.** Same shape as `dock` and `works` (8 x 5, two decks, once). The three could share a base, but as data they are easier to read apart.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
