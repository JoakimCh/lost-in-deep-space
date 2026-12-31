# game/sheets.js

[Source](../../src/game/sheets.js) · 55 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 9 | 8 |

**What it does.** Hangs the posters that are real pictures: asks a worker for each one when its room loads, and frees it when the room goes.
**Names.** *(corrected, see below)* `part` is the print, `normals` its place in the room (a matrix of twelve numbers).
**Good.** Checks that the room is still the same one when the picture comes back.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `part` → `print`, `normals` → `matrix`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `render/shape.js`, `ship/geo.js`
- **Bound but never used:** `Geo` (import, line 5), `MATERIAL` (import, line 5)
