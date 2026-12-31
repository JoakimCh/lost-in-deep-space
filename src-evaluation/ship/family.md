# ship/family.js

[Source](../../src/ship/family.js) · 310 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The middle of a family's cabin: table with a jigsaw, a den of two chairs and a blanket, washing on a line, or a wooden train.
**Names.** *(corrected, see below)* `train(thick, dice)`: `thick` is the kit. `reach` is an angle in the train and in the loose pieces, a place in `pointAt`. `roll` is a half width, a colour and a chance. `normal` is the block underneath. `parts` is the colour of the wood.
**Shortcomings.** `washing` is the third way in the game to hang cloth on a line (see `craft.js` and `middle.js`).
**Good.** The jigsaw is a picture asked piece by piece, and the seven missing pieces lie about the table and are the right ones.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `thick` → `kit`, `reach` → `angle`, `roll` → `half` or `color`, `normal` → `under`, `parts` → `wood`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/middle.js`, `ship/props.js`, `ship/household.js`, `ship/playroom.js`, `ship/turner.js`, `ship/cushion.js`, `lib/chance.js`
- **Bound but never used:** `at` (const, line 288)
