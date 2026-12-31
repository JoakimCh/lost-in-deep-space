# ship/warden.js

[Source](../../src/ship/warden.js) · 209 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The guard's keys, book and pigeonholes in the brig.
**Names.** *(corrected, see below)* `result, b, out, corner` are the four corners of the desk's side. `fullWidth` is half the width. `wide` is the middle.
**Dead or redundant.** `const vertexCount` before the pages is not used.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `result` → `cornerA`, `b` → `cornerB`, `out` → `cornerC`, `corner` → `cornerD`, `fullWidth` → `halfWidth`, `wide` → `middleX`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/signs.js`, `ship/bedding.js`, `ship/home.js`, `ship/shops.js`
- **Bound but never used:** `vertexCount` (const, line 111)
