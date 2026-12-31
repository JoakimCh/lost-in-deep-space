# plan/streets.js

[Source](../../src/plan/streets.js) · 121 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** Cuts the corridors into stretches and gives each the look of the rooms along it, and tells every room what lies next door when it is of another kind (`besides`).

**Bugs.** None found.

**Names** *(corrected, see below)*
- `const near = homes ? rank / homes : 2` is the average comfort of the cabins, not a distance.
- `weigh(list, weight)`: `weight` is a throw from 0 to 1. It does the work of `Dice.weighted`, but with a plain function for dice.
- `groupOf(nearRoom)`: see the planner.

**Shortcomings.** `SUITS` and `ZONE` are again small lists of rooms by name.

<!-- first scores 9 8 6 9 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `room` → `kind` or `other`, `nearRoom` → `room`, `weight` → `roll`, `near` → `comfort`.

## Facts from the code

- **Used by:** `plan/planner.js`, `ship/raise/furnish.js`
- **Imports:** `plan/aboard.js`
