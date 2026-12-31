# ship/office.js

[Source](../../src/ship/office.js) · 730 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** Desks in pairs, the typewriter, water cooler, filing cabinets, the rota on the wall, and a writing desk.
**Names.** *(corrected, see below)* In `typewriter` the corners of the case are called `angle`, `color`, `radius`: they are z, y and points. `layers` in `filing` is how many cabinets stand side by side. `seed` is a pair of colours. `turned` in the cooler is a function for turned shapes. `wide` in `typist` and `breadth` in `desk` are the side the drawers are on (1 or -1). `lay` is how far a drawer stands open.
**Dead or redundant.** `typist` draws its tray and its pens by hand; `tray()` and `pens()` below do the same again. A loop over one row for the cup tube. `const vertexCount` in the office middle is never used. `pens` as function and as code throw the dice in another order, so replacing one with the other changes the room.
**Shortcomings.** `props.js` is imported twice. Comments before `else` moved onto the closing brace by the formatter.
**Good.** The rota with coloured cards says that people lived here without a word about what happened.

<!-- first scores 9 7 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `angle` → `z0`, `color` → `y0` or `corner`, `radius` → `z1` or `nextCorner`, `layers` → `cabinets`, `seed` → `colors`, `wide` → `drawerSide`, `breadth` → `drawerSide`, `lay` → `opened`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/modern.js`, `ship/signs.js`, `ship/middle.js`, `ship/carton.js`, `lib/chance.js`
- **Bound but never used:** `slope` (const, line 86), `vertexCount` (const, line 127), `angle` (const, line 121), `side` (param, line 138), `x` (const, line 522), `z` (const, line 523), `vertexCount` (const, line 698)
