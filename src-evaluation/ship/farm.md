# ship/farm.js

[Source](../../src/ship/farm.js) · 271 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 7 | 8 | 8 |

**What it does.** The older three ways to grow: drums that turn, beans on wires, lettuce in pipes. Also what has sown itself and can be picked.
**Names.** *(corrected, see below)* `radius => .009 * (1.3 - radius)`: this is how far along the stem, not a radius. `normal` in `seeded` is a number for the chance. `turn` is where the drum starts.
**Dead or redundant.** `MATERIAL.WATER ?? CERAMIC`: say which it is. `rows` is the same function as in `crops.js`.
**Shortcomings.** The header speaks of `B`, which is now `halfDeep`.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `normal` → `number`, `turn` → `from`.

## Facts from the code

- **Used by:** `ship/middle.js`
- **Imports:** `ship/geo.js`, `lib/chance.js`
