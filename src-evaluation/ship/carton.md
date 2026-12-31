# ship/carton.js

[Source](../../src/ship/carton.js) · 120 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** A cardboard box, taped shut or open with something left inside, with a label and a word written on it.
**Names.** *(corrected, see below)* `flap` is half the width of the tape, a function, and that function's second argument, all in 40 lines. `in_` is the colour inside. `innerSay` is what is written.
**Dead or redundant.** `geo.push().move(0, 0, 0)` moves nothing.
**Good.** The text always fits: its height follows the width of the box and the number of letters.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `flap` → `halfTape`, `in_` → `inside`, `innerSay` → `words`, `flap (parameter)` → `otherEnd`.

## Facts from the code

- **Used by:** `ship/corner.js`, `ship/cupboard.js`, `ship/household.js`, `ship/office.js`, `ship/props.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`
