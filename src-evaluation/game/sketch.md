# game/sketch.js

[Source](../../src/game/sketch.js) · 135 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** Turns the picture on screen into a pencil drawing, and keeps the pages apart from the save.
**Names.** *(corrected, see below)* `columns` is the number of all pixels. `uint32Array` counts the edges by strength. `darkest` adds up how many pixels are taken so far. `table` is how dark each spot is.
**Good.** Tones are ranked, not measured, and the comment says why. The page is thrown out when storage is full instead of failing.

<!-- first scores 9 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `columns` → `pixels` or `total`, `uint32Array` → `strengths`, `darkest` → `taken`, `table` → `darkness`.

## Facts from the code

- **Used by:** `game/booth.js`, `game/death.js`, `game/pastimes.js`, `game/ui.js`, `main.js`
- **Imports:** `game/save.js`, `lib/numbers.js`
