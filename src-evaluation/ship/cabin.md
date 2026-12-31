# ship/cabin.js

[Source](../../src/ship/cabin.js) · 842 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 6 | 7 |

**What it does.** Cabins as somebody's home: nine hobbies for a wall, a made bed with a patchwork blanket, wardrobe, dresser and writing desk.
**Names.** *(corrected, see below)* `IN` is used for a point, an angle, a margin and how far a door is open: the renaming's worst idea in this file. `hobby` is four points of a wing, a point on the blanket, the foot of the telescope, and only once the hobby. `amount` in `pot` is the z place, `quad` its size. `scale` in `boat` is whether its sail is wide. `across` in `hobby` is which hobby.
**Shortcomings.** The hobbies are found by their place in two lists that must match (`HOBBY`, `LABEL`). A table with name, label and drawing would be safer. 830 lines: hobbies could be a file of their own.
**Good.** Each hobby tells a small story and returns the place to look at.

<!-- first scores 8 8 6 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `quad` → `size`, `amount` → `z`, `IN` → `point` or `angle` or `share` or `margin` or `opened`, `hobby` → `foot` or `point`, `across` → `which`, `scale` → `wideSail`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/home.js`, `ship/bedding.js`, `ship/geo.js`, `ship/props.js`, `lib/chance.js`
- **Bound but never used:** `across` (const, line 48), `painter` (fn, line 63), `moths` (fn, line 105), `strings` (fn, line 164), `boats` (fn, line 230), `radio` (fn, line 292), `wool` (fn, line 345), `nursery` (fn, line 396), `windowsill` (fn, line 464), `stars` (fn, line 498)
