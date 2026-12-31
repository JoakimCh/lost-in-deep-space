# game/outside.js

[Source](../../src/game/outside.js) · 193 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** The outer door of an airlock, in two steps, and the picture from outside when he has opened it.

**Names.** *(corrected, see below)* `otherDRIFT` is how fast he drifts away: `DRIFT` was taken by the pose of the body. `theGame` in the constructor is the game.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `theGame` → `game`, `otherDRIFT` → `AWAY`.

## Facts from the code

- **Used by:** `game/death.js`, `game/game.js`
- **Imports:** `lib/things.js`, `render/shape.js`, `game/insects.js`, `ship/man.js`, `ship/hull.js`
