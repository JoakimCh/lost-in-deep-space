# plan/kiosks.js

[Source](../../src/plan/kiosks.js) · 37 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** How many shops and kiosks a ship has by its number of people, and where in the great halls the kiosks stand. `placesIn` is shared with `src/ship/gallery.js`, so plan and hall agree.

**Bugs.** None found. With more kiosks than trades the list starts over, which is intended.

**Names.** *(corrected, see below)* `placesIn` returns `n` for the count. `cell` is the size of a cell in metres; everywhere else a `cell` is a cell's number.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `cell` → `cellSize`, `n` → `count`.

## Facts from the code

- **Used by:** `plan/placing.js`, `plan/ranks.js`, `ship/gallery.js`
- **Imports:** nothing
