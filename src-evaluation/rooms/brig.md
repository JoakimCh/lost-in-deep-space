# rooms/brig.js

[Source](../../src/rooms/brig.js) · 18 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign BRIG is like. It is a record of data, no code.

- **Placed:** zone command, 3 x 2 cells of 4 m
- **Sorts** (rooms that inherit from it): `bonded`
- **Also set here:** `wall`, `behind`, `loot`

**Remarks.** One sort, `bonded`, is a store and not a cell; the link to a brig is only that it is locked up well.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
