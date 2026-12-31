# ship/pictures.js

[Source](../../src/ship/pictures.js) · 30 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Fetches a poster, once, and hands it over worn. The last five are remembered.
**Names.** *(corrected, see below)* `const geo = await fetch(url)`: that is the answer of the server, not a drawing kit (the renamer took every `g`). `had` is the store of what was fetched.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `had` → `fetched`, `geo` → `answer`.

## Facts from the code

- **Used by:** `game/world.js`, `ship/worker.js`
- **Imports:** `ship/sheets.js`
