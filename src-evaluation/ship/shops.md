# ship/shops.js

[Source](../../src/ship/shops.js) · 1009 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** Fifteen kinds of shop window for the arcade, plus the pressure suit and helmet, and `body`, a shape of cloth made from rows of measurements.
**Names.** *(corrected, see below)* `radius0` is an angle in eight places and a radius in two; `time` is a colour in `bottle`, `spec` and the barber's pole; in `body`, `lean` is half the depth and `at` a function with a parameter `at`. In `suit`: `pleat(radius0, lean, kind, name)` is from, to, depth and count; the fingers' `radius0`, `name`, `wrist` are root, middle and tip. `u` is a colour in `jar`.
**Dead or redundant.** A loop over one row (`[[1.035, .176, .134]]`); `.4 * .8`; `ring` is written again in several files.
**Shortcomings.** 1000 lines and two subjects: shop windows and pressure suits. Suits and `body` are used by other files and would be better in a file of their own.
**Good.** One builder to a trade, found by name: a new shop is one entry.

<!-- first scores 9 7 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `radius0` → `angle` or `root` or `from`, `name` → `knuckle` or `count`, `wrist` → `tip`, `lean` → `to` or `halfDeep`, `kind` → `deep`, `time` → `color`, `u` → `color`.

## Facts from the code

- **Used by:** `ship/berth.js`, `ship/home.js`, `ship/left.js`, `ship/lock.js`, `ship/man.js`, `ship/phone.js`, `ship/props.js`, `ship/town.js`, `ship/variants.js`, `ship/walker.js`, `ship/warden.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`
- **Bound but never used:** `site` (param, line 96), `site` (param, line 154), `site` (param, line 187), `on` (const, line 252), `site` (param, line 289), `site` (param, line 392), `site` (param, line 425), `site` (param, line 497), `site` (param, line 554), `site` (param, line 643), `site` (param, line 681), `site` (param, line 721), `site` (param, line 828)
