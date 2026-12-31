# game/windup.js

[Source](../../src/game/windup.js) · 287 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 8 |

**What it does.** Two wind-up toys that walk, turn at what stops them, and once in the whole game come back.
**Names.** *(corrected, see below)* `slack` in `rigged` is a function that builds the toy. `width` is the side, minus one or one. `ball` is the toy in the room's list, and `ball.size` its own number for chance. `turn` in `update` is the way to him.
**Good.** The rig (which part moves how) is explained in one line beside the shader.

<!-- first scores 9 7 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `slack` → `build`, `width` → `side`, `ball` → `toy`, `turn` → `toHim`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `game/insects.js`, `game/fauna.js`, `lib/chance.js`, `lib/clock.js`, `lib/numbers.js`
