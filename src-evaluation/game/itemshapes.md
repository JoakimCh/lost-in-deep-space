# game/itemshapes.js

[Source](../../src/game/itemshapes.js) · 197 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** What loose things look like: magazines, cans, tapes, spare parts. Each is drawn once and used wherever one lies.

**Worth knowing.** Cut out of `game/game.js` on 31 December 2026; before that its code stood there. One long list of `if (kind === …)`, one after the other.

## Facts from the code

- **Used by:** `game/dens.js`, `game/game.js`, `game/taking.js`
- **Imports:** `game/arms.js`, `ship/guns.js`, `ship/geo.js`, `lib/chance.js`, `render/shape.js`
