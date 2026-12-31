# ship/joiner.js

[Source](../../src/ship/joiner.js) · 279 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Bookcases with real books, sets, leaning ones and bookends; and pews.
**Names.** *(corrected, see below)* `distance` in `volume` is how deep the book is. `nextFar` is a margin and half a width. `keep` is the gap left for something else. `firstVertex` is the first number of the shelf mark. The dice are called 'joiner bench' and 'joiner saw' for a bookcase and a pew. `thick` is how much wider books are drawn far away.
**Dead or redundant.** `chance(.93) && !put(...)`: one in fourteen volumes of a set is missing, but leaves no gap.
**Good.** Books far away are fewer and wider, and take the same dice.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `distance` → `deep`, `nextFar` → `margin` or `half`, `keep` → `gap`, `firstVertex` → `shelfMark`, `thick` → `wider`.

## Facts from the code

- **Used by:** `ship/furniture.js`, `ship/reading.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
