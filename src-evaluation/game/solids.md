# game/solids.js

[Source](../../src/game/solids.js) · 230 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 9 | 9 | 9 |

**What it does.** What stops something: boxes and round things near a place, and the first thing along a line.

**Worth knowing.** Cut out of `game/world.js` on 31 December 2026; before that its code stood there. Makes nothing new in a picture. The names in `ray` were `ix`, `ax` and `boxX`; they are `perX`, `x0` and `x1` now.

## Facts from the code

- **Used by:** `game/doorways.js`, `game/lighting.js`, `game/sight.js`, `game/world.js`
- **Imports:** `game/doorways.js`, `game/levels.js`
