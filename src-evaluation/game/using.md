# game/using.js

[Source](../../src/game/using.js) · 530 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 7 | 8 | 6 | 7 |

**What it does.** What happens when he uses something: a long list, one entry for each kind of use a room can have.

**Worth knowing.** Cut out of `game/game.js` on 31 December 2026; before that its code stood there. `useOf` is still 460 lines: one entry after another, each short. A table with a function for each kind of use would be the next step.

## Facts from the code

- **Used by:** `game/finding.js`, `game/game.js`
- **Imports:** `lib/chance.js`, `game/items.js`, `lib/numbers.js`, `game/taking.js`, `lib/clock.js`, `game/planting.js`, `game/pastimes.js`, `game/terminals.js`, `game/dens.js`, `ship/plan.js`, `game/lore.js`, `game/riding.js`, `game/below.js`, `ship/sections.js` and 1 more
