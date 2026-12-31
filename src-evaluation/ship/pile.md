# ship/pile.js

[Source](../../src/ship/pile.js) · 294 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 8 | 7 | 7 |

**What it does.** The reactor, the steel table with a drain, and the lavatory of a cell.
**Names.** *(corrected, see below)* `LONG` is an angle in `at`, in the hand wheel and in the lavatory, and half a length in `slabtable`. `depth` in `pile_` is the radius everything is measured in. `bowl(y, scale, shape)`: `y` is a function, `scale` is never used, `shape` the direction round. `corner` is how far out the rounded corner reaches.
**Dead or redundant.** The second argument of `bowl` (always 1).
**Shortcomings.** A cell's lavatory and a morgue's table do not belong in a file called pile (as in atomic pile).

<!-- first scores 9 8 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `LONG` → `angle` or `halfLong`, `depth` → `round`, `y` → `heightAt`, `shape` → `turnWay`, `corner` → `reach`.

## Facts from the code

- **Used by:** `ship/cells.js`, `ship/middle.js`, `ship/props.js`
- **Imports:** `ship/made.js`, `ship/geo.js`, `lib/chance.js`
- **Bound but never used:** `top` (const, line 23), `u` (param, line 120), `dice` (const, line 190), `scale` (param, line 274)
