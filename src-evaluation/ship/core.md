# ship/core.js

[Source](../../src/ship/core.js) · 111 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** What the whole ship shares: size of a cell and a deck, the size of the planned ship, the seed, the test panel's settings, the block of random numbers, and the field that says how damp, rusty and overgrown a place is.
**Names.** `SECT` (cells in a section) and `SECTION_SIZE` (metres) differ by a hair: `SECTION_CELLS` would be clearer. `amount` in `sample` is the third place.
**Dead or redundant.** `SECT` is exported but used only here. `HOME = 'erebos'` still carries the game's former name.
**Shortcomings.** `DECKS`, `SECTIONS_X`, `WIDE` and `SEED` change after loading (`export let`). That works in modules, but a reader may not expect it. `noise3` and `field` exist once more in the shader and must stay the same; the comment says so.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- `SECTIONS_X` is gone.

## Facts from the code

- **Used by:** `game/cats.js`, `game/dev.js`, `game/game.js`, `game/glass.js`, `game/grid.js`, `game/lore.js`, `game/map.js`, `game/parts.js`, `game/screens.js`, `game/sensors.js`, `game/term.js`, `game/tour.js`, `game/tram.js`, `game/walkers.js` and 29 more
- **Imports:** `lib/chance.js`
- **Exported, imported by nobody:** `SECT` (local 1)
- **Bound but never used:** `cx` (param, line 16), `cz` (param, line 17)
