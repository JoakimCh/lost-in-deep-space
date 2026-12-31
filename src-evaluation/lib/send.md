# lib/send.js

[Source](../../src/lib/send.js) · 74 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 6 | 9 | 8 |

**What it does.** Sends the triangles of a big room to the chip in pieces of 384 KB a picture, before the room is seen. `finish` completes it at once when it is needed early, `drop` gives up.

**Possible bugs.** `begin` while a job is still running would leave the old job's buffers undestroyed. The caller must check; nothing here guards it.

**Names** *(corrected, see below)*
- `port` is the size of this portion: **wrong name** (`portion`).
- `go(most)`: bytes at most. Fine, but `most` is then counted down: `room` or `budget`.
- `parts` have a field `a` for the list: `list`.

**Dead or redundant.** `early` counts how often a room was needed before it was ready; nothing reads it.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `port` → `portion`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** nothing
