# game/term.js

[Source](../../src/game/term.js) · 297 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 5 | 7 |

**What it does.** What a terminal can do besides text: a camera feed drawn as lines, the nearest lift and medbay, and letting go of dead doors.
**Names.** *(corrected, see below)* `innerCosine`, `innerSine` belong to the turn, `cosine`, `sine` to the tilt. `total` and `count` are the width and depth of the room. `box` in `view` is a height. `loaded` in `specials` is a door. `pit` is half of pitch.
**Dead or redundant.** `camera` and `held` are exported and used only here.
**Shortcomings.** `camera` is 200 lines in one function, with its own small 3D engine inside. The bulkhead answer for a door that is not loaded writes 0 and then 1 to the same place.

<!-- first scores 8 6 6 5 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `box` → `height`, `loaded` → `door` or `firstDoor`, `pit` → `halfTilt`, `innerCosine` → `turnCosine`, `innerSine` → `turnSine`, `cosine` → `tiltCosine`, `sine` → `tiltSine`, `total` → `wide`, `count` → `deep`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/core.js`, `ship/layout.js`, `ship/sections.js`, `ship/rooms.js`, `ship/plan.js`, `lib/chance.js`, `lib/clock.js`, `rooms/index.js`
- **Exported, imported by nobody:** `camera` (local 4), `held` (local 2)
