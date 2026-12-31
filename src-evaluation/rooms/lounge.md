# rooms/lounge.js

[Source](../../src/rooms/lounge.js) · 56 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 9 | 9 |

**What it does.** Says what the room with the sign LOUNGE is like. It is a record of data, no code.

- **Placed:** zone living, 3 x 3 cells of 4 m, one for every 220 people
- **Sorts** (rooms that inherit from it): `watch`, `playroom`, `music`, `games`, `waiting`, `hands`, `crewroom`, `loaders`
- **Also set here:** `lining`, `wall`, `centre`, `moss`, `posters`, `screens`, `loot`, `tapes`, `seeds`, `robots`, `pages`

**Remarks.** Eight sorts, the richest file after `storage`. It is where the settlement shows best. Still readable, because each sort is a few lines.

**Bugs.** None found.

## Facts from the code

- **Used by:** `rooms/index.js`
- **Imports:** nothing
