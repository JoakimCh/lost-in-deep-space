# models.js

[Source](../src/models.js) · 371 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 6 | 7 | 5 | 6 |

**What it does.** The page `models.html`: two versions of one piece of furniture side by side in a real room, with a measurement of what each costs.

**Bugs (both from the renaming)** *(corrected, see below)*
- **The page shows nothing usable.** `rooms.js:2605` calls `room.show(site, { width, depth, height, thick })`, but both callbacks here still unpack `{ W: width, D: depth }` (lines 97 and 175). Width and depth are `undefined`, every position becomes NaN.
- The starting state is written as `{ kind, from, to }` (line 60), while everything else reads `state.a` and `state.b`. So `?a=` and `?b=` in the address are ignored, and it always starts with `full` and `simplest`.

**Names** *(corrected, see below)*
- `elementById` is the canvas; `byName` holds the fingers by pointer number: `touches`.
- `piece(site, kind, version, names)`: the last argument is a seed for the dice, always 3.
- `field`: `let names = 0` counts pieces; `measure`: `names[i]` are triangle counts, `values` are the versions.
- `const [notes, b] = [...byName.values()]`: two fingers. `notes` in `time` are times.
- `world.finished.filter(offset => offset.id ...)`: those are rooms.

**Dead or redundant.** The argument `gfx` is not used. `homeZ` is not used: the search looks at z 0 and 1 whatever `starts()` says.

**Shortcomings.** One function of 340 lines with a second `row` hiding the first. Nothing in the tools opens this page, which is why the breakage went unseen: add it to `tools/before-push.mjs`.

<!-- first scores 2 6 4 5 4 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed, both.
- **Names:** `byName` → `touches`, `elementById` → `canvas`, `names` → `seed` or `pieces` or `triangles`, `values` → `versions`, `notes` → `times` or `fingerA`, `b` → `fingerB`, `offset` → `room`.

## Facts from the code

- **Used by:** `main.js`
- **Imports:** `ship/props.js`, `ship/before.js`, `ship/rooms.js`, `ship/layout.js`, `ship/plan.js`, `lib/chance.js`
- **Bound but never used:** `gfx` (param, line 28), `homeZ` (const, line 46)
