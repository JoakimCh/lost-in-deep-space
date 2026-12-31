# ship/raise/begin.js

[Source](../../../src/ship/raise/begin.js) · 434 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 7 | 7 |

**What it does.** The beginning of a room: its dice, its look, what it collects while it is built, and `site`, which every builder of furniture gets. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there. `begin` is 400 lines, most of it `site`, the kit every builder of furniture gets. That could be a file of its own.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `lib/chance.js`, `plan/manifest.js`, `rooms/index.js`, `ship/core.js`, `ship/geo.js`, `ship/growth.js`, `ship/middle.js`, `ship/pipes.js`, `ship/plan.js`, `ship/supper.js`, `ship/variants.js`, `ship/walls.js`, `ship/raise/kit.js`
