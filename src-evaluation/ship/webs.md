# ship/webs.js

[Source](../../src/ship/webs.js) · 89 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 8 | 8 |

New on 31 December 2026, written after the evaluation. The scores are by whoever wrote it, so take them with a grain of salt.

**What it does.** Says where the large spiders live: a length of air tunnel (`room.lair`) with silk that thins out behind the next fans (`room.web`), and some of the small ducts above the corridors (`room.loftLair`). `later()` calls it, on the page and in every worker, from dice of its own.

**Shortcomings.** Only ducts that run along the ship can have one: the animal is bent round a tube that lies along x, in its shader. How many small ones there are goes by the number of nests of the brood (`plan.nests.usual`), which has little to do with ducts.

## Facts from the code

- **Used by:** `ship/later.js`
- **Imports:** `ship/core.js`, `lib/chance.js`
