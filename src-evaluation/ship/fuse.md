# ship/fuse.js

[Source](../../src/ship/fuse.js) · 222 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** The section's fuse cabinet: meters, main switch, porcelain fuses (one missing while the section is dark), breakers, the cables, and two leaves with a warning sign and a drawing.
**Names.** *(corrected, see below)* `ordered(share, radius)` gives the smaller and larger of two places; in `box` they are then called `lamp` and `width`, in the drawing `length` and `height`, though both are places along x. `HALF` is how high the cabinet begins. `ok` and `works` say almost the same.
**Shortcomings.** One function of 195 lines. The comment "the last one left a black mark" stands above both cases.
**Good.** `dice.apart` keeps a dark section from being built differently from a lit one.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `lamp` → `from`, `width` → `to`, `length` → `from`, `height` → `to`, `share` → `first`, `radius` → `second`, `HALF` → `BOTTOM`, `ok` → `intact`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/fittings.js`, `ship/modern.js`, `ship/signs.js`
