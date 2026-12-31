# ship/mosaic.js

[Source](../../src/ship/mosaic.js) · 136 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** A whale and her calf in tiles on the wall of the baths, with some fallen off.
**Names.** *(corrected, see below)* `soft(away, shade, x)` is from, to and value. `count` in the loop is how loose a tile sits. `site` is a colour. `share` and `along` are good.
**Good.** The picture is one function from a place to a colour. That makes it easy to change, and the size of a tile can differ on a phone.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `away` → `from`, `shade` → `to`, `count` → `loose`, `site` → `color`.

## Facts from the code

- **Used by:** `ship/bath.js`
- **Imports:** `ship/geo.js`, `lib/chance.js`, `lib/numbers.js`
