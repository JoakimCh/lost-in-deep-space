# ship/box.js

[Source](../../src/ship/box.js) · 170 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Freight containers: a wall pressed in folds, the corners a crane takes hold of, doors with bars, codes on the sides.
**Names.** *(corrected, see below)* `folds` works from one outer point to the other, as the comment says. `signX`, `signZ`, `innerDeep` in `face` are really from, to, and how deep at the start. `wide`, `deep`, `tall` in `castings` are directions (plus or minus one). `i` in the swung part is a colour. `DEEP` means the depth of a fold at the top of the file and the depth of the container inside `container_`.
**Good.** Shared by the cargo bay and the crane, so a lifted box is the same box.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `signX` → `from`, `signZ` → `to`, `innerDeep` → `startDeep`, `wide` → `dirX`, `deep` → `dirZ`, `tall` → `dirY`, `i` → `darker`.

## Facts from the code

- **Used by:** `game/crane.js`, `ship/giant.js`, `ship/household.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
