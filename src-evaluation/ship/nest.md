# ship/nest.js

[Source](../../src/ship/nest.js) · 153 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Cobwebs in upper corners, and nests: shells, eggs, bones, claw marks, by how near the nest is.
**Names.** *(corrected, see below)* `close` (how near) and `brood` (whether something lives here) are good. `often` is a chance. `first`, `amount` are the direction of a corner. `signX` is an angle.
**Good.** `spot` tries twelve times and gives up quietly; nothing is laid in a doorway or a cupboard.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `often` → `chance`, `first` → `dirX`, `amount` → `dirZ`, `signX` → `angle`.

## Facts from the code

- **Used by:** `ship/raise/extras.js`
- **Imports:** `ship/geo.js`, `ship/eggs.js`, `lib/chance.js`
