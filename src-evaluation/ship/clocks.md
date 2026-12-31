# ship/clocks.js

[Source](../../src/ship/clocks.js) · 312 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** Eleven kinds of wall clock, a wall full of them that never overlap, and a standing clock.
**Names.** *(corrected, see below)* `side` in `dial` is "every fifth stroke", and in `wallOf` a clock that hangs already. `center` in `bezel` is how many pieces its ring has. `amount` is how long a hand or a chain is.
**Dead or redundant.** `- 1.571 + 1.571` and `Math.PI - -a` in the cuckoo clock cancel out.
**Good.** `CLOCKS` is a table with size, chance and drawing. Adding one means adding one entry.

<!-- first scores 9 9 7 8 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `side` → `fifth` or `hung`, `center` → `pieces`, `amount` → `long`.

## Facts from the code

- **Used by:** `ship/clockmaker.js`, `ship/ingle.js`, `ship/odd.js`, `ship/stop.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `center` (const, line 58)
