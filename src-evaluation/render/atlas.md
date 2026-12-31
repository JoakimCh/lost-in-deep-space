# render/atlas.js

[Source](../../src/render/atlas.js) · 162 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** Draws one canvas of 1024 x 2560 when the game starts: 15 computer screens, 16 sheets of paper, gauges and signs, and below them the letters for all signs. The surface shader reads it as one texture (`atlas`).

**Names** *(corrected, see below)*
- `column` is the kind of screen (`i % 6`), not a column.
- `left` in the letters is the number of the arrow, or -1 for a letter.
- `step` is a graph, `index` a position along it, `margin` the pen's place on the line, `innerFillStyle` the ground colour and `fillStyle` the ink.

**Shortcomings**
- The sizes (256, 64 x 128, 2048, ten rows) are repeated as plain numbers here, in `render/lib` (`vec2f(4., 10.)`) and in `ship/signs`. Moving one means finding the others.
- Screen 0 is never drawn; the shader uses it for a black screen. No comment says so.
- The ship's name EREBOS stands here and in `prints` as plain text, several times.

**Bugs.** None found.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `column` → `kind`, `left` → `arrow`, `margin` → `penY`, `innerFillStyle` → `ground`, `fillStyle` → `ink`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `render/prints.js`, `ship/signs.js`, `lib/chance.js`
