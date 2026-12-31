# game/showers.js

[Source](../../src/game/showers.js) · 229 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 6 | 7 | 8 |

**What it does.** The showers: rust first, then clear, hot as long as the ship has heat. Washes and warms him and leaves him wet. Towels.
**Names.** *(corrected, see below)* `room` is a running shower all through the file, which misleads every time. `frame` is a drop. `drops` is a number on a shower and a list of drops in `update`.
**Dead or redundant.** `const pick = a => luck.pick(a)` saves nothing.
**Good.** The noise calls the brood, the water bill is paid, and each remark is said once.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `room` → `shower`, `frame` → `drop`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `game/drips.js`, `lib/chance.js`
