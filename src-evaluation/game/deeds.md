# game/deeds.js

[Source](../../src/game/deeds.js) · 490 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 7 | 9 | 9 |

**What it does.** What he can do with ordinary things after he has looked at them: search a coat, wind a clock, weigh himself, play patience. A table of searches and a table of deeds.

**Names.** *(corrected, see below)* The third argument of a deed is `state` in some and `save` in others: the same object. `count` is a function here and a number elsewhere.

**Dead or redundant.** `knit: null` and `globe: null` are entries that a loop removes again. `clamp` is written out here as in many other files.

**Shortcomings.** The comment that describes the file stands below the imports.

**Good.** Adding a deed is one entry. The texts are among the best in the game.

**Bugs.** None found.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `save` → `state`, `count` → `times`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/chance.js`, `lib/clock.js`
- **Bound but never used:** `game` (param, line 194), `u` (param, line 194), `save` (param, line 282), `game` (param, line 315), `u` (param, line 315), `game` (param, line 333), `u` (param, line 333), `game` (param, line 338), `u` (param, line 338), `save` (param, line 358), `game` (param, line 371), `u` (param, line 371), `save` (param, line 385), `save` (const, line 452)
