# game/boot.js

[Source](../../src/game/boot.js) · 135 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 7 | 7 | 7 |

**What it does.** A dark computer starts: a page of start-up text, then the prompt. One in six fails the first time.

**Names** *(corrected, see below)*
- In `on`, `game:` is a label of a block and `game` inside it is the shape of a mesh, while `this.game` is the game. Three meanings within twenty lines.
- `bootText` gives back `{ L, bad }`: `lines` would say it.
- `margin` in `on` is the nearest distance so far.

**Shortcomings.** A labelled block with `break game` in place of a small function with `return`. `on` finds the screen by measuring from the use to every piece of the room.

**Bugs.** None found.

<!-- first scores 9 6 5 7 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `game` → `shape`, `margin` → `nearest`, `L` → `lines`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `ship/geo.js`, `lib/chance.js`, `lib/clock.js`
