# game/post.js

[Source](../../src/game/post.js) · 353 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The pneumatic post: he types the address of a station and sends a slip, and answers come back later.
**Names.** *(corrected, see below)* `bounds` is the station, `fold` is an address, `worldPos` in `show` is a section of the ship. `element(text, className, …)` takes the name of a tag first.
**Shortcomings.** An address is always written with two figures for the deck and two for the section (`address` in `ship/plan.js`); the code that reads typed keys knows that by the bare numbers 4 and 5.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `bounds` → `station`, `fold` → `address` or `fade`, `worldPos` → `section`, `text` → `tag`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/post.js`, `ship/geo.js`, `render/shape.js`, `ship/plan.js`, `game/dev.js`, `lib/chance.js`, `lib/clock.js`
