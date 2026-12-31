# game/lightinfo.js

[Source](../../src/game/lightinfo.js) · 253 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 7 | 8 |

**What it does.** Test help: a frame round every lamp with why it is on or off, and a line that says exactly where he stands.

**Bugs, caused by the renaming** *(corrected, see below)*
- Lines 176 and 205: the log is written with `size:` and read with `item.text`. Every line reads “undefined”.
- Lines 103 and 229: `lamp.width`. It must be `lamp.weight`, how much of the lamp's light counts just now.

**Names.** *(corrected, see below)* `phase` is the height of the box of text and `power` its width. `step` and `index` are the place on the screen. `points` are the lines of text.

**Shortcomings.** `draw` is 130 lines.

<!-- first scores 5 7 6 7 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `phase` → `boxHigh`, `power` → `boxWide`, `points` → `rows` or `texts`, `step` → `x`, `index` → `y`.

## Facts from the code

- **Used by:** `game/dev.js`, `game/game.js`
- **Imports:** `lib/maths.js`, `game/dev.js`
