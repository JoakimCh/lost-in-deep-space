# game/drips.js

[Source](../../src/game/drips.js) · 138 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 6 | 8 | 8 |

**What it does.** Drops that gather, fall, splash and ring in the water.

**Names.** *(corrected, see below)* `faces` is a flying drop (seven numbers). `inst` gets the drawing kit as `game`. `drip.now` is how long this drop takes.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `faces` → `drop`, `game` → `geo`.

## Facts from the code

- **Used by:** `game/fountain.js`, `game/game.js`, `game/showers.js`, `game/still.js`, `game/stream.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `game/fauna.js`, `render/shape.js`, `game/insects.js`, `game/crawl.js`, `lib/chance.js`, `lib/geometry.js`
