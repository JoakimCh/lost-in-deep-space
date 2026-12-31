# ship/middle.js

[Source](../../src/ship/middle.js) · 780 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** What stands in the middle of ordinary rooms, one function per kind of room; also the wall of his own cabin, seed boxes, long chairs and lamps on cords.
**Names.** *(corrected, see below)*
- `homeWall(site, home)` is good. `lives`, `notes`, `nights` in it are counts.
- `rug(key, ...)`, `stool(key, ...)`, `gym(key, ...)`, `medbay(key, ...)`: `key` is what is called `kit` in the same file. `armory: (corner, ...)`: again `kit`.
- `turn` and `u` in `rug` are two colours; `u` in `gym` a place.
- `radius` in `stack` is a site; in `lounger` a place along the chair; in the globe's arm a counter.
- `wide` in `lounge` is a throw of the dice, and inside the chess game which colour a piece has.
- `pendant(..., i)`: `i` is how bright.
**Shortcomings.** 1000 lines: half of the rooms have moved to files of their own, half are still written out here. The header still explains `A` and `B`. The comment "he looks along +z" and "foot to head" in `lounger` stand one item too high. `hydro` calls itself again for its potting bench.
**Good.** The way each room gets `(kit, half width, half depth)` is the clearest interface in the folder.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `key` → `kit`, `corner` → `kit`, `turn` → `tint`, `u` → `edgeTint` or `x`, `radius` → `farSite` or `index`, `wide` → `roll` or `white`, `i` → `power`, `place1` → `cur`.

## Facts from the code

- **Used by:** `ship/craft.js`, `ship/family.js`, `ship/lock.js`, `ship/mess.js`, `ship/modern.js`, `ship/office.js`, `ship/rooms.js`, `ship/shower.js`
- **Imports:** `ship/botbay.js`, `ship/lookout.js`, `ship/home.js`, `ship/evening.js`, `ship/bedding.js`, `ship/pile.js`, `ship/lab.js`, `ship/reading.js`, `ship/sickroom.js`, `ship/gear.js`, `ship/geo.js`, `ship/cushion.js`, `ship/stores.js`, `ship/industry.js` and 6 more
- **Bound but never used:** `halfWide` (param, line 537), `dice` (const, line 589), `halfDeep` (param, line 620), `roomHeight` (const, line 769)
