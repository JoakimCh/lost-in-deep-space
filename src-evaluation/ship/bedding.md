# ship/bedding.js

[Source](../../src/ship/bedding.js) · 216 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Mattress with a hollow, pillow with a dent, blanket that hangs over the front, a sheet turned down, folded blankets and towels, and `bedding`, which makes a whole bed in one of three states.
**Names.** *(corrected, see below)* `list` is half the length and `depth` half the width of a mattress. `firstVertex` in `blanket` is how close its waves are, not a vertex. `ph2` is a second phase. `back` in `smooth` is where it ends. `onTop` only calls `top`.
**Good.** `mattress` gives back the height of its top, and everything else lies on that.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `list` → `halfLong`, `depth` → `halfWide`, `firstVertex` → `waves`, `ph2` → `otherPhase`, `back` → `to`.

## Facts from the code

- **Used by:** `ship/berth.js`, `ship/cabin.js`, `ship/camp.js`, `ship/cells.js`, `ship/closet.js`, `ship/evening.js`, `ship/furniture.js`, `ship/household.js`, `ship/lock.js`, `ship/middle.js`, `ship/modern.js`, `ship/parlour.js`, `ship/sickroom.js`, `ship/street.js` and 3 more
- **Imports:** `ship/geo.js`, `lib/numbers.js`, `lib/vectors.js`
