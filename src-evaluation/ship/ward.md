# ship/ward.js

[Source](../../src/ship/ward.js) · 291 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 8 |

**What it does.** The sickbay's couch, the drip stand, the lamp, and a sheet with a temperature curve.
**Names.** *(corrected, see below)* In `chart`, `list` and `radius` are left and right, `distance` is a y. In `drip`, `x0` is an angle. `x0` in the gas spring is a point.
**Dead or redundant.** `const x0`, `const normal` and `const seat` in `couch` are computed and not used. A `push().move(0, 0, 0)` round the bellows.

<!-- first scores 9 9 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `list` → `left`, `radius` → `right`, `distance` → `y1`, `x0` → `angle` or `point`.

## Facts from the code

- **Used by:** `ship/props.js`, `ship/sickroom.js`
- **Imports:** `ship/geo.js`, `ship/cushion.js`, `ship/bedding.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `u` (param, line 123), `seat` (const, line 195), `normal` (const, line 258), `x0` (const, line 211)
