# game/air.js

[Source](../../src/game/air.js) · 128 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 6 | 7 | 7 |

**What it does.** Ribbons that flutter at the air outlets, the sound of fans and draughts, and the lamp behind slow fans that goes bright and dark.

**Names.** *(corrected, see below)* `fogDepth` is the distance to the nearest fan. `air.y` is an angle (yaw). `this.time` is the wait until the next hum, while the local `time` is the clock. `b` is "a big fan".

**Shortcomings.** `update` does four unrelated things in one go (ribbons, lamps, fans, draught).

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `fogDepth` → `nearestFan`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `game/fauna.js`, `game/insects.js`, `ship/geo.js`
