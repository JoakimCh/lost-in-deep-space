# ship/bobble.js

[Source](../../src/ship/bobble.js) · 349 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** A hundred nodding figures from twenty trades and five moods, in three dimensions and as small drawings for the record page.
**Names.** *(corrected, see below)* Mouth and eyebrows were mixed up by the renaming: `browRight` in `bobbleHead` is how the **mouth** bends, `browLeft` in the mop is an angle. `otherCells` and `cells` in `portrait` are the colours of the clothes and the hat. `coat` in every hat is the colour of the hat. `pose` is the mood.
**Shortcomings.** The moods are numbers from 0 to 4 in a dozen places; names beside the numbers would help.
**Good.** Trades are a table, and hats and things to hold are small functions with the same name as in the table.

<!-- first scores 9 9 7 8 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `browRight` → `mouth`, `browLeft` → `angle`, `otherCells` → `clothes`, `cells` → `hatColor`, `pose` → `mood`.

## Facts from the code

- **Used by:** `game/record.js`
- **Imports:** `ship/geo.js`
- **Bound but never used:** `coat` (param, line 160), `i` (param, line 331)
