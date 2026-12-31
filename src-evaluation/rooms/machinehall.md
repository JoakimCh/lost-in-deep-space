# rooms/machinehall.js

[Source](../../src/rooms/machinehall.js) · 25 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign MACHINE HALL is like. It is a record of data, no code.

- **Placed:** called "machine hall" on the plan, zone engineering, 5 x 4 cells of 4 m, 2 decks high, one for every 1200 people, only on ships from 6000 people
- **Sorts** (rooms that inherit from it): `engines`
- **Also set here:** `wall`, `centre`, `behind`, `moss`

**Remarks.** The sort `engines` holds the real engines, see `engine`.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
