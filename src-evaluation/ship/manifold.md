# ship/manifold.js

[Source](../../src/ship/manifold.js) · 613 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** Where a section's pipes meet: walls of risers, header or gauge board, the vessel in the middle, and the lit column of water next door.
**Names.** *(corrected, see below)* `hereY` is an angle in `bolts`, `band` and `grip`, and a radius in `head`. `y` in the column is an angle in half of the loops. `size` is a list of corners, a colour part, a radius and a kind of wall. `thick` in `band` is the right edge. `list` is a function, a length and an amount of climbing. `count = 1.02` in the column is the radius of the bars. `barAngle` in `shade` is how much light. `bend` is a colour in the jellyfish. `turn` in `dim` and `skin` is a colour.
**Shortcomings.** `column_` is 290 lines: lid, water, weed, jellyfish, climbers and cage are six things.
**Good.** Only the far side of the glass is drawn, with the reason. What grows takes hold of the bars.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `hereY` → `angle` or `turnedBy`, `thick` → `y1` or `right`, `size` → `radius` or `corners` or `sort` or `v`, `count` → `barRadius`, `list` → `long` or `climb`, `barAngle` → `light`, `bend` → `color`, `turn` → `tint`.

## Facts from the code

- **Used by:** `ship/odd.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `dice` (param, line 83), `height` (param, line 172), `u` (param, line 379)
