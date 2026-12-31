# ship/starchart.js

[Source](../../src/ship/starchart.js) · 113 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Two charts on the wall of the planetarium: the sky they left, and the way they go.
**Names.** *(corrected, see below)* `bow` and `stern` are the ends of a line, and `bow` an angle further down; `corner` a star.
**Good.** The figures are a small table that anyone can add to.

<!-- first scores 9 9 7 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `bow` → `from` or `angle`, `stern` → `to`, `corner` → `star`.

## Facts from the code

- **Used by:** `ship/dome.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`
