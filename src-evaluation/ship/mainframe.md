# ship/mainframe.js

[Source](../../src/ship/mainframe.js) · 270 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** The fronts of the cabinets in the data halls: registers with bits, disc drives, plug-in cards, and reels of tape that can turn.
**Names.** *(corrected, see below)* `plate(..., share, lay)`: `share` is the colour. `dot(..., edgeX)`: which lamp state, if fixed. `state` in `front_` is only one more number for the dice, in `ring` an angle. `tau` in `reels` is where a reel starts (and `TAU` stands beside it). `from`, `tau` in `ring`: first and last angle. `height` counts lamps in `cards` while `height` one line up is the top of the card.
**Dead or redundant.** `dice.weighted ? ... : registers`: a dice always has `weighted`.
**Good.** The tape runs a believable way: reel, column, head, column, reel. The front takes any frame, so data halls and tape cabinets share it.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `share` → `tint`, `edgeX` → `fixed`, `state` → `number` or `angle`, `tau` → `start` or `to`, `height` → `index`.

## Facts from the code

- **Used by:** `ship/industry.js`, `ship/odd.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/signs.js`, `lib/chance.js`
- **Bound but never used:** `site` (param, line 29), `site` (param, line 74), `u` (param, line 96), `site` (param, line 110), `body` (param, line 167)
