# game/loft.js

[Source](../../src/game/loft.js) · 191 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 6 | 8 | 7 |

**What it does.** Gratings in the corridor ceilings with a ladder that folds down.

**Names.** *(corrected, see below)* `this.geo` is the game. `this.renderer` is the list of pieces of the ladder, while `this.geo.renderer` is the renderer. Both are plainly wrong. `pos` in `update` is the ladder in use, so that one reads `pos.pos`.

**Bugs.** None found.

<!-- first scores 9 7 4 8 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `geo` → `game`, `pos` → `climbed`, `this.geo` → `this.game`, `this.renderer` → `this.rungs`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `render/shape.js`, `ship/loft.js`, `game/climb.js`, `lib/chance.js`
