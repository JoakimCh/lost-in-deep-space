# ship/moss.js

[Source](../../src/ship/moss.js) · 115 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** One map of how damp and green it is anywhere in a room, and one for rust.
**Names.** *(corrected, see below)* `rockChance` and the seed name 'moss rocks' have nothing to do with rocks. `scale` in `kindOf` is a throw of the dice. `home` is any row. `smooth(from, bare, distance)`: from, to and value. `count` is the unevenness. `KINDS` and `kindOf` need no export.
**Good.** The idea carries the whole look of the game: everything asks the same map, so floor, wall and frame agree. The comments say what the owner decided and why.

<!-- first scores 9 9 7 8 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `rockChance` → `chance`, `scale` → `roll`, `home` → `row`, `bare` → `to`, `distance` → `value`, `count` → `uneven`.
- `KINDS` is gone; a comment says what the numbers mean.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/core.js`, `lib/chance.js`, `rooms/index.js`
- **Exported, imported by nobody:** `KINDS` (NOWHERE), `kindOf` (local 1)
- **Bound but never used:** `x` (param, line 62), `x` (param, line 64), `x` (param, line 65), `y` (param, line 70), `roomWidth` (param, line 100), `roomDepth` (param, line 100)
