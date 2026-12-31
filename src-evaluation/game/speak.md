# game/speak.js

[Source](../../src/game/speak.js) · 98 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The microphone in the control rooms, and the one answer that comes much later.
**Names.** *(corrected, see below)* `index` in `voice` is the delay of the echo and `step` the number of it: the two are the wrong way round. `ECHO.entries()` gives [number, delay].
**Good.** Small and complete.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `index` → `lag`, `step` → `echo`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/clock.js`
