# ship/forge.js

[Source](../../src/ship/forge.js) · 583 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** The three large machines of the great works: a press, a train of gears that really mesh, and the head of a rock borer.
**Names.** *(corrected, see below)* `left` is an angle in most of the file and half a width in `wheel`. `halfB`, `innerAt`, `pi` are points on the rim of a wheel. `third` and `fourth` are the two smaller wheels; `[x, hereY, wide]`. `wide` in `gears_` is where the motor stands and also how large a bearing is.
**Dead or redundant.** `if (SIN(angle) * 0 + COS(angle) < -9) continue` can never be true. `.map((v, index) => v)` and `.map(v => v)` (three times) do nothing. The header mentions "stream 299"; the chances go by name now.
**Shortcomings.** `press_` is 195 lines and `borer_` 155.
**Good.** The teeth fit: `mesh` works out the angle from the number of teeth.

<!-- first scores 8 7 5 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `left` → `angle` or `half`, `at` → `radius`, `innerAt` → `nextPoint`, `halfB` → `nextRim`, `pi` → `rim`, `wide` → `motorX` or `bearing`, `at (in at)` → `radius`.

## Facts from the code

- **Used by:** `ship/giant.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/props.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `Dice` (import, line 8), `index` (param, line 33)
