# game/balls.js

[Source](../../src/game/balls.js) · 244 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** Balls that he can kick, shoot at, and that roll and bounce. A red one that rolled into the dark comes back once.

**Names.** *(corrected, see below)* In `struck(point, v, max, bar)` `time` is a distance along the shot. In `velocity.map(ball => ball * .55)` `ball` is a number, inside a function where `ball` is a ball. `see(see)` has the same name for the method and its argument. `cells` in `blast` is the middle of the explosion. `geo` and `game` both stand for the drawing kit in `KIND`.

**Bugs.** None found.

<!-- first scores 9 7 5 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `time` → `along`, `geo` → `game` or `shape`, `ball` → `v`, `cells` → `middle`, `game` → `geo` or `kit`, `geo2` → `geo`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `ship/geo.js`, `render/shape.js`, `game/insects.js`
