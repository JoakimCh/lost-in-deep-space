# game/tapes.js

[Source](../../src/game/tapes.js) · 256 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Composes and plays the tapes: a few numbers and a seed make a piece of three or four minutes, always the same.
**Names.** *(corrected, see below)* `voice` in `run` is the note and `v` is the voice. `loudness` and `vibrato` in `osc` are how many times the pitch, and how loud. `innerFilter` is the low-pass filter.
**Good.** The tape's own wow and flutter are done with two slow oscillators, as in the real thing.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `innerFilter` → `lowpass`, `loudness` → `ratio`, `vibrato` → `loudness`, `voice` → `note`, `v` → `voice`.

## Facts from the code

- **Used by:** `game/taking.js`, `game/ui.js`
- **Imports:** `lib/chance.js`, `lib/clock.js`
