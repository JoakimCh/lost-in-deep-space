# ship/raise/furnish.js

[Source](../../../src/ship/raise/furnish.js) · 675 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 7 | 4 | 6 |

**What it does.** Furniture: along the walls, in the corners, in the middle, and the lamps over it. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there. **The longest function left in the ship:** `furnish`, some 600 lines. Its parts share the list of free places along the walls, and every throw of the dice has to stay in order.

## Facts from the code

- **Used by:** `ship/raise/shell.js`
- **Imports:** `lib/chance.js`, `plan/streets.js`, `rooms/index.js`, `ship/cabin.js`, `ship/core.js`, `ship/corner.js`, `ship/crawlway.js`, `ship/fittings.js`, `ship/geo.js`, `ship/industry.js`, `ship/junction.js`, `ship/layout.js`, `ship/made.js`, `ship/middle.js` and 16 more
