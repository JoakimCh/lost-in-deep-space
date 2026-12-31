# ship/phone.js

[Source](../../src/ship/phone.js) · 109 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 8 | 9 |

**What it does.** The wall telephone, whole or with the handset hanging from its cord.
**Names.** *(corrected, see below)* `spot` is the colour. `turn` is how far the dial is turned. `a` and `edge` are the two ends of the cord.
**Good.** The cord is a real spring along a curve, cheaper on a phone.

<!-- first scores 9 9 7 8 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `spot` → `color`, `turn` → `dialTurn`, `a` → `from`, `edge` → `to`.

## Facts from the code

- **Used by:** `ship/odd.js`
- **Imports:** `ship/geo.js`, `ship/shops.js`, `lib/chance.js`, `lib/numbers.js`
