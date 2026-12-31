# game/warmth.js

[Source](../../src/game/warmth.js) · 78 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 7 | 8 | 9 |

**What it does.** How cold he is, from water, wet clothes, freezers, hot plates, fires and the ship's own heat.
**Names.** *(corrected, see below)* `distance` in `change` is how fast it changes. `count` in `near` is how near a fire is. `near1` means "has been told that the heat hurts".
**Good.** One place for all of it, in ship hours.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `distance` → `rate`, `count` → `nearness`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/plan.js`, `rooms/index.js`
