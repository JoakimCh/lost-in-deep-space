# ship/evening.js

[Source](../../src/ship/evening.js) · 273 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 8 | 8 | 8 | 8 |

**What it does.** The long hall with the panes: round sofas, tea trolley, a step for children, the board about tonight's talk, and the runner.
**Names.** *(corrected, see below)* The names of the chances do not fit what they are for: `'evening side table'` is the trolley, `'evening sag'` the step, `'evening book'` the board, `'evening low table'` the runner, `'game table'` the whole hall. `out` is a colour in two places and a distance in others. `normal` is how many islands. `target` is the talk.
**Shortcomings.** `runner(((geo.push().move(...)), site), ...)` hides a push inside an argument; `at(...)` just above does the same thing openly.
**Good.** The sofa is worn in three places, and the cloth, the shine and the hollow all go by the same function.

<!-- first scores 8 8 7 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `out` → `place` or `v`, `normal` → `islands`, `target` → `talk`.

## Facts from the code

- **Used by:** `ship/middle.js`
- **Imports:** `ship/geo.js`, `ship/signs.js`, `ship/bedding.js`, `lib/chance.js`, `lib/numbers.js`
