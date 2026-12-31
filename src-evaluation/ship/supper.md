# ship/supper.js

[Source](../../src/ship/supper.js) · 360 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The table of a shared galley: laid, half peeled potatoes, or chairs up for mopping. `spot` finds a place where one can walk round it.
**Names.** *(corrected, see below)* `spot(list, profile, alongX, colliders, fronts, angle, z)`: `list, profile` are the two lengths of the room and `angle, z` half the size of the table; `mirror` the room to leave free, and a point in `cloth`; `measure` the same. `shade, tint2` two colours; `scale` a colour channel.
**Good.** The search for a free place is short and can be used for other furniture.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `list` → `roomWidth`, `profile` → `roomDepth`, `angle` → `halfWide`, `z` → `halfDeep`, `mirror` → `margin` or `middle`, `measure` → `margin`, `shade` → `tintA`, `tint2` → `tintB`, `scale` → `v`.

## Facts from the code

- **Used by:** `ship/raise/begin.js`, `ship/raise/furnish.js`, `ship/raise/walls.js`
- **Imports:** `ship/geo.js`, `ship/household.js`, `ship/turner.js`, `ship/shared.js`, `lib/chance.js`, `lib/numbers.js`
