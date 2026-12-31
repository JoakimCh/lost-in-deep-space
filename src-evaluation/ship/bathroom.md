# ship/bathroom.js

[Source](../../src/ship/bathroom.js) · 314 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** Two pieces of the small washroom: toilet and basin with everything on them, and the corner with towels, robe, basket and scales.
**Names.** *(corrected, see below)* `breadth` and `wide` in `loo` are where the toilet and the basin stand (x), not sizes. `long` is an angle in four places. `width` is a distance from the middle. `span` is minus one or one: which side the toilet is on. `turned` and `turnedAt` say well what they do.
**Shortcomings.** The towel over the rail is a small masterpiece of folds that belongs beside `towel` in `lock.js` and `props.js`: there are now three ways to draw a towel.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `breadth` → `toiletX`, `wide` → `basinX`, `span` → `toiletSide`, `long` → `angle`, `width` → `offset`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/lavatory.js`, `ship/fittings.js`, `ship/cloth.js`, `ship/modern.js`, `ship/home.js`, `ship/lock.js`, `ship/berth.js`, `ship/shared.js`, `lib/numbers.js`
