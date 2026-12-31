# plan/rules.js

[Source](../../src/plan/rules.js) · 40 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 9 |

**What it does.** The ship's regulations as a small table: which rooms must have an extinguisher, first aid box, eye wash or floor drain, and which must have sprinklers.

**Bugs.** None found.

**Names.** *(corrected, see below)* In `RULES` the first argument is the kind (`item`), then `as`, then the room. `rulesFor` calls the same three `room`, `type`, `nearRoom`. The filter's `side` is the name of a rule. `hurts` and `burns` on the rooms are clear.

<!-- first scores 9 9 6 9 9 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `item` → `kind`, `side` → `rule`, `room` → `kind`, `nearRoom` → `room`.

## Facts from the code

- **Used by:** `blueprint/viewer.js`, `plan/planner.js`
- **Imports:** `plan/aboard.js`, `rooms/index.js`
- **Bound but never used:** `room` (param, line 19), `room` (param, line 20)
