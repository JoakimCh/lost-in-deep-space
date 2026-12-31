# Evaluation of the source, file by file

Every file in `src/` was read on 30 and 31 December 2026 and has a note here at the same path: `src/ship/rooms.js` → `ship/rooms.md`. A note says what the file does, which bugs and wrong names it had, what is dead or written twice, and gives scores from 1 to 10.

What was found was then put right. Each note that changed has a part **Corrected on 31 December 2026**. The text above that part still tells how the file was, on purpose: it says why something was changed. The line numbers in a note are the old ones.

How the game hangs together is told in [docs/notes/README.md](../docs/notes/README.md). This page is about the state of the code.

## In short

| | Files | Correct | Clear | Names | Structure | Overall |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `rooms/` | 68 | 9.9 | 8.9 | 8.7 | 8.9 | 8.9 |
| `lib/` | 13 | 9.2 | 8.5 | 8.0 | 8.9 | 8.4 |
| `render/` | 17 | 9.2 | 7.5 | 7.8 | 7.9 | 8.1 |
| `plan/` | 24 | 9.0 | 7.8 | 7.9 | 8.2 | 8.0 |
| `blueprint/` | 2 | 9.0 | 7.5 | 8.0 | 7.0 | 8.0 |
| `game/` | 117 | 8.9 | 7.7 | 7.8 | 7.7 | 7.9 |
| `ship/` | 175 | 8.8 | 8.0 | 7.9 | 7.6 | 7.9 |

The scores are for the code as it is now. For names they were raised by a rule (two or three points where most of the wrong names were corrected), not by reading the file again. Files that were cut out of a larger one got their scores when they were made.

- **The design is sound.** One plan of the ship, read by world, map and signs. Chance by name, a clock of its own, rooms that say themselves what they are like. No file is a mess.
- **The automatic renaming had broken about 25 things,** because a field was written under one name and read under another. JavaScript says nothing about that. Picking anything up stopped the game, and so did the first sound, a hole in a fish tank and a telescope.
- **It had also made wrong names out of short ones.** `n` was taken for a normal, `c` for a corner, `R` for the renderer, `d` for a distance. About 1,900 were corrected. The rooms of the ship come out the same to the last number, so none of that changed what is built.
- **The very long files are cut** and what was written several times is in the library. A few long functions are left: see below.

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

## The list of open things, closed on 31 December 2026

| Was open | Now |
|---|---|
| `height` meant two things | A room of the plan has a `depth` along z. `height` is always upwards |
| `ship/rooms` with 3,600 lines | The order of the steps, and a file for each step in [ship/raise/](ship/raise/). 674 rooms compared, all the same |
| `plan/planner` with 1,440 lines | The order of the steps, and eight files beside it. The plan is the same to the last number |
| `game/game` with 3,100 lines | Some 770, and fourteen files by subject. `update` calls its parts by name |
| `game/world` with five subjects | Some 590 lines, and a file for each subject |
| `ship/props`, imported by sixty files | Only the table. Furniture, controls, cloth and the rest are files of their own |
| The same thing written several times | In the library: [numbers](lib/numbers.md), [vectors](lib/vectors.md), [search](lib/search.md), [floor](lib/floor.md). What is there and when to add to it: [docs/notes/library.md](../docs/notes/library.md) |
| Rooms named in lists outside `src/rooms/` | A room says in its own file what never happens in it |
| Three tables of what he can carry | One: [game/items.md](game/items.md) |
| Fixed texts about the size and places of the ship | Put right in `ui`, `lore`, `post`, `lives` and `books` |

## Still open

1. **Three long functions:** `furnish` in `ship/raise/furnish` (600 lines), `useOf` in `game/using` (460), and `begin` in `ship/raise/begin` (400). They read from top to bottom, but each does more than one thing.
2. **Footprints** are written twice, in `game/prints` and `game/tracks`. Left on purpose: one lays the trail of somebody else in rooms he has not seen yet, the other follows his own wet boots, and they are drawn in different ways.
3. **`ship/pods`:** every other pod is always open and dark. The choice is worked out, but cannot come out otherwise. Perhaps meant: the owner decides.
4. **Short names:** some two hundred are left, listed in `tools/short-names.txt`. The list may only get shorter.

## Dead code

Gone: the long duct in `ship/vents`, the second tram car in `ship/tram`, and a dozen constants, fields and imports nobody used. Still there because taking it out would change the dice of a room: a throw for a name in the arcade (`ship/town`).

## Kept from happening again

- `tools/fields.mjs` lists fields that are read and that nobody gives. It finds 17 of 20 of the renaming's mistakes that were tried. It is a part of the check before a push.
- Git runs that check by itself now and stops the push when something is wrong (`tools/hooks/pre-push`).
- The scripts that did the renaming are deleted, on the owner's wish. Names are changed by hand.
