# plan/aboard.js

[Source](../../src/plan/aboard.js) · 44 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 10 | 9 | 9 | 9 |

**What it does.** The six zones, what can be left out of a ship, and which room feeds each kind of pipe. The kinds of rooms come from `src/rooms/`.

**Bugs.** None found.

**Shortcomings.** `FEATURES` lists rooms by name. A room says about itself nearly everything else, so `feature: 'leisure'` in the room's own file would follow the project's rule that no list of rooms stands elsewhere.

## Facts from the code

- **Used by:** `blueprint/main.js`, `blueprint/viewer.js`, `game/grid.js`, `game/map.js`, `plan/basin.js`, `plan/draw.js`, `plan/infest.js`, `plan/manifest.js`, `plan/planner.js`, `plan/rules.js`, `plan/safety.js`, `plan/sketch.js`, `plan/streets.js`, `ship/sections.js` and 4 more
- **Imports:** `rooms/index.js`
