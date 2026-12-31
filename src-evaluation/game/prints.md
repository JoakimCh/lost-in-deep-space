# game/prints.js

[Source](../../src/game/prints.js) · 189 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 5 | 8 | 7 |

**What it does.** Wet footprints: his own after water, and now and then a trail of somebody else's in a corridor.
**Names.** *(corrected, see below)* The first argument of the constructor, and the field, is called `worldPos` but is the **world**. `object` is how far along the trail it has come.
**Good.** The trail ends without a reason, as it should.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `worldPos` → `world`, `object` → `along`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `ship/layout.js`, `render/shape.js`, `lib/chance.js`
