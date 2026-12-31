# ship/cupboard.js

[Source](../../src/ship/cupboard.js) · 470 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 6 | 7 |

**What it does.** Three more closets: a darkroom, the lost property, and the boxes for the day they arrive with a banner painted by hand.
**Names.** *(corrected, see below)* `lean` is an angle in most places and an edge in `soft`, `oval` and `mix`. `girth` is a distance along the picture. `dev` is how far a photograph has developed. `place` in `arrival` is a list of colours. `channel` is a letter, `lines` a stroke. `[x, wide, index, shade]` are place, width, height and the word on the box.
**Shortcomings.** `for (const y of [1.68])` is a loop over one thing. The banner writes its own brush letters, for five letters only; that is on purpose, as it should look painted.
**Good.** The photographs are small functions of brightness; the picture still in the tray is half developed.

<!-- first scores 8 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `lean` → `from`, `thick` → `to`, `girth` → `rings` or `along` or `share`, `dev` → `developed`, `place` → `colors`, `channel` → `letter`, `lines` → `stroke`, `index` → `high`, `shade` → `word`.

## Facts from the code

- **Used by:** `ship/closet.js`
- **Imports:** `ship/geo.js`, `ship/home.js`, `ship/seats.js`, `ship/playroom.js`, `ship/carton.js`, `ship/shared.js`, `ship/signs.js`, `lib/numbers.js`
