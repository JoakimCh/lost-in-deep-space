# render/shade.js

[Source](../../src/render/shade.js) · 125 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 8 | 8 |

**What it does.** Remembers the shadow of each lamp in a small box of cells, so that it is worked out only when something changes. Up to 20 lamps, two renewed per picture.

**Names** *(corrected, see below)*
- `square` in `update` is a slot with work to do.
- In `reduce((sum, box) => …)` nothing is summed and nothing is a box: it looks for the slot that was used longest ago. The same in `sort((a, box) => …)`.
- `row` is a hole in a wall.

**Bugs.** None found. The buffer size (464 bytes) agrees with the 116 numbers written.

<!-- first scores 9 7 5 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `sum` → `oldest`, `box` → `b`, `row` → `hole`, `slot2` → `one`, `slot3` → `due`.

## Facts from the code

- **Used by:** `render/numbers.js`, `render/renderer.js`
- **Imports:** `render/lib.js`, `lib/gpu.js`, `ship/core.js`
