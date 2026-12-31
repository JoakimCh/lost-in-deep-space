# ship/left.js

[Source](../../src/ship/left.js) · 158 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** Rubber boot, wheelchair, bust, a row of waiting chairs.
**Names.** *(corrected, see below)* The last parameter of `boot` is called `side` but is the **size** (callers hand .95 or a factor). `corner.map(v => v * side)` then reads as if a boot could be mirrored. `round` and `radius` in `ring`: the ring and the thickness of its tube. `a = angle` in `bust` twice under two names. `innerFront` is how far the face stands out.
**Good.** A face out of bell curves: nose, brow, lips and ears each one line.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `side` → `size`, `round` → `ringRadius`, `radius` → `thick`, `innerFront` → `front` or `faceFront`.

## Facts from the code

- **Used by:** `ship/lockers.js`, `ship/street.js`
- **Imports:** `ship/geo.js`, `ship/shops.js`, `ship/seats.js`, `lib/numbers.js`
