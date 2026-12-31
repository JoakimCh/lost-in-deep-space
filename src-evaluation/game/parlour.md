# game/parlour.js

[Source](../../src/game/parlour.js) · 370 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The two things to play in a parlour: the piano (keys, and tunes that play themselves) and billiards with real rolling, cushions and pockets.
**Names.** *(corrected, see below)* `cue` is a colour, an index, the name of an axis and the mesh of the cue in turn. `freq` in `make` is a drawing function. `[along, time]` in `bars` is a note. `worldPos` in `step` is the name of a speed field. `say` in `rest` is the ui. `nearest` in the unload is a mesh. `luck` is used again as a local name in `load`, hiding the file's own.
**Good.** Small, sound physics; the balls behave.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `cue` → `color` or `index` or `axis`, `worldPos` → `speed`, `freq` → `draw`, `along` → `note`, `time` → `beat`, `say` → `ui`, `nearest` → `mesh`, `luck` → `tableLuck`, `ui` → `screen`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `ship/geo.js`, `render/shape.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `luck` (const, line 11), `i` (param, line 51), `ball` (param, line 115)
