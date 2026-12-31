# game/stream.js

[Source](../../src/game/stream.js) · 481 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 7 | 6 | 7 |

**What it does.** The stream, bit by bit: thrown, falling, landing on whatever is really there. Aims where he looks, sways when he has drunk, gives a shock on live wires and robots.
**Bugs, caused by the renaming.** *(corrected, see below)* Two names of the same thing no longer agree, and together they break the toilet:
1. A target is made with `reach` (`game/parts.js`, `game/still.js`), but line 227 compares with `aim.radius`. That is never true, so nothing ever lands in a bowl or in the funnel. He always misses, and the recycler never gets anything.
2. The bowl is handed over as `part` (`game/parts.js:428`), but lines 98–99, 176–183 and 230 read `aim.bowl`. If the first were repaired alone, the second would throw an error when he stops.
**Names.** *(corrected, see below)* `foe` is an angle in `splash` and a robot in `bots`. `ahead` is a bowl in `bowls`. `this.width` is the list of bowls with something in them. `depth` is how drunk he is. `room` in the drawing loop is a thickness. `toDrop` is an angle once and a line twice. `EVERY` and `checkWait` are the time between two drops.
**Good.** One of the most carefully made things in the game. It deserves to work.

<!-- first scores 4 6 5 6 5 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `foe` → `angle` or `robot`, `ahead` → `bowl`, `depth` → `drunk`, `toDrop` → `angle`, `room` → `thick`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `lib/things.js`, `ship/geo.js`, `game/fauna.js`, `game/drips.js`, `render/shape.js`, `game/insects.js`, `game/crawl.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `drop` (param, line 304)
