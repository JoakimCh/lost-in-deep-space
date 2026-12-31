# game/birds.js

[Source](../../src/game/birds.js) · 302 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** Finches and canaries in the great garden: they sit, feed, sing, flee, and one comes to look at him if he sits still for long.

**Names.** *(corrected, see below)* `bird.id` is whether it is bent down to peck (the shader's fourth number). `innerFree` is the high perches. `step` in `load` is the kind of bird.

**Shortcomings.** `update` looks at the garden of the first bird only. With one garden per ship that is right.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerFree` → `highPerches`, `step` → `kind`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `game/insects.js`, `game/fauna.js`, `lib/chance.js`, `lib/numbers.js`
