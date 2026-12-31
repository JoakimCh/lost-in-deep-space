# rooms/cryo.js

[Source](../../src/rooms/cryo.js) · 29 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign SUSPENSION is like. It is a record of data, no code.

- **Placed:** called "cryo hall" on the plan, zone cargo, 5 x 4 cells of 4 m, 2 decks high, one for every 1000 people, always aboard, comes with revival, cryocontrol
- **Sorts** (rooms that inherit from it): `suspension`
- **Also set here:** `wall`, `behind`, `screens`, `robots`

**Remarks.** `per: 1000` with `with: revival…` decides how many halls and what comes along: easy to follow.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
