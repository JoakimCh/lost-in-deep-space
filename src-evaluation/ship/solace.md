# ship/solace.js

[Source](../../src/ship/solace.js) · 517 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** A pedal organ with hymn board, a branch with wishes, and a dressing trolley with bin and eye chart.
**Names.** *(corrected, see below)* `left` is an angle in most places and the left edge of a key in `organ`; `lean` is the right edge there. `keyWide` is the width of a tag in `wishes`. `lay` is how far a stop is pulled out. `holes` are the sizes of the letters.
**Redundant.** `turned` is written again in spares.js and others; an eye chart also exists in shops.js.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `left` → `x0` or `angle`, `lean` → `x1`, `lay` → `pulledOut`, `keyWide` → `tagWide`, `holes` → `sizes`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/shared.js`, `ship/lock.js`, `ship/signs.js`, `lib/numbers.js`
