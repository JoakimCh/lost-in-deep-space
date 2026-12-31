# game/reload.js

[Source](../../src/game/reload.js) · 152 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 8 |

**What it does.** Loading and cocking a gun as a list of moments: where the gun, the hand, the magazine and the slide are, and what is heard. Things can go wrong in several ways.
**Shortcomings.** The formatter broke the chains of `.at(…)` in odd places, so the moments no longer stand one under the other. One statement for each moment would keep them apart.
**Good.** The best kind of data: a small script language, explained at the top.

## Facts from the code

- **Used by:** `game/arms.js`
- **Imports:** `ship/guns.js`
