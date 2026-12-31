# ship/closet.js

[Source](../../src/ship/closet.js) · 392 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 7 | 7 |

**What it does.** What is in the small closets: mops, linen, paint, a tent of blankets, a still, paper birds, mushrooms (and those from `cupboard.js`); and two pieces for washrooms, the bath with feet and the three basins.
**Names.** *(corrected, see below)* `angle` is the colour of a bucket and of a tin. `draw` in `secret` is where to look, not a function. `words` in `bird` are the corners of a wing. `green` means that plants grow in the bath.
**Shortcomings.** `ODDS` names the same thing two or three times to make it more likely; the project has `dice.weighted` for that. The vanity gets two uses for the same mirror (`mirror` and `glass`).
**Good.** Each closet is one function that returns what it is called and where to look.

<!-- first scores 8 8 7 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `angle` → `color`, `draw` → `spot`, `words` → `corners`, `green` → `overgrown`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/bedding.js`, `ship/cupboard.js`
- **Bound but never used:** `dice` (const, line 173)
