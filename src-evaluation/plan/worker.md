# plan/worker.js

[Source](../../src/plan/worker.js) · 41 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** Plans the ship in a worker and keeps the last plan in the browser's store under build number and options, so only the first start of a build has to wait.

**Bugs.** None found. Failure of the store, private windows and a slow disk are all handled.

**Names.** *(corrected, see below)* `shelf('readonly', state => state.get('last'))`: `state` is the store. `name` is the key of the kept plan: `key`.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `state` → `store`, `name` → `key`.

## Facts from the code

- **Used by:** `game/dev.js`
- **Imports:** `plan/planner.js`, `build.js`, `ship/sections.js`
