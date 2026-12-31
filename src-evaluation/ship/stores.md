# ship/stores.js

[Source](../../src/ship/stores.js) · 464 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** What fills the big store rooms, one kind to a room: boats, skis, a playground, bicycles, kites, barrows, sheeted things, plain rows. A board says what it is.
**Names.** *(corrected, see below)* `rise` is the kit in `boat` and `storage`; `midway, half` in `kites` are half the width and depth, `width` in `bikes` too; `site` is a colour in a loop of `boat`; `thisCorner` an angle; `first` is a flag and, inside `bikes`, a point of the frame.
**Dead or redundant.** The exports `skin` and `STORE` are not used elsewhere. In `boat`, one die is thrown for nothing.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `rise` → `kit`, `site` → `color`, `thisCorner` → `angle`, `midway` → `halfWide`, `half` → `halfDeep`, `first` → `joint`.
- `STORE` is gone.

## Facts from the code

- **Used by:** `ship/middle.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `ship/props.js`, `ship/covered.js`
- **Exported, imported by nobody:** `skin` (local 4), `STORE` (NOWHERE)
