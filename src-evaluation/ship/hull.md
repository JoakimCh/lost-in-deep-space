# ship/hull.js

[Source](../../src/ship/hull.js) · 225 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 7 | 7 |

**What it does.** The ship from outside round an open lock: plates, windows, masts, dishes, frames; and the loose things that go out with him.
**Names.** *(corrected, see below)* `nextAngle` is a depth in `plate`, a yes or no in the windows and an angle in the tunnel. `nextSine` is the colour of a plate. `x` is a depth in `plate` and an angle in the lock. `win` and `near` are fine.
**Dead or redundant.** `.map((v, i, x) => v * x.k || v)` asks an array for a field `k` that never existed, gets no number, and falls back to `v`: it does nothing. Older than the renaming. The header mentions "stream 345".

<!-- first scores 8 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `x` → `z0` or `angle`, `nextAngle` → `z1` or `lit`, `nextSine` → `tint` or `v`.
- A `map` that did nothing is gone.

## Facts from the code

- **Used by:** `game/outside.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `lit` (const, line 36), `i` (param, line 45)
