# game/drift.js

[Source](../../src/game/drift.js) · 128 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 8 | 9 | 9 |

**What it does.** Loose things that float in the hall without weight.

**Names.** *(corrected, see below)* `point` is the way from him to the thing. `game` is the drawing kit in `MAKE`, `geo` in two of them.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `point` → `towards`, `game` → `geo`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `render/shape.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `index` (const, line 80)
