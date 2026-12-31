# ship/street.js

[Source](../../src/ship/street.js) · 564 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 8 | 8 |

**What it does.** What people left along the corridors, twenty sorts, and which sort belongs to which part of the ship.
**Bugs, caused by the renaming.** *(corrected, see below)* `bottles`: `site.hold` gets `{ r: [...] }`, but game/react.js reads `ranges`. A gas bottle that bursts does not disappear.
**Names.** *(corrected, see below)* `bust(site, geo, room)`: the third is the dice, unused. `radius0` a radius. `parts` a colour in `coats`; `wheel(..., normal)`: sides; `normal` sides in `rods`; `height` a layer number in two loops.

<!-- first scores 7 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `parts` → `color`, `normal` → `segments`, `height` → `layer`, `room` → `dice`.

## Facts from the code

- **Used by:** `ship/giant.js`, `ship/household.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/post.js`, `ship/home.js`, `ship/left.js`, `ship/bedding.js`, `lib/chance.js`
- **Exported, imported by nobody:** `coat` (local 2)
- **Bound but never used:** `site` (param, line 196), `height` (const, line 278), `site` (param, line 429), `site` (param, line 452), `site` (param, line 485), `room` (param, line 500), `site` (param, line 511)
