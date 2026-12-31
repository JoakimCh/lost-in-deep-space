# game/gore.js

[Source](../../src/game/gore.js) · 159 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 8 | 7 |

**What it does.** What is left of a rat or a spider that was hit, and the splashes round it.

**Bugs, caused by the renaming** *(corrected, see below)*
- Line 142: `fall.jump.distance / fall.jump.lasts`. A jump (see `game/perch`) has `time`, not `distance`. The result is not a number: a rat shot off a shelf does not fall, it lies on the floor at once.
- Lines 103 and 119: `at: game.distance`. The game has no `distance`; it must be `elapsed`, the time at which the rat died.

**Names.** *(corrected, see below)* `blot` is a number in `alongRay` and `unit`, a rat in `hit` and a place in the branch for shelves. `width` is an angle.

**Shortcomings.** The comment on `BURST` stands above `RED`.

<!-- first scores 5 8 6 8 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `blot` → `landing` or `x` or `rat`, `width` → `bearing`, `v2` → `x`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/guns.js`, `lib/chance.js`, `lib/vectors.js`
