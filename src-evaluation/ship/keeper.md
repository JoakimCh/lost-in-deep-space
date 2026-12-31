# ship/keeper.js

[Source](../../src/ship/keeper.js) · 295 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Round an aquarium: the landscape in a dry tank, the painted chart of fish, and the corner of whoever fed them, with the count that always goes up.
**Names.** *(corrected, see below)* `many` is a radius in `rock`, a profile in the lighthouse and the bucket, a part of a colour in `fish`, and a number of fish in the count: only the last is right. `mark` is a z in `put`. `otherHalfDeep` where there is only one. `sine` in `scape` is a side. `length` and `width` in `rock` are brightness. `cosine` in the paint is a colour.
**Dead or redundant.** `.rotZ(0)` on the nets.
**Good.** The story of the count and the sixth fish.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `many` → `radius` or `profile` or `v` or `backPart`, `mark` → `hereZ` or `z`, `otherHalfDeep` → `halfDeep` or `deepHalf`, `sine` → `side`, `length` → `shade`, `width` → `shade`, `cosine` → `color`.

## Facts from the code

- **Used by:** `ship/aqua.js`
- **Imports:** `ship/geo.js`, `ship/shared.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`, `lib/vectors.js`
