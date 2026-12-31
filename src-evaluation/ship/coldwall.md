# ship/coldwall.js

[Source](../../src/ship/coldwall.js) · 209 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The cold wall of the morgue: twelve doors with latch and card, dark chambers, trays, sometimes somebody under a sheet.
**Names.** *(corrected, see below)* `measure` in `bell` is its middle. `from` in `drawers` is how far a door stands open and, in the chamber, both the first vertex and a corner. `height` in the breathing slots and `width` in the folded sheets are counters.
**Good.** The body under the sheet is one soft surface from a few bell curves: legs, feet, hips. Quiet and respectful.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `measure` → `center`, `from` → `opened` or `corner`, `height` → `slot`, `width` → `sheet`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `u` (param, line 48), `u` (param, line 127)
