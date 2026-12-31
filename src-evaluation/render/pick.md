# render/pick.js

[Source](../../src/render/pick.js) · 98 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Finds out once per device whether 16-bit or 32-bit numbers draw faster, by drawing the same view both ways while a menu is open, and remembers the answer.

**Names.** *(corrected, see below)* `origin` holds the times of the other shader, `times` those of the one in use, and `this.A` keeps `times`. `half` is first "is it the turn of the other one" and further down the result. `x` and `y` are two times.

**Good.** Careful measuring: turns alternate, needs 7 of 8 rounds, and can be broken off and go on later.

**Bugs.** None found.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `half` → `othersTurn`, `origin` → `otherTimes`, `x` → `first`, `y` → `second`.

## Facts from the code

- **Used by:** `main.js`, `render/renderer.js`
- **Imports:** nothing
