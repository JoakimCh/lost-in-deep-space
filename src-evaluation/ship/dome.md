# ship/dome.js

[Source](../../src/ship/dome.js) · 168 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 7 | 8 |

**What it does.** The planetarium: the dome, the rings of seats, the star machine and its desk, and the charts on the wall.
**Names.** *(corrected, see below)* `radius` is the dome's in the function and a tube's inside `ring`, whose own radius is `rad`. `turn` in `at` is how far outside the dome. `V` is how high the dome is, a letter handed on to `game/sky.js`.
**Shortcomings.** The place of the dome is handed over twice, once in the use and once in `site.dome`.

<!-- first scores 8 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `radius` → `thick`, `rad` → `radius`, `turn` → `off`, `V` → `height`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/seats.js`, `ship/starchart.js`, `lib/chance.js`
- **Bound but never used:** `angle` (const, line 50), `v` (param, line 145)
