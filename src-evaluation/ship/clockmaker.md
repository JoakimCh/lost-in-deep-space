# ship/clockmaker.js

[Source](../../src/ship/clockmaker.js) · 187 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The table in the clock room with a clock in pieces, tools, dishes and a lamp.
**Names.** *(corrected, see below)* `words` keeps `geo.solid` and `geo.dice`. `[step, index, width, depth]` are the four sides of an edge. The comment in the header names a "stream 365" of dice; chance goes by name now.
**Shortcomings.** `cog` is one of several toothed wheels in `src/ship`; one shared wheel would do.

<!-- first scores 9 8 6 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `words` → `kept`, `step` → `x0`, `index` → `y0`, `width` → `x1`, `depth` → `y1`.

## Facts from the code

- **Used by:** `ship/odd.js`
- **Imports:** `ship/geo.js`, `ship/household.js`, `ship/turner.js`, `ship/reading.js`, `ship/clocks.js`, `lib/chance.js`, `lib/numbers.js`
