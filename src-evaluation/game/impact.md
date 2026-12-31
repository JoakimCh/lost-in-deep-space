# game/impact.js

[Source](../../src/game/impact.js) · 655 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 8 | 7 | 7 |

**What it does.** What a bullet or a blow does where it arrives: which material, sparks, dust, splashes, the mark, and the hole on the far side.

**Names** *(corrected, see below)*
- `first` and `second` in `cross`, `scar` for a number in `alongRay`, `life` for the name of a list of numbers in `Quads` and for a material in `dust`.
- `puff` is an angle in `splash` and `mark`. `corner` in `splash` is a speed, `meshes` in `update` is half the length of a spark, `count` and `sine` there are cosine and sine.
- `lasts` on the class is the clock; on a spark it is how long it lives.

**Shortcomings.** Seven kinds of flying things are told apart by the numbers 0 to 5, and marks by 0 to 10, in this file, in `game/gore`, `game/react` and in the shader. Names for them, as for `IRON` and `WOOD`, would help. `update` is 130 lines.

**Good.** One list for everything that flies and one mesh to draw it.

**Bugs.** None found.

<!-- first scores 9 6 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `first` → `a`, `second` → `b`, `scar` → `v`, `life` → `corner` or `name` or `index`, `puff` → `angle`, `corner` → `speed`, `meshes` → `halfLong`, `count` → `cosine`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/maths.js`, `lib/things.js`, `lib/geometry.js`, `ship/geo.js`, `render/scar.js`, `game/crawl.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `eye` (param, line 208), `hit` (param, line 290), `v` (param, line 430)
