# ship/lab.js

[Source](../../src/ship/lab.js) · 652 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** Laboratories: ten instruments, drawers, cupboards, the bench in the middle, the bench at the wall, the fume cupboard and the warm cupboard.
**Names.** *(corrected, see below)* `halfLong` is an angle everywhere (13 times). `width` in `labbench` is a side (-1 or 1). `basin` in the fume cupboard is the colour of a tap. `liquid` there is the colour of the cupboard. `[halfWide, halfDeep]` in the sink are two corners. `lay` in the centrifuge is how far the lid is open.
**Shortcomings.** `island` is 125 lines. The table of who stands where on the bench is written out twice (island and bench: bottle, flask or beaker by one throw).
**Good.** Instruments are functions with one form, so any bench can have any of them. Half the vessels are partly filled.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `halfLong` → `angle`, `width` → `x` or `side` or `hereX`, `basin` → `tapColor`, `liquid` → `paint`, `halfWide` → `corner`, `halfDeep` → `nextCorner`, `lay` → `lidOpen`.

## Facts from the code

- **Used by:** `ship/maker.js`, `ship/middle.js`, `ship/reading.js`, `ship/rooms.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `room` (param, line 72), `firstVertex` (const, line 74), `room` (param, line 151), `seat` (param, line 450), `id` (const, line 630)
