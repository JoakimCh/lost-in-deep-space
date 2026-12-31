# ship/raise/walls.js

[Source](../../../src/ship/raise/walls.js) · 525 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 8 |

**What it does.** The walls: stretches between openings, their panels, what hangs on them, and the plates beside the doors. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `ship/raise/kit.js`, `ship/raise/shell.js`
- **Imports:** `lib/chance.js`, `rooms/index.js`, `ship/core.js`, `ship/crawlway.js`, `ship/fittings.js`, `ship/gallery.js`, `ship/geo.js`, `ship/innards.js`, `ship/junction.js`, `ship/pipes.js`, `ship/plan.js`, `ship/posters.js`, `ship/sections.js`, `ship/signs.js` and 6 more
