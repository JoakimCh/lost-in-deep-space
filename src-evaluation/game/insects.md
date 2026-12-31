# game/insects.js

[Source](../../src/game/insects.js) · 430 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 8 | 8 |

**What it does.** Moths, butterflies, beetles, cockroaches, spiders, fireflies and crickets.

**Names.** *(corrected, see below)* `normal` on a moth, butterfly, firefly or hanging spider is just a number that makes it differ from the others; on the crawling ones it is the direction away from the wall. One word for two things, on the same kind of record. `bug` in `spider` is an angle. `game` in `winged` is the drawing kit. `amount` in `aim` is a radius.

**Shortcomings.** Rooms are listed by name in `spawn` (kitchens attract cockroaches). That belongs in `src/rooms/`.

**Bugs.** None found.

<!-- first scores 9 7 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `bug` → `angle`, `game` → `geo`, `amount` → `radius`.

## Facts from the code

- **Used by:** `game/air.js`, `game/balls.js`, `game/birds.js`, `game/body.js`, `game/brass.js`, `game/cats.js`, `game/death.js`, `game/doorlights.js`, `game/drips.js`, `game/game.js`, `game/laundry.js`, `game/outside.js`, `game/parts.js`, `game/rain.js` and 9 more
- **Imports:** `render/poses.js`, `ship/geo.js`, `render/shape.js`, `game/fauna.js`, `game/crawl.js`, `lib/chance.js`, `lib/numbers.js`, `rooms/index.js`
