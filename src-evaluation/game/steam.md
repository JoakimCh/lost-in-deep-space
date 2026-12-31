# game/steam.js

[Source](../../src/game/steam.js) · 229 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** Steam: burst pipes with a handwheel, holes shot in pipes, gas out of bottles, and his own breath in the cold. The fog draws the nearest one, the others are loose puffs.
**Names.** *(corrected, see below)* `points` is one place. `worldPo` is a broken word. `stroke` in `pierce` is the line of pressure. `across` is how long it lasts. `pressure` in `breath` is the way he faces.
**Shortcomings.** `const DAMP = …` stands in the middle of the imports. The distance to a jet is worked out twice in the same words.
**Good.** A pipe holds its steam once, and that is saved at once.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `across` → `lasts`, `pressure` → `dir` or `ahead`, `stroke` → `line`, `points` → `point`, `worldPo` → `v`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/plan.js`, `game/react.js`, `lib/chance.js`, `lib/clock.js`, `rooms/index.js`, `lib/vectors.js`
