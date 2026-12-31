# ship/gear.js

[Source](../../src/ship/gear.js) · 352 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** Weights bench, dumbbells, running machine with its display, a side of meat on its hook, what lies in a freezer, and the painted lines of a court.
**Names.** *(corrected, see below)* `[radius, width, thick]` for a weight: `thick` is its colour; the same in `bell` and in the parcel. `left` and `turn` are the two outlines `at` lies between. `origin` in `carcass` is the material, not a place. `X` and `x` stand side by side in the bag.
**Shortcomings.** Four subjects in one file (gym, freezer, court) that have nothing to do with each other.
**Good.** `SEG` holds only the digits that are shown, which is all it needs. `frozen` returns how high it came, so that snow can lie on it.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `thick` → `color`, `left` → `below`, `turn` → `above`, `origin` → `material`, `X` → `share`.

## Facts from the code

- **Used by:** `ship/food.js`, `ship/furniture.js`, `ship/machinery.js`, `ship/middle.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/cushion.js`, `lib/numbers.js`
