# game/rain.js

[Source](../../src/game/rain.js) · 73 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 9 | 8 |

**What it does.** Rain under the roof of the great garden: 170 seconds dry, 75 wet. A few hundred drops in a box around him that are used again when they land.
**Names.** *(corrected, see below)* `game` in the constructor is a geometry. `nearRoom` is the loaded room, `room` is the plain one.
**Good.** Cheap, and it follows him, so a small number of drops looks like a whole garden of rain.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `game` → `geo`, `nearRoom` → `loaded`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `game/fauna.js`, `game/insects.js`, `lib/chance.js`
