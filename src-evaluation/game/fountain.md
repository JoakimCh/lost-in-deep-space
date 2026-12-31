# game/fountain.js

[Source](../../src/game/fountain.js) · 111 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 8 | 8 | 9 | 9 |

**What it does.** Drops from rim to rim in the fountains that still run, worked out from the clock alone.

**Names.** *(corrected, see below)* `step` is the radius of the rim, `count` the number of threads, `layers` the drops in each.

**Good.** Nothing is kept or simulated, and it is only done for the nearest one.

**Bugs.** None found.

<!-- first scores 10 8 7 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `layers` → `drops`, `step` → `rimRadius`, `count` → `threads`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `game/drips.js`, `lib/chance.js`
