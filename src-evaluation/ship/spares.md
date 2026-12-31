# ship/spares.js

[Source](../../src/ship/spares.js) · 285 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Things in store: drums, window panes, light tubes, ropes and blocks.
**Names.** *(corrected, see below)* `length` is a shade of colour in `drum`, `left` how many tubes lie in a hole.
**Redundant.** `turned` is a copy of the one in solace.js.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `length` → `shade`, `left` → `tubes`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/shared.js`, `ship/signs.js`
- **Bound but never used:** `x` (const, line 261)
