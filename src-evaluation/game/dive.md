# game/dive.js

[Source](../../src/game/dive.js) · 89 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 8 | 9 | 9 |

**What it does.** Breath under water, bubbles, sounds of going in and out, and how murky it is.

**Names.** `was` is whether his eyes are under water now, `this.was` whether they were before.

**Dead or redundant.** `this.time`, `this.out` are set and never read.

**Bugs.** None found.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/chance.js`
