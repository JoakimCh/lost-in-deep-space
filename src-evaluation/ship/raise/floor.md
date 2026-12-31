# ship/raise/floor.js

[Source](../../../src/ship/raise/floor.js) · 171 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** The ground: what the floor and ceiling are drawn with, and how moss and rust spread over them. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `lib/chance.js`, `ship/core.js`, `ship/corner.js`, `ship/geo.js`, `ship/growth.js`, `ship/moss.js`, `ship/plan.js`, `ship/street.js`
