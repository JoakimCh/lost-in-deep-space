# game/hide.js

[Source](../../src/game/hide.js) · 152 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Hatches, lockers and bunks to hide in.

**Names.** *(corrected, see below)* `eyeSpace` is how far he can turn. The test “is this inside the group” with `a` for a walker is short but clear.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `eyeSpace` → `swing`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/bots.js`, `lib/clock.js`, `lib/numbers.js`
