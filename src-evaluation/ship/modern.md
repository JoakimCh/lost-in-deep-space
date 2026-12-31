# ship/modern.js

[Source](../../src/ship/modern.js) · 404 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** What the ship came with: the bed in the wall, egg-shaped seats, the food printer, the scanner, models made of light, and the lines of light along the floor of corridors.
**Names.** *(corrected, see below)* `alone(levels)`: the argument is a set of functions; `own(roll)` takes a function; `for (const tint of ['lounge', 'lab'])` runs over kinds of room, and `shade` is the kit. `stones` are stars. `corner` is an angle. `kind` in `holo` is a number 0 to 2 that three other files must know. `both` and `one` in `guides` are good.
**Dead or redundant.** `dice.random()` as last line of `scanner` throws for nothing (kept so that later pieces do not change).
**Shortcomings.** `MIDDLE.lounge` and `MIDDLE.lab` are wrapped from outside: whoever reads middle.js does not see that every fourth lounge is something else.
**Good.** `alone` gives every piece dice of its own, so what lamps do never moves the furniture. The best helper of the folder; more files could use it.

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `levels` → `kinds`, `roll` → `draw`, `tint` → `type`, `shade` → `kit`, `stones` → `stars`, `corner` → `angle`.

## Facts from the code

- **Used by:** `ship/bathroom.js`, `ship/berth.js`, `ship/coldwall.js`, `ship/fuse.js`, `ship/goods.js`, `ship/lock.js`, `ship/lockers.js`, `ship/office.js`, `ship/playroom.js`, `ship/raise/extras.js`, `ship/replicator.js`, `ship/shared.js`, `ship/shower.js`, `ship/solace.js` and 6 more
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/bedding.js`, `ship/middle.js`, `ship/signs.js`, `lib/chance.js`, `lib/numbers.js`, `lib/vectors.js`
