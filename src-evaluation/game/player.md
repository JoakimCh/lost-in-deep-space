# game/player.js

[Source](../../src/game/player.js) · 426 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** His body as a box: walking, crouching, stairs, swimming, climbing out of water, floating without weight, and where the camera is.
**Names.** *(corrected, see below)* Half words: `up2`, `minH`, `rise`. `bottom` is how fast the speed follows the stick. `drag` is the new place, a box and the damping. `place` and `innerPlace` are steps sideways and forward. `time` in `swims` and `fly` is a new place. `round(round, …)` uses one name for the function and what it gets.
**Redundant.** The loop that moves him along one axis after the other and stops him at what is solid is written three times (walk, swim, fly). One function with a list of boxes would do.
**Good.** Steps, sills and slopes are handled carefully, with the reason written beside each number.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `bottom` → `follow` or `pace`, `place` → `sideways`, `innerPlace` → `ahead`, `drag` → `edge` or `box`, `time` → `edge`, `round` → `girth`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `game/climb.js`
