# ship/kiosk.js

[Source](../../src/ship/kiosk.js) · 382 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** A kiosk out of an old container: shell, roof, counter, goods, sign, bulbs, stools. What it sells comes from the planner.
**Names.** *(corrected, see below)* Mostly good. `pale` is the colour of the letters. `'small repairs'(geo, room, ...)`: the second is the dice.
**Shortcomings.** The table of goods is a clear pattern (`count`, `big`, `shelf`) that `props.js` and others could copy.
**Good.** One of the best laid out files here: every step has its comment, the number of folds may differ on a phone without moving the other dice.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `pale` → `letterColor`, `room` → `dice`.

## Facts from the code

- **Used by:** `ship/gallery.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `dice` (param, line 46), `site` (param, line 60), `site` (param, line 80), `site` (param, line 99), `site` (param, line 126), `room` (param, line 155), `site` (param, line 155), `site` (param, line 178), `site` (param, line 201)
