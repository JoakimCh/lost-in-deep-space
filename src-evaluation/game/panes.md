# game/panes.js

[Source](../../src/game/panes.js) · 579 lines

| Correct | Clear | Names | Structure | Overall |
|:-:|:-:|:-:|:-:|:-:|
| 9 | 6 | 8 | 6 | 7 |

**What it does.** Window glass in four states: whole, cracked, only teeth left, and clean out. Draws the glass as a sheet with dirt on it, takes blows and bullets, lets him wipe a clear spot and climb through when the teeth are gone.
**Names.** *(corrected, see below)* `clear` is the worst condition 0–3, and other things elsewhere. `tooth` is a corner number, the place that was struck, a key, and an amount of dirt. `height` in `half`, `clean`, `shatter`, `wipe`, `way` is which half of the door (0 or 1). `size` in `side` and `way` is which side he stands on. `normal` in `flakes` and `near` is a count and a flag. `his` and `local` are left and right edges in one place and two points in another. `film` is a number here and a function in `Sheet.line`. `marks` is the saved state of a pane as a plain array.
**Shortcomings.** The saved state is an array where place 4 means "which room", and an odd thousandth in a number tells a blow from a bullet. Clever, and impossible to guess: it deserves named fields. `dull` repeats the dirt formula of `draw`.
**Good.** One file knows everything about broken glass, and nothing else has to.

<!-- first scores 9 6 5 6 7 -->
## Corrected on 31 December 2026

The text above describes the file as it was before.

- **Names:** `clear` → `state` or `place` or `nearEdge` or `corner` or `eyeAt`, `tooth` → `first` or `grime` or `end` or `keys` or `radius` or `toothWide` or `struck`, `film` → `uvOf`, `height` → `half`, `size` → `side`, `normal` → `count`, `his` → `left` or `here` or `from` or `hisPlace`, `local` → `right` or `beyond` or `to` or `ahead`, `marks` → `middle` or `entry` or `x`.

## Facts from the code

- **Used by:** `game/game.js`
- **Imports:** `lib/things.js`, `render/glass.js`, `ship/plan.js`, `ship/layout.js`, `render/shape.js`, `lib/chance.js`
- **Bound but never used:** `his` (const, line 479)
