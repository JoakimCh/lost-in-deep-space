# ship/post.js

[Source](../../src/ship/post.js) · 107 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** The station of the pneumatic post: housing, pipes, port, tray, address screen, keys, spare capsules.
**Names.** *(corrected, see below)* `normal` is the number of sides. `addr` is short for address. `capsule` here is a post capsule, in `pods.js` a sleeping one.
**Dead or redundant.** `on = true` and its two choices: it always runs, as the comment says.
**Good.** What the ship made and what people taped to it are told apart in the code too.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `normal` → `segments`, `addr` → `address`.

## Facts from the code

- **Used by:** `game/post.js`, `ship/street.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`
