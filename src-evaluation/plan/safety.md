# plan/safety.js

[Source](../../src/plan/safety.js) · 72 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 7 | 8 | 8 |

**What it does.** Hangs extinguishers and hoses on corridor walls so that none is farther than 5 and 10 cells away, beginning beside rooms that burn easily.

**Bugs.** None found.

**Names** *(corrected, see below)*
- `const count = get(...)` is a **room number**, twice compared with `rooms[count]`.
- `const b = at(...)` is a cell. `plan` is the next round of the search and hides the usual meaning of `plan`: `nextQueue`.
- `shut(x, z, deck, index)` is true where there is a **door**. `doorAt` would be the honest name.
- `.map(point => point[0])`: a pair of spot and order.

**Shortcomings.** `NEXT` is defined here, and again in `sketch`, `streets`, `trails` and `crawl`.

<!-- first scores 9 7 5 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `shut` → `doorAt`, `count` → `roomId`, `b` → `cell`, `plan` → `nextQueue`, `point` → `entry`.

## Facts from the code

- **Used by:** `plan/planner.js`
- **Imports:** `plan/aboard.js`
