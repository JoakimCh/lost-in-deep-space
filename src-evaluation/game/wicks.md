# game/wicks.js

[Source](../../src/game/wicks.js) · 135 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The stand of candles in the chapel: he lights one at a time, they burn for some hours, bullets and blasts put them out.
**Names.** *(corrected, see below)* The save has a field `lit4`: it is how many he has ever lit. `points` in `snuff` is one place. `table` is the stand.
**Good.** The hint about the candle that somebody else lit is said once per stand and never explained.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `points` → `at`, `table` → `stand`, `lit4` → `lit`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `render/shape.js`, `lib/chance.js`
- **Bound but never used:** `luck` (const, line 8)
