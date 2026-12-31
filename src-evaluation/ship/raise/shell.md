# ship/raise/shell.js

[Source](../../../src/ship/raise/shell.js) · 432 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** Floor, ceiling and walls of whatever kind of room it is, and then everything in it. One step of raise() in rooms.js. `build` is the room so far: each step takes what it needs from it.

**Worth knowing.** Cut out of `ship/rooms.js` on 31 December 2026; before that its code stood there. `shellAndThings` is 400 lines, because floor, ceiling and stairs hang together in tall rooms.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `lib/chance.js`, `ship/aqua.js`, `ship/bath.js`, `ship/crawlway.js`, `ship/dome.js`, `ship/fittings.js`, `ship/flying.js`, `ship/food.js`, `ship/gallery.js`, `ship/geo.js`, `ship/giant.js`, `ship/junction.js`, `ship/lair.js`, `ship/loft.js` and 16 more
