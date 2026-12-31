# ship/blower.js

[Source](../../src/ship/blower.js) · 235 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The fan room: the snail-shaped blower with its wheel, belt and motor, and the filters.
**Names.** *(corrected, see below)* `radius` in `pleats` is the number of folds. `breadth` is half the length of the room. `fanroom_` is the function behind `fanroom`: a name like `drawFanroom` would say so.
**Good.** The wheel is drawn with a dice of its own, so it never changes the rest.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `radius` → `folds`, `breadth` → `halfLong`, `fanroom_` → `drawFanroom`.

## Facts from the code

- **Used by:** `ship/middle.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `lib/chance.js`, `lib/numbers.js`
