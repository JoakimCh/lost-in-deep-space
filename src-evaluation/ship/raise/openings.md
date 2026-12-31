# ship/raise/openings.js

[Source](../../../src/ship/raise/openings.js) · 188 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** Where the doors, windows, hatches and crawlways are, before the first wall is drawn. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `lib/chance.js`, `rooms/index.js`, `ship/core.js`, `ship/crawlway.js`, `ship/geo.js`, `ship/layout.js`, `ship/loft.js`, `ship/viewports.js`, `ship/raise/common.js`
