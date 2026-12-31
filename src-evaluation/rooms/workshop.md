# rooms/workshop.js

[Source](../../src/rooms/workshop.js) · 57 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign WORKSHOP is like. It is a record of data, no code.

- **Placed:** zone engineering, 3 x 2 cells of 4 m, one for every 250 people, always aboard, comes with tools
- **Sorts** (rooms that inherit from it): `hobby`, `potting`, `bots`, `smithy`, `joinery`, `electrics`, `vehicles`, `repairs`
- **Also set here:** `lining`, `wall`, `centre`, `behind`, `steam`, `posters`, `tapes`, `robots`, `pages`

**Remarks.** Eight sorts, one of them `bots`: the bay of the robots. `NEVER` in `plan/infest` and a list in `ship/later` call it `botbay`, a name that no longer exists, so those two entries do nothing (see `plan/infest`).

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
