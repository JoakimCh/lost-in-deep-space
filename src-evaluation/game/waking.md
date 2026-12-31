# game/waking.js

[Source](../../src/game/waking.js) · 166 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The bar on the loading screen: the ship seen from the side, whose windows come on. How long each step takes is remembered from last time on this device.
**Names.** *(corrected, see below)* `channel` is the height of a deck in the drawing, `seconds` the number of pixels to a point. `value` is the name of a step. The keys still begin with `erebos`, a former name of the game.
**Good.** The bar never stands still and never lies much, and the header says how.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `channel` → `deckHigh`, `seconds` → `perPoint`, `value` → `step`.

## Facts from the code

- **Used by:** `main.js`
- **Imports:** `ship/sections.js`
