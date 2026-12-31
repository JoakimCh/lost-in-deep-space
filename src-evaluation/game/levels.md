# game/levels.js

[Source](../../src/game/levels.js) · 59 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Water that stands in rooms: how high, and how it evens out through open doors.

**Worth knowing.** Cut out of `game/world.js` on 31 December 2026; before that its code stood there. `joined` always gives all of the water below, whichever section one asks for.

## Facts from the code

- **Used by:** `game/below.js`, `game/doorways.js`, `game/lighting.js`, `game/pastimes.js`, `game/solids.js`, `game/world.js`
- **Imports:** `ship/plan.js`, `ship/sections.js`
