# game/input.js

[Source](../../src/game/input.js) · 295 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 8 |

**What it does.** Keys, mouse and touch, turned into walking, looking and named events.

**Names.** *(corrected, see below)* `pace` in `setZone` is `up` or `side`; `button` in `pointermove` is the stick's height. `sens` is short for sensitivity. `thisLook` is the area for looking.

**Dead or redundant.** `walks` is exported and only used here.

**Shortcomings.** The constructor is 215 lines, half of it for touch.

**Bugs.** None found.

<!-- first scores 9 8 7 7 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `pace` → `direction`, `thisLook` → `lookArea`, `button` → `stickY`.

## Facts from the code

- **Used by:** `game/ui.js`, `main.js`
- **Imports:** `game/ui.js`
- **Exported, imported by nobody:** `walks` (local 1)
- **Bound but never used:** `event` (param, line 102)
