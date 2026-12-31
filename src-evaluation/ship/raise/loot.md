# ship/raise/loot.js

[Source](../../../src/ship/raise/loot.js) · 189 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** What may be found here. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there. Numbers of loot must never be given twice: what was taken is remembered by room and number.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `lib/chance.js`, `rooms/index.js`, `ship/core.js`, `ship/geo.js`, `ship/plan.js`, `ship/raise/stand.js`
