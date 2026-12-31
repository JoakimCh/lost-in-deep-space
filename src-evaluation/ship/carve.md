# ship/carve.js

[Source](../../src/ship/carve.js) · 251 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** A carved carousel horse, half painted, and its twisted pole. Every part is a row of ovals with a smooth curve through them.
**Names.** *(corrected, see below)* `mix` is the smooth curve through four neighbours; there `turn`, `at`, `after`, `distance` are simply the four. `list` is the last index. `holes` are the thicknesses of the hind leg. `skin` gives a point on the surface: a good name.
**Good.** Muscles come from the numbers in four short tables. The best answer in the project to "how do I make an animal by code".

<!-- first scores 9 8 6 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `turn` → `first`, `at` → `second`, `after` → `third`, `distance` → `fourth`, `list` → `last`, `holes` → `widths`.

## Facts from the code

- **Used by:** `ship/craft.js`
- **Imports:** `ship/geo.js`
- **Bound but never used:** `low` (const, line 62)
