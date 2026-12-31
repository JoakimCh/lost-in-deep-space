# ship/boat.js

[Source](../../src/ship/boat.js) · 366 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** The small ship in the dock, whole or stripped to its frames: hull, plates, nose with panes, wings, engines, legs, door, ladder, name.
**Names.** *(corrected, see below)* `share` and `size` are used for places along a wing. `pointAt` in the wing takes `(size, share, side, lay)`. In the list `[size, amount, share]` the third is a colour. `DOOR` is half the angle of the window in the nose. `BAYS` are where the plates meet. `lay` is how far something stands off the hull, and in `text` a point.
**Dead or redundant.** `side * hand > 0 ? 4 : 4` gives 4 either way.
**Shortcomings.** 330 lines in one function, though it has natural parts: hull, nose, open frame, wings, engines, legs, door.
**Good.** `at(distance, angle, lay)` puts anything on the hull. That one helper is why the rest is short.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `lay` → `off` or `point`, `size` → `along`.

## Facts from the code

- **Used by:** `ship/giant.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/fittings.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`, `lib/vectors.js`
