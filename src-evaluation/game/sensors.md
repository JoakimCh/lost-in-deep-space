# game/sensors.js

[Source](../../src/game/sensors.js) · 141 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** Ceiling lamps that come on where somebody moves, in halls with many lamps. One is always on; the one that has seen nobody longest goes out first, so that never more are lit than the device can light with.
**Names.** *(corrected, see below)* `x` is the fitting in every lamp record. `walker` is a lamp in the sorting. `thisLamps` are the fittings.
**Shortcomings.** `NOT` lists rooms by name here; it belongs in `src/rooms/`. `room.giant` is asked and nothing seems to set it any more.
**Good.** The rule why lamps never take turns putting each other out stands right beside the line that does it.

<!-- first scores 9 8 6 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `x` → `fitting` or `lamp`, `thisLamps` → `fittings`, `walker` → `a`.

## Facts from the code

- **Used by:** `game/dev.js`, `game/game.js`
- **Imports:** `ship/core.js`, `ship/layout.js`, `lib/chance.js`, `rooms/index.js`
