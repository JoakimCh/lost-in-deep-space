# lib/chance.js

[Source](../../src/lib/chance.js) · 132 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 9 | 8 | 9 | 8 |

**What it does.** All chance in the game. `numberOf`, `chanceOf` and `diceFor` hash a purpose, the ship's seed and a place into a number. `Dice` (mulberry32) goes on from throw to throw. `luckOf` hands out shared dice for play, restarted by `seedPlay`.

**Bugs.** None found.

**Names** *(corrected, see below)*
- `numberFrom`: the hash being built is called `height`. **Wrong name**, a leftover of `h` for hash. `seedOf` and `stir` call the same thing `hash`.
- `random()`: the local `seed` is the value being scrambled, not a seed.
- `dice.dice.seed` in `start`: a record `{ what, where, dice }` is itself called `dice`.
- `weighted(of)`: `of` is the table of weights.

**Shortcomings**
- `luckOf` keeps every room's dice in `all` for ever. Small, but it grows with every room visited.
- `luckOf` joins its key with commas, so a purpose containing a comma could meet another one. None does today.

<!-- first scores 9 9 6 9 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `height` → `hash`, `seed` → `mixed`, `of` → `weights`, `dice` → `entry`.

## Facts from the code

- **Used by:** `game/arms.js`, `game/arriving.js`, `game/audio.js`, `game/birds.js`, `game/body.js`, `game/boot.js`, `game/booth.js`, `game/brass.js`, `game/brood.js`, `game/cats.js`, `game/chalk.js`, `game/cinema.js`, `game/crane.js`, `game/crawl.js` and 172 more
- **Imports:** nothing
