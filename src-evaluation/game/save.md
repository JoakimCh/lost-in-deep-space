# game/save.js

[Source](../../src/game/save.js) · 85 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 9 | 9 | 10 | 9 |

**What it does.** The saved game: where it is kept, what a new life begins with, and what is remembered from one life to the next. It needs nothing else of the game, so everything in the game may import it.

**Worth knowing.** Imports nothing of the game. That broke a circle: `death` needed `game`, which needed `record`, which needed `death`, and it only worked by luck of the order.

## Facts from the code

- **Used by:** `game/death.js`, `game/game.js`, `game/record.js`, `game/sketch.js`, `game/ui.js`, `main.js`
- **Imports:** `ship/core.js`, `ship/plan.js`, `lib/chance.js`
