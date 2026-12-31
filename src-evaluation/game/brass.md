# game/brass.js

[Source](../../src/game/brass.js) · 175 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Empty cartridges and dropped magazines: they bounce, ring, turn, sink, and lie down.

**Names.** *(corrected, see below)* `turn` in the filters is a box he can bump into in one place and a number in another. The rest is good.

**Dead or redundant.** The word `step` runs twice per picture when pictures are slow: right, but worth a comment.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `turn` → `box` or `v`.

## Facts from the code

- **Used by:** `game/arms.js`
- **Imports:** `render/poses.js`, `lib/maths.js`, `ship/geo.js`, `game/fauna.js`, `render/shape.js`, `game/insects.js`, `lib/chance.js`, `lib/geometry.js`
