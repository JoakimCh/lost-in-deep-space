# game/fishing.js

[Source](../../src/game/fishing.js) · 351 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** The rod, the float and the wait; nibbles, a bite, a carp, and now and then a boot or a bottle with a letter.

**Names.** *(corrected, see below)* `dice` in `update` is the line that is out, not chance; two lines above the same thing is called `on`. `innerBig` is the weight in grams and `big` whether it is a record. `nib` is written and read nowhere.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `dice` → `cast`, `innerBig` → `grams`.
- `nib` is gone.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `ship/geo.js`, `render/shape.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `u` (param, line 142)
