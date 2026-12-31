# game/acoustics.js

[Source](../../src/game/acoustics.js) · 100 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 8 | 8 |

**What it does.** Works out how a room sounds. One ray per picture goes from his head into the room; what the rays hit decides how long the echo lives. It also says what is under his foot, and how dull a sound from another room is.

**Names** *(corrected, see below)*
- `RAYS`: `found` is the radius of a ring on the sphere and `absorbed` an angle. Elsewhere in the file `found` is a room and `absorbed` really is what is swallowed.
- `this.rooms` counts rays that hit something. It should be `hits`.
- `eat`, `EATS`, `life` are short and good.

**Shortcomings.** `cut` searches all loaded rooms by hand; `world.roomAtPos` does nearly the same.

**Bugs.** None found.

<!-- first scores 9 7 5 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `found` → `ringRadius`, `absorbed` → `angle`, `this.rooms` → `this.hits`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `game/crawl.js`, `rooms/index.js`
