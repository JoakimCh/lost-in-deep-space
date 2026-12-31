# rooms/closet.js

[Source](../../src/rooms/closet.js) · 35 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign LOCKER is like. It is a record of data, no code.

- **Placed:** zone engineering, 1 x 1 cells of 4 m
- **Sorts** (rooms that inherit from it): `janitor`
- **Kinds** (variations of the same room): broom cupboard, linen cupboard, fuse cupboard, tool cupboard, pipe cupboard, gas cupboard, junk cupboard, filter cupboard
- **Also set here:** `wall`, `behind`, `moss`, `steam`, `pages`

**Remarks.** Eight kinds of cupboard and one sort (`janitor`). The kinds are the best argument for this system: one line each, and the ship has eight different cupboards.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
