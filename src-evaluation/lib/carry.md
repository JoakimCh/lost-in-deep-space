# lib/carry.js

[Source](../../src/lib/carry.js) · 75 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 9 | 8 |

**What it does.** Replaces the queue's `writeBuffer` and `writeTexture` with versions that send anything of 16 KB or more through a buffer that is mapped when created, because the plain calls stall an old tablet. Falls back to the plain way when there is no room.

**Bugs.** None found. The row padding (256 bytes), offsets and typed-array units are handled correctly.

**Names** *(corrected, see below)*
- `entry => entry.copyBufferToBuffer(...)` in `writeBuffer`: it is the command encoder. The same argument is called `commandEncoder` in `send`.
- `count` in `writeTexture` is the number of layers, `src` the bytes per source row, `step` the padded bytes per row: `layers`, `sourceRow`, `paddedRow` would say so.
- `innerBytes` is the source as bytes, beside `bytes`, which is a number.
- `me.n` counts sends and was left as one letter.

**Dead or redundant.** `me.n` and `me.bytes` are counted but nothing in `src/` or `tools/` reads them. Fine as figures for the console, but say so.

**Shortcomings.** It patches the browser's own queue object. That is hidden from every caller, so the file's top comment is the only place where somebody finds out.

<!-- first scores 9 8 6 9 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `count` → `layers`, `src` → `sourceRow`, `step` → `paddedRow`, `innerBytes` → `sourceBytes`, `entry` → `encoder`, `me.n` → `me.sends`.

## Facts from the code

- **Used by:** `render/renderer.js`
- **Imports:** `lib/gpu.js`
