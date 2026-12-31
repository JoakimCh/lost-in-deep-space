# ship/shower.js

[Source](../../src/ship/shower.js) · 343 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Shower cubicles, a corner table for two, and the bench with pegs in the middle of a shower room.
**Names.** *(corrected, see below)* `hung` is an imported towel and, inside `stall`, whether the hose hangs up. `width` is an angle in the rolled towel and a place in `stall`. `towel` is a function and a colour. `distance` is how far the curtain is drawn. `scale` is a side.
**Redundant.** Two kinds of towel come from two places (props.js and lock.js).

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `hung` → `hoseHung`, `width` → `angle` or `hoseX`, `distance` → `drawn`, `scale` → `side`, `towel` → `color`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/cushion.js`, `ship/props.js`, `ship/cloth.js`, `ship/modern.js`, `ship/middle.js`, `ship/lock.js`, `ship/home.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`
