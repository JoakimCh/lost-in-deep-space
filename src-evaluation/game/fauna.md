# game/fauna.js

[Source](../../src/game/fauna.js) · 459 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 7 | 7 |

**What it does.** Rats: how they look, where they come from, finding their way, squeezing between things, fleeing into holes. And `Herd`, the class that draws many animals at once and that most animal files build on.

**Names.** *(corrected, see below)* `round` in `build` is a number of a vertex and in `hole` a direction. `list` in `build` is a height. `amount` is left or right. `share` is how far along.

**Dead or redundant.** `build(cat)` still contains the old cat (eight places with `cat ? … : …`). Nobody asks for it since `game/cats` draws its own. `new Herd(renderer, 'x', …)`: the second argument is only looked at when no shape is given, which is the rats alone. Both can go.

**Shortcomings.** `Herd` deserves its own file: thirteen others import `game/fauna` only for it. In `update` comments stand between `}` and `else if` after the formatting and are hard to follow.

**Bugs.** None found.

<!-- first scores 9 7 6 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `round` → `vertex` or `dir`, `amount` → `side`, `list` → `high`.

## Facts from the code

- **Used by:** `game/air.js`, `game/birds.js`, `game/brass.js`, `game/brood.js`, `game/cats.js`, `game/doorlights.js`, `game/drink.js`, `game/drips.js`, `game/game.js`, `game/insects.js`, `game/parts.js`, `game/rain.js`, `game/robots.js`, `game/stream.js` and 5 more
- **Imports:** `render/poses.js`, `lib/things.js`, `lib/geometry.js`, `ship/geo.js`, `render/shape.js`, `game/crawl.js`, `lib/chance.js`
- **Bound but never used:** `scale` (const, line 22)
