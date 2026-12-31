# ship/parlour.js

[Source](../../src/ship/parlour.js) · 557 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Lounge and sickbay pieces: piano, drinks cabinet, television, X-ray films, the skeleton, operating table, billiards, a game of cards.
**Names.** *(corrected, see below)* `words` in `piano` is the colour of the wood. `halfDeep` in `bones` is the colour of bone, `lay` its material. `edge` is an elbow, `j` in `surgery` a joint of the lamp arm. `normal = 5` is the number of sides. `low` in the piano is the key that stays down.
**Shortcomings.** The name says parlour, but half of it is a sickbay. There is also a `game/parlour.js`, about something else.
**Good.** The skeleton is thirty lines of curves and reads as bones at once.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `words` → `wood`, `low` → `keyDown`, `halfDeep` → `bone`, `lay` → `finish`, `normal` → `segments`, `edge` → `elbow`, `j` → `joint`.

## Facts from the code

- **Used by:** `ship/middle.js`
- **Imports:** `ship/bedding.js`, `ship/geo.js`, `ship/cushion.js`, `ship/props.js`, `ship/signs.js`
- **Bound but never used:** `dice` (const, line 452)
