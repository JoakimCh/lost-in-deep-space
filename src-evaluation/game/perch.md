# game/perch.js

[Source](../../src/game/perch.js) · 244 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 7 | 7 | 7 |

**What it does.** Rats that sit high up on ledges and beams, look down, and jump off when he comes too near.
**Bugs, caused by the renaming.** *(corrected, see below)* Line 27 reads `loaded.room.lasts`; the thickness of a room's wall is `room.thick` (`fauna.js:233`). The fallback of .2 always wins, so in rooms with thicker walls a ledge is looked for inside the wall. The old name was `T`, which elsewhere was how long something lasts.
**Names.** *(corrected, see below)* `depth, width` are the direction of the ledge, `innerCost` is where it lands, `normal` is how many steps each way.
**Shortcomings.** Rooms are listed by name in `spawn`; that belongs in `src/rooms/`. The comment "of them up there at a time" stands above `STEP`, but is about `MOST`.

<!-- first scores 7 6 5 7 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `innerCost` → `landing`, `depth` → `dirX`, `width` → `dirZ`, `normal` → `steps`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `game/crawl.js`, `ship/geo.js`, `lib/chance.js`, `lib/vectors.js`, `lib/numbers.js`, `rooms/index.js`
