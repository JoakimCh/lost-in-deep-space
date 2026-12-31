# ship/sickroom.js

[Source](../../src/ship/sickroom.js) · 278 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The ward in the middle of a sickbay: beds, cabinets with a drawer and door that open, curtains, lamps, a drip, charts.
**Names.** *(corrected, see below)* `near` means next to the closed bed. In the cabinet, `x` is an angle for the flowers and a point for the card. `kind` 0 to 3 is what stands on top.
**Shortcomings.** The formatter put comments like "flowers, long dry" before an `else`, where they are hard to follow.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `x` → `angle` or `point`, `kind` → `onTop`, `near` → `besideShut`.

## Facts from the code

- **Used by:** `ship/middle.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/bedding.js`, `ship/cloth.js`, `ship/ward.js`, `ship/reading.js`, `ship/signs.js`, `lib/chance.js`
