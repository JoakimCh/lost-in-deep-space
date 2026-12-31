# ship/giant.js

[Source](../../src/ship/giant.js) · 869 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 8 | 6 | 7 |

**What it does.** The halls four decks high against the hull: the forest with boardwalk and pond (`arbor`), the dock with a small ship, the cargo bay whose crane still works, and the great works. Also trees (`elder`) and grass, which other files use.
**Names.** *(corrected, see below)* Many of the invented names are wrong here:
- `pale` is almost everything except a colour: a share along a branch, which piece of furniture, a colour.
- `bedX` is an angle (in tree, tufts, engine and pond); in the dock it is a place.
- `planks` in `bend` is how many points, in the forest how many plants to pick.
- `seed` in `elder` is the height of the tree. `scale` in the picking is a side. `share` in `leafy` is a function.
- `upper`, `top`, `end` in `catwalk` are places along the wall; `mirrored(u)` is good.
- `box(top, end, y0, y1, z0, z1, grate, pale, lay)`: material, colour, wear.
- `EDGE` is one point and no constant. `[wide, depth]` is the middle of the free place in the cargo bay.
**Dead or redundant.** In `catwalk` a push, a mirror and a pop with nothing in between: it does nothing, and the comment above says why the idea was dropped. `BARKED` is a second name for `TIMBER`, declared at the very end.
**Shortcomings.** Four large rooms in one function table; the forest alone is 245 lines. The header says z = depth is the hull, which `kit.turn` takes care of. `common` asks for room types by name.
**Good.** The leaves have dice of their own, so a phone can leave some out without a tree moving. The stack the crane may take is chosen so that its lamp mast is out of the way.

<!-- first scores 8 6 5 6 6 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `top` → `x0`, `end` → `x1`, `grate` → `layer`, `pale` → `tint` or `which` or `u` or `v` or `share`, `lay` → `wear`, `upper` → `x`, `bedX` → `angle`, `planks` → `steps`, `seed` → `height`, `scale` → `side`, `EDGE` → `tip`, `wide` → `middleX`, `depth` → `middleZ`, `share` → `spread`.

## Facts from the code

- **Used by:** `ship/gallery.js`, `ship/rooms.js`, `ship/yard.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `ship/boat.js`, `ship/box.js`, `ship/props.js`, `ship/forge.js`, `ship/street.js`, `lib/chance.js`
- **Bound but never used:** `roomHeight` (const, line 46), `dice` (const, line 113), `wallThick` (const, line 200), `j` (param, line 215), `roomHeight` (const, line 829)
