# ship/raise/stand.js

[Source](../../../src/ship/raise/stand.js) · 140 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Putting a piece of furniture in its place, and taking it back when it stands in something else. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `ship/raise/furnish.js`, `ship/raise/loot.js`, `ship/raise/shell.js`, `ship/raise/walls.js`, `ship/raise/wells.js`
- **Imports:** `ship/raise/common.js`
