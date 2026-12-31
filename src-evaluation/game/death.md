# game/death.js

[Source](../../src/game/death.js) · 340 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 8 | 8 |

**What it does.** What kills him, what is said about it, the body on the floor, the camera that drifts round him, and the start of a new life.

**Names.** *(corrected, see below)* `wounds` is a list of choices in `pick` and `nextStart`. In `reduce((sum, behind) => …)` nothing is summed: it finds the worst cause. `ahead` is an animal in one filter and an angle in `light`. `seen` and `space` are fine.

**Dead or redundant.** `const herd = …camera.position.y` in `settle` is never used.

**Bugs.** None found.

<!-- first scores 9 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `wounds` → `choices`, `ahead` → `animal` or `angle`, `space` → `roomThere` or `v`, `worst2` → `a`, `behind` → `b`.

## Facts from the code

- **Used by:** `game/game.js`, `game/record.js`, `game/ui.js`, `main.js`
- **Imports:** `lib/things.js`, `game/insects.js`, `render/shape.js`, `ship/man.js`, `ship/plan.js`, `game/game.js`, `game/sketch.js`, `game/crawl.js`, `game/record.js`, `game/outside.js`, `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `herd` (const, line 198)
