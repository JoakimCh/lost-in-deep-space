# ship/turbine.js

[Source](../../src/ship/turbine.js) · 216 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The turbine of the engine rooms, along x.
**Names.** *(corrected, see below)* `turbine_(site, list, deep, ...)`: `list` is the length and `deep` half the width. `amount` is a radius. In the bands `width` is the second x.
**Shortcomings.** 200 lines in one go, though every part has its own comment and could be a function.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `list` → `long`, `deep` → `halfWide`, `amount` → `radius`, `width` → `nextX`.

## Facts from the code

- **Used by:** `ship/machinery.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `lib/chance.js`
