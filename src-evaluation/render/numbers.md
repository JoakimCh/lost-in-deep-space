# render/numbers.js

[Source](../../src/render/numbers.js) · 146 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** Fills the list of numbers that every shader reads, once per picture: camera, flashlight, lamps, rooms beyond the grid, fish tanks, the dome, steam. The table at the top says what stands where.

**Names** *(corrected, see below)*
- `dome.loaded` holds radius, height and time of the dome (slot 124). The four parts were `a b c d`; the last one was taken for "loaded". `game/sky` uses the same name, so it works.
- `tank.color` is the middle of a tank (x and z), not a colour. It was `c`.
- `maxLamps` is the number of lamps, `thick` and `twist` in `view` are the half height and half width of the picture.

**Good.** The one place where the layout of the list is written down.

**Bugs.** None found.

<!-- first scores 9 8 7 9 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `thick` → `halfHigh`, `twist` → `halfWide`, `maxLamps` → `lampCount`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `lib/maths.js`, `ship/core.js`, `render/lib.js`, `render/shade.js`
