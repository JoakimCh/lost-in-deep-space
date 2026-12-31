# ship/raise/wells.js

[Source](../../../src/ship/raise/wells.js) · 333 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** The rooms one goes through to another deck or another place: ladder, lift, tram stop. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there.

## Facts from the code

- **Used by:** `ship/raise/shell.js`
- **Imports:** `lib/chance.js`, `ship/cab.js`, `ship/core.js`, `ship/fittings.js`, `ship/gallery.js`, `ship/geo.js`, `ship/junction.js`, `ship/layout.js`, `ship/pipes.js`, `ship/plan.js`, `ship/rescue.js`, `ship/sections.js`, `ship/signs.js`, `ship/stop.js` and 5 more
