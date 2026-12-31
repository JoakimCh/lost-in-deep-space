# ship/raise/lamps.js

[Source](../../../src/ship/raise/lamps.js) · 98 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** Lamps under the ceiling, and where there is space for one. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `ship/raise/furnish.js`, `ship/raise/wells.js`
- **Imports:** `lib/chance.js`, `ship/geo.js`, `ship/walls.js`, `ship/raise/common.js`
