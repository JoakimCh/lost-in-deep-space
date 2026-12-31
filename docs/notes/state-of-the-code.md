# The state of the code

Every file in `src/` was read on 30 and 31 December 2026, and what was found was put right. The notes on each file are in the history of the repository: `git show 549795f:src-evaluation/README.md`, and beside it a note for every file.

**In short:** the design is sound. One plan of the ship, read by world, map and signs. Chance by name, a clock of its own, and rooms that say themselves what they are like. Files hold one subject each, and no name is used that says nothing.

## What could be better

- **Long functions.** The surface shader (`uber` in `src/render/lib.js`, with `src/looks/common.js` and `special.js` some 750 lines), the page with the map (`src/blueprint/viewer.js`, 520), and the largest pieces of furniture (`bath`, `tunnels`, `guns`: 350 to 390, simply long lists of shapes). They read from top to bottom, and cutting them would not make them clearer.
- **No file needs another one in a circle,** since build 350. Before, 42 files in `src/ship/` did, over three imports. If a file ever says "Cannot access ... before initialization", that is why: move what both need into a file of its own, as `save.js`, `endings.js` and `icons.js` in `src/game/` were.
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
