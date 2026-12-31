# ship/home.js

[Source](../../src/ship/home.js) · 224 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Clothes on hangers, shoes, wash basins, the desk chair whose top turns, school chairs, a globe.
**Names.** *(corrected, see below)* `diceFor('coat stand')` is for the school chair. `high => .046 - high * .014` is how far along. `list` is a length. `[key, measure, entry]` in the basin: whether it is the square part, how wide, how high. `high` in the globe is how far from land.
**Good.** The continents are twenty-odd ovals with a wobble, and quite enough.

<!-- first scores 9 8 6 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `list` → `long`, `high` → `share` or `toLand`, `key` → `square`, `measure` → `wide`, `entry` → `y`.

## Facts from the code

- **Used by:** `ship/bathroom.js`, `ship/berth.js`, `ship/cabin.js`, `ship/corner.js`, `ship/cupboard.js`, `ship/furniture.js`, `ship/lock.js`, `ship/lockers.js`, `ship/middle.js`, `ship/shower.js`, `ship/street.js`, `ship/warden.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/cushion.js`, `ship/seats.js`, `ship/shops.js`, `lib/chance.js`, `lib/numbers.js`
