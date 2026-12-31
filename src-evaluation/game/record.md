# game/record.js

[Source](../../src/game/record.js) · 273 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 8 | 7 | 7 | 8 |

**What it does.** Everything he has done, in this life and all lives: the rows, the marks to earn, and the nodding figures. Kept outside the save.
**Names.** *(corrected, see below)* The figures in the conditions of `MARKS` are called `sum`, `number` and `state` in turn: the first is the figures of all lives (`totals`), the second the save. `nearness` is a key in three places. `value`, `body` are single counts.
**Redundant.** `counts` is exported and used only here.
**Good.** `MARKS` and `ROWS` are tables anybody can add a line to.

## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `nearness` → `key`, `body` → `count`.

## Facts from the code

- **Used by:** `game/death.js`, `game/game.js`
- **Imports:** `lib/things.js`, `render/shape.js`, `game/insects.js`, `game/ui.js`, `game/death.js`, `ship/bobble.js`, `lib/chance.js`
- **Exported, imported by nobody:** `counts` (local 3)
- **Bound but never used:** `number` (param, line 94), `number` (param, line 95), `number` (param, line 96), `number` (param, line 107), `number` (param, line 109), `number` (param, line 114), `number` (param, line 116), `number` (param, line 117), `state` (param, line 117), `number` (param, line 118), `state` (param, line 118), `number` (param, line 119), `state` (param, line 119), `number` (param, line 120), `state` (param, line 120), `number` (param, line 121), `state` (param, line 121)
