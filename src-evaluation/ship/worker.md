# ship/worker.js

[Source](../../src/ship/worker.js) · 46 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The worker's end: gets the ship first, then builds rooms, doors and posters as they are asked for.
**Names.** *(corrected, see below)* `lay` is the finished sheet.
**Shortcomings.** The kind of message is guessed from which field it has. A field `kind` would make the protocol readable; it stands nowhere written down. This file has no comment at its top.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `lay` → `sheet`.

## Facts from the code

- **Used by:** started by the page
- **Imports:** `ship/core.js`, `ship/rooms.js`, `ship/layout.js`, `ship/doors.js`, `ship/sections.js`, `ship/pictures.js`, `ship/geo.js`
