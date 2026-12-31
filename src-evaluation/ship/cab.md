# ship/cab.js

[Source](../../src/ship/cab.js) · 258 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 6 | 8 | 8 | 7 | 7 |

**What it does.** The inside of the goods lift: planks, bump boards, quilted pads, buttons, a folding seat, a card, a hatch, and a dial that shows the deck.
**To check, an older mistake.** The dial and the sixty buttons are made for the old ship with 60 decks (`needle` divides by 59). The new ship has a handful. The hand hardly moves, and the buttons promise decks that do not exist. The rule "the ship matches the blueprint" speaks for as many as there are.
**Names.** *(corrected, see below)* `text` is a side of the room in `for (const text of […])` and hides the function `text`: harmless there, but a trap. `weave` is an angle and a radius as well as the pattern of the cloth. `mesh` is where two planks meet.
**Good.** Everything comes from the seed of the shaft, so the cab is the same on every deck.

<!-- first scores 6 8 7 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `text` → `side`, `weave` → `angle` or `radius`, `mesh` → `seam`.
- The goods lift has buttons and a dial for the decks there are.

## Facts from the code

- **Used by:** `game/world.js`, `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `ship/cushion.js`, `lib/chance.js`
- **Bound but never used:** `len` (param, line 80), `len` (param, line 147)
