# The state of the code

Every file in `src/` was read on 30 and 31 December 2026, and what was found was put right. The notes on each file are in the history of the repository: `git show 549795f:src-evaluation/README.md`, and beside it a note for every file.

**In short:** the design is sound. One plan of the ship, read by world, map and signs. Chance by name, a clock of its own, and rooms that say themselves what they are like. Files hold one subject each, and no name is used that says nothing.

## What could be better

- **Long functions.** The surface shader (`uber` in `src/render/lib.js`, 760 lines), the page with the map (`src/blueprint/viewer.js`, 520), `shellAndThings` in `src/ship/raise/shell.js` (400, because floor, ceiling and stairs hang together in tall rooms), and the largest pieces of furniture (`bath`, `tunnels`, `guns`: 350 to 390, simply long lists of shapes).
- **Files that need each other in a circle:** some forty in `src/ship/`, over `shared.js`, `screens.js` and `plan.js`. It works as long as nothing at the top of such a file uses another one of them. If a file says "Cannot access ... before initialization", that is why: move what both need into a file of its own, as `src/game/save.js` was.
- **Footprints are made in two files on purpose:** `prints.js` lays the trail of somebody else in rooms he has not seen yet, `tracks.js` follows his own wet boots.

## What went wrong, and what now catches it

| What | Caught by |
|---|---|
| An automatic renaming wrote a field under one name and read it under another, in some 25 places. JavaScript says nothing about that. Picking anything up stopped the game, and so did the first sound | `tools/fields.mjs`, and no script renames things any more |
| A diary page was called `game` inside a function and hid the real one | `tools/names.mjs` |
| Some 150 names were made and never used | `tools/names.mjs` |
| A comparison said "0 differ" when the new version had not even started, because it read the results of the time before | throw old results away first, and see a check fail once before believing it |
| Two finds in one room had the same number, so taking one took both | numbers of loot are never given twice (`src/ship/raise/loot.js`) |

Git runs the checks before every push (`tools/hooks/pre-push`).
