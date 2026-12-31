# ship/goods.js

[Source](../../src/ship/goods.js) · 236 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Things that are only kept: sacks, rolled carpets, paint tins, and something under a tarpaulin.
**Names.** *(corrected, see below)* `halfDeep` in `tarp` is a list of humps (the same mistake as in `covered.js`). `seed` in `sacks` is the colour of the grain: right word, wrong thing in this code base. `turn` and `to` in `smooth` are the two ends. `x0` in `rolls` is a number of points.
**Shortcomings.** `smooth` is written out here for the fifth time in this folder. Dropping of a tin: `if (...) continue` as the last statement of a loop does nothing.
**Good.** "Whatever it is, it was worth covering."

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `halfDeep` → `humps`, `to` → `hump`, `seed` → `grain`, `turn` → `from`, `x0` → `pointCount`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/cushion.js`, `ship/signs.js`, `lib/numbers.js`
