# game/doorlights.js

[Source](../../src/game/doorlights.js) · 102 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 8 | 8 |

**What it does.** The sign beside a door: ring, arrows or bar.

**Names.** *(corrected, see below)* `round` is the renderer. That is the oddest name in this file: `Object.assign(this, { round: game.renderer })`. `herdOf(game)` gets a shape. In `icon` the four arguments of `box` are `a, angle, entry, loaded`; they are x0, y0, x1, y1.

**Shortcomings.** Every picture it looks through all rooms in sight. With so few doors that costs little.

**Bugs.** None found.

<!-- first scores 9 8 5 8 8 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `game` → `shape`, `a` → `x0`, `angle` → `y0`, `entry` → `x1`, `loaded` → `y1`, `this.round` → `this.renderer`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `render/poses.js`, `ship/geo.js`, `game/fauna.js`, `game/insects.js`
