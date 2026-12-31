# ship/food.js

[Source](../../src/ship/food.js) · 335 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** The big kitchen with its range, hood, sinks, ovens and plates, and the freezer, still cold or not.
**Names.** *(corrected, see below)* `wide` and `width` in the kitchen are the left and right end of the range, and the pans use a second `width` for their place. `minute` is how many plates. `coat` is which hook has the coat, `target` its colour. `which => .072 - which * .014` is how far along the sleeve.
**Shortcomings.** `i++ % 6` decides what stands at a wall; numbers 0 to 5 with a comment here and there. The table `[len, flip, put]` for the four walls would do for other rooms as well.
**Good.** The rime knows where people walk (`kit.crossing`) and keeps out of the way.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `wide` → `left`, `width` → `right` or `x`, `minute` → `plates`, `coat` → `coatHook`, `target` → `coatColor`.

## Facts from the code

- **Used by:** `ship/rooms.js`
- **Imports:** `ship/geo.js`, `ship/props.js`, `ship/plan.js`, `ship/cook.js`, `ship/gear.js`
- **Bound but never used:** `turn` (const, line 242)
