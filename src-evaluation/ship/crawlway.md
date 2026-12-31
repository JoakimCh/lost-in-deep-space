# ship/crawlway.js

[Source](../../src/ship/crawlway.js) · 175 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** The robots' passage inside one wall of the main corridors: which wall, whether it goes on, where the hatches are, and how it looks inside.
**Names.** *(corrected, see below)* The comment speaks of `IN` and `HIGH`; the first is now `INWARD`. `door` and `back` in `doors.forEach` are a list of places and whether it is the back wall. `hand` is a side as a number. `rows` is how many lamps.
**Shortcomings.** A side is a number here (`hand ^ 1` is the opposite one) and a word elsewhere (`x0`); the table `SIDE` turns one into the other.
**Good.** The header is a good explanation of a difficult thing.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `door` → `places`, `back` → `isBack`, `rows` → `lamps`.

## Facts from the code

- **Used by:** `ship/later.js`, `ship/raise/furnish.js`, `ship/raise/openings.js`, `ship/raise/shell.js`, `ship/raise/walls.js`
- **Imports:** `ship/geo.js`, `ship/core.js`, `ship/sections.js`, `ship/layout.js`, `ship/bots.js`, `lib/chance.js`
