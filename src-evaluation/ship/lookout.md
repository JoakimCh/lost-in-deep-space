# ship/lookout.js

[Source](../../src/ship/lookout.js) · 208 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 7 | 8 | 8 |

**What it does.** What stands at the lookouts: coin viewer, bench, planter, the board of the sky, a street lamp.
**Names.** *(corrected, see below)* `away` in `line` is the next x. `halfWide` in `blend` is a table. `squarer` is good. The dice are called 'telescope bench', 'telescope cup', 'telescope turn': by habit, not by thing.
**Dead or redundant.** In `viewer` the dice handed in (`room`) are not used.
**Good.** The stars on the board are joined up as people do.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `away` → `nextX`, `halfWide` → `table`.

## Facts from the code

- **Used by:** `ship/middle.js`, `ship/town.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `room` (param, line 16), `room` (param, line 111)
