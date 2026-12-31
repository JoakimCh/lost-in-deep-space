# game/drink.js

[Source](../../src/game/drink.js) · 401 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 8 | 7 | 8 | 7 | 7 |

**What it does.** Dependence on alcohol, close to how it is in reality: habit, withdrawal, fits, delirium, sedatives and vitamins, and things that are not there.

**Bug, caused by the renaming.** *(corrected, see below)* Line 266, in `seizure`: `walker.drinking !== 'dead'`. A walker has no `drinking`; it must be `state`, as in `game/body`. As it stands a dead walker nearby still counts as danger, and can kill him.

**Names.** *(corrected, see below)* `say(stage, text, effect)` is called as `(stage, seconds, text)`, so both names are on the wrong things. `value` in `update` is the hours gone by. `seizure(drunk)` gets how bad the withdrawal is.

**Shortcomings.** `update` is 115 lines. The class is reached as `game.booze`, while the file is `drink`: two words for one thing.

**Good.** Medically sensible, and the way out is always told.

<!-- first scores 7 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Bugs:** fixed.
- **Names:** `value` → `hours` or `since`, `drunk` → `bad`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/walker.js`, `game/fauna.js`, `lib/chance.js`, `lib/clock.js`, `lib/numbers.js`
