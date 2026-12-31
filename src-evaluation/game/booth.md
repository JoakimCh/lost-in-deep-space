# game/booth.js

[Source](../../src/game/booth.js) · 428 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** The photo booth: he sits, four flashes, and a strip of four small portraits drawn on a canvas. Some strips have something wrong with them, some were left by others.

**Names** *(corrected, see below)*
- In `person`, `tint` is the size of the person. The comment above still says `size`.
- `alpha` in `LEFT` is the description of a person. `count` in `strip` is the grain added to a dot, `loaded` the dots of the picture, `lit` in `target` the strip that was chosen and in `person` how far the face is turned.
- In the waving hand, `top, bottom, left, right` are x and y of the two ends of a finger.

**Dead or redundant.** `strip` is exported and used only here.

**Bugs.** None found.

<!-- first scores 9 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `tint` → `size`, `alpha` → `who`, `count` → `grain`, `loaded` → `dots`, `lit` → `turned` or `chosen`, `top` → `x0`, `bottom` → `y0`, `left` → `x1`, `right` → `y1`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `game/sketch.js`, `lib/chance.js`
- **Exported, imported by nobody:** `strip` (local 8)
