# Evaluation of the source, file by file

Every file in `src/` was read on 30 and 31 December 2026 and has a note here at the same path: `src/ship/rooms.js` → `ship/rooms.md`. A note says what the file does, which bugs and wrong names it had, what is dead or written twice, and gives scores from 1 to 10.

What was found was then put right. Each note that changed has a part **Corrected on 31 December 2026**. The text above that part still tells how the file was, on purpose: it says why something was changed. The line numbers in a note are the old ones.

How the game hangs together is told in [docs/notes/README.md](../docs/notes/README.md). This page is about the state of the code.

## In short

| | Files | Correct | Clear | Names | Structure | Overall |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `rooms/` | 68 | 9.9 | 8.9 | 8.7 | 8.9 | 8.9 |
| `render/` | 17 | 9.2 | 7.5 | 7.8 | 7.9 | 8.1 |
| `lib/` | 9 | 8.9 | 8.2 | 7.6 | 8.6 | 8.0 |
| `ship/` | 148 | 8.8 | 8.0 | 7.9 | 7.4 | 7.9 |
| `plan/` | 16 | 8.8 | 7.6 | 7.8 | 7.8 | 7.8 |
| `game/` | 95 | 8.9 | 7.5 | 7.7 | 7.5 | 7.8 |

The scores are for the code as it is now. For names they were raised by a rule (two or three points where most of the wrong names were corrected), not by reading the file again.

- **The design is sound.** One plan of the ship, read by world, map and signs. Chance by name, a clock of its own, rooms that say themselves what they are like. No file is a mess.
- **The automatic renaming had broken about 25 things,** because a field was written under one name and read under another. JavaScript says nothing about that. Picking anything up stopped the game, and so did the first sound, a hole in a fish tank and a telescope.
- **It had also made wrong names out of short ones.** `n` was taken for a normal, `c` for a corner, `R` for the renderer, `d` for a distance. About 1,900 were corrected. The rooms of the ship come out the same to the last number, so none of that changed what is built.
- **What is left to improve is size:** a handful of very long functions, and the same small thing written in several files.

## How it fits together

`plan/` lays out the ship as one plain object. `ship/sections.js` turns it into the rooms and doors the game knows, `ship/later.js` adds what nobody planned. `ship/rooms.js` builds one room, in a worker, out of what `rooms/` says about its kind and the furniture in the rest of `ship/`. `game/world.js` keeps the rooms near him, `game/game.js` runs everything else once per picture, and `render/` draws it with the help of `lib/`.

## Bugs, all corrected

**From the renaming**

| Where | What went wrong |
|---|---|
| `pack` | nothing that lies about could be picked up |
| `hear` | the first sound stopped the game |
| `shards`, `render/numbers` | a hole in a fish tank gave an error in every picture |
| `game`, `render/farmemory` | a telescope gave an error |
| `chalk` | drawing a mark gave an error; his marks never came back |
| `screens` | the stacking game did not start |
| `stream` | he could never hit a toilet, and stopping would have given an error |
| `tracker` | "NaN% left", and no cell could be loaded |
| `cats` | the cat he feeds hardly followed him |
| `react`, `parts` | a clock that is hit did not stop, feathers fell nowhere, a steam valve he had shut opened again |
| `gore`, `drink`, `lightinfo`, `perch`, `walkers`, `weaver`, `welders` | smaller things of the same kind |
| `ship/street`, `rooms/pottery`, `models` | a burst gas bottle stayed, two legs of the potter's wheel, the page for comparing models. `tools/bench/check.mjs` opens it now |

**Older**

- `ship/rooms`: a diary page and a packet of seeds had the same number, so did a crowbar and a nodding figure. Taking one took both. The tape with the first page could not appear.
- `ship/cab`: the goods lift had buttons and a dial for sixty decks.
- `ship/odd`: the red light on the model of the ship was placed for the old 8 km ship.
- `game`: the choice of book ignored the room, the terminal could name a deck below zero.
- `map`: two marks shared the letter C.
- `lib/clock`: when one thing that was due went wrong, everything else due in that moment was lost.
- `main`: a browser that refuses storage ended with "Could not start"; an unreadable setting gave a volume that is not a number.

**Weavers.** Nothing on the new ship had a lair, so `game/weaver.js` and most of `ship/lair.js` never ran. They live in the large air tunnels again, and smaller ones in the ducts above the corridors: [ship/webs.md](ship/webs.md).

## Still open

Not bugs, but the places to go first.

1. **`height` means two things.** In a room of the plan it is the size along z, in a room of the game it is upwards. Of all names this one is the most likely to cause a mistake. It stands in all of `plan/`, `blueprint/` and `ship/sections.js`, so it is a change of its own.
2. **`ship/rooms.js`:** `raise` is some 3,300 lines. It wants to be cut into shell, floors, stairs, furniture, loot, voxels and moss.
3. **`plan/planner.js`:** `layOut` is some 1,350 lines with forty shared variables. Its comments already show where to cut.
4. **`game/game.js`** (3,100 lines) and **`game/world.js`** (five subjects in one class).
5. **`ship/props.js`** is imported by some sixty files, and imports some of them. Pipes, gauges, cloth and screens could be files of their own.
6. **Written more than once:** finding the way (`robots`, `tour`, `walkers`), footprints (`prints`, `tracks`), the bending of an arm (`arms`, `railarm`, `walkers`), names of people (`names`, `mess`, `shared`, `swim`, `playroom`, `office`), turning a cell into x, z and deck (`plan/`), and small helpers such as `clamp`, `smooth` and `ring` in dozens of files.
7. **Rooms named in lists** outside `src/rooms/`: `plan/infest`, `plan/streets`, `ship/later`, `ship/leak`, `ship/pipes`, `ship/growth`, `game/insects`, `game/walkers` and some more.
8. **Three tables of the same things:** foods in `game.consume`, weights in `pack`, names in `ui`.

To decide by the owner:

- `ship/pods`: every other pod is always open and dark. The choice is worked out, but cannot come out otherwise. Perhaps meant.
- `ui` and `lore` speak of seven decks and half a kilometre in fixed text, though the size of the ship can be set.

## Dead code

Gone: the long duct in `ship/vents`, the second tram car in `ship/tram`, and a dozen constants, fields and imports nobody used. Still there because taking it out would change the dice of a room: a throw for a name in the arcade (`ship/town`).

## Kept from happening again

- `tools/fields.mjs` lists fields that are read and that nobody gives. It finds 17 of 20 of the renaming's mistakes that were tried. It is a part of the check before a push.
- Git runs that check by itself now and stops the push when something is wrong (`tools/hooks/pre-push`).
- The scripts that did the renaming are deleted, on the owner's wish. Names are changed by hand.
