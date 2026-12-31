# game/items.js

[Source](../../src/game/items.js) · 48 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 10 | 10 | 9 | 10 | 10 |

**What it does.** Everything he can carry, each on one line: what it is called, a word about it, what the button in the bag says (none: it is not used from there), what it weighs in kilos (LIGHT where nothing stands), and what it gives him: [food, water, health]. What else a thing does (warmth, sleep, a cure) is in consume() in game.js, in body.js and in drink.js.

**Worth knowing.** Three tables became one: names in `ui`, weights in `pack`, what food gives in `game`. A new thing to carry is one line here.

## Facts from the code

- **Used by:** `game/pack.js`, `game/railarm.js`, `game/replicator.js`, `game/taking.js`, `game/ui.js`, `game/using.js`
- **Imports:** nothing
