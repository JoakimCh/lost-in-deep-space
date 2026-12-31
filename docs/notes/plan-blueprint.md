# Plan: water, drains, pipes and corridor windows as on the blueprint

Researched on 31 December 2026, on build 350. **Nothing of it is built yet.** Delete this file when it is done, and move what is worth keeping to [ship.md](ship.md) and [building.md](building.md).

**The goal (owner):** the ship matches the blueprint. Where the blueprint is flawed, the blueprint is mended (`src/plan/`), not the ship. One should be able to follow a pipe from a sink to the plant it comes from, and look from a corridor into the rooms beside it.

Read first: [ship.md](ship.md) (how the plan becomes rooms), [building.md](building.md) (dice, `slab`, `geo.hit`), and in `CLAUDE.md` the rules on showing pictures to the owner.

## What works already

More than our older notes said. Do not build it again.

- **Rooms ask for lines.** `NEED` in `src/plan/manifest.js` says what each piece of furniture must be connected to. The planner lays water, drain, coolant, air, fire, power and network from their source to every room that asked (`spreading`, `linesFor` in `src/plan/lines.js`). Furniture without its line is never put in (`supplied`).
- **They are drawn from the plan.** `plumb` in `src/ship/pipes.js` draws the lines under the ceiling, each in its own lane. `branches` leads water, drain and coolant from there along the wall and down to every piece of wall furniture that reported itself with `tap` (`src/ship/raise/kit.js`), and power and network to a socket.
- **Drains exist.** They are sucked back to water treatment through pipes under the ceiling, like the water.
- **Windows from rooms to the corridor exist** (`panes`): asked for in `src/plan/sketch.js`, allowed or refused by `allow`, built in `src/ship/raise/windows.js`, breakable (`src/game/panes.js`), and part of what one sees and hears through.
- **A check exists:** `node tools/fit.mjs 0` (to 4). It must say 0 wrong. It only knows furniture named in `NEED`, so it does not see any of the gaps below.

## What does not match

Counted on the usual ship: 3,025 rooms, 519 of them corridors, 816 other rooms with water, drain or coolant.

| Gap | How much | Where |
|---|---|---|
| **1. A line comes in and nothing uses it.** It ends under the ceiling with a valve | water in 174 of 667 rooms, drain in 249 of 632, coolant in 40 of 99. Most: janitor's closets, laboratories, waste rooms, power distribution | `branches`: `if (!mine.length)` |
| **2. Things with water that never told the plan.** The line is there, the thing stands there, nothing joins them | the sink in the laboratory bench, the troughs of the kitchens, diners, freezers, the aquarium, specimen and water tanks, valve rooms. 40 rooms that are built by a function of their own get no branches at all, tall halls such as the pool not counted | `island` in `lab.js`, `food.js`, `BUILD` in `raise/shell.js` |
| **3. A basin without any line** | the steel basin and bowl in every brig cell. The brig asks for no water | `cell` in `cells.js`, `src/rooms/brig.js` |
| **4. Pipes along the walls on no line at all** | some 7,900 in the corridors (15 in each) and about 3 to 4 in an ordinary room. The dice say how many. Copper only appears where water passes and green only where coolant does, but they are joined to nothing | `wall` in `raise/walls.js`, from `const many` on; `loosePipes` in `raise/corridor.js` |
| **5. Pipes behind torn panels** | two copper pipes in every hole, some 2,300 in the corridors alone. The larger holes also show water or coolant by the kind of room, not by its lines | `torn` in `raise/torn.js`, `kindFor` in `innards.js` |
| **6. Tall rooms are left out** | 33 rooms over more than one deck, 7 of them with water. `planned` is false for them, so their lines are not drawn, and pipes by dice hang there instead | `planned` in `pipes.js`, `overheadPipes` in `raise/overhead.js` |
| **7. Few corridor windows** | 147 windows in 120 rooms of 2,381. See below | `sketch.js` |

**Why there are so few windows.** 323 rooms are of a kind that may have them (`glass` in the room's file).
- In 130 the dice said no.
- In 69 the dice said yes, but no piece of wall towards a corridor was free.
- 124 got their wish, and `allow` left 120 of them.
- Of all 323, whatever the dice said, 95 have no free piece of wall towards their corridor, and in 74 of those the robots' crawlway is in the way. 15 touch no corridor at all.
- `allow` refuses hardly any window: 4 faced a cabin door, 3 had another window opposite.
- Reactor control, all three schools and all three server rooms have none, though their `glass` is .6 to .8.

## The steps

Each can be finished, tested and published by itself. This order gives the most for the least first, and each step makes the next one easier to check.

### Step 1. A check that sees the gaps

Without it nobody knows when the rest is done.

- Give `pipe` and `valve` in `src/ship/fittings.js` a way to say which line they belong to, for example `site.line = 'water'` while a branch is drawn, or a last argument. What belongs to a machine (a tank, a turbine, a gauge board) says `'own'`.
- `tools/fit.mjs` then counts, for every room: pipes that say nothing, lines nothing uses, and things with a tap or a drain that no branch reaches. Print the numbers and let the check fail only on what has been brought to 0, so that they can never rise again.
- Parts of kind `tap` (`site.part(..., 'tap')`) and uses of type `water`, `washer`, `shower` and `spring` mark most places with water. Today all of those with a name stand in rooms that have water.

**Done when** the check prints the numbers of the table above.

### Step 2. Every line has a user, every user a line (gaps 1 to 3)

- **Drains first, they are simple.** A room with a drain and no user gets a floor drain: the pipe comes down the wall and goes into the deck with a collar (`rose`). `grate` in `raise/kit.js` already places the drain cover. Let `rulesFor` in `src/plan/rules.js` ask for it wherever a drain is laid.
- **Water without a user:** a room whose file says `uses: ['water']` must get one thing that uses it. After the furniture is in (`alongWalls`), if no tap was reported, put the first thing that fits into a free place: a sink, or what the room's file names. If there is no space, end in a tap on the wall over the floor drain, as in a real janitor's closet.
- **Coolant without a user:** either the kind of room does not need it (take it out of `uses`), or end it at a small cooler on the wall. Look at the list first: sample stores, switchgear, cold rooms, replicators.
- **Things in the middle of a room:** let builders report them: `site.tap({ need, at: [x, z], top })`. `branches` then goes along the ceiling to that point and straight down, as two thin pipes to the spine of the bench. The laboratory bench is the first user.
- **Rooms built by a function of their own:** call the same `site.tap` for what stands at a wall (`trough`, `galley` in the kitchen), and call `branches` for them too. Now only `furnish` does.
- **The brig** gets `uses: ['water']`, and the cell reports its basin.

**Done when** the check shows 0 unused lines and 0 unreached taps in rooms of one deck.

### Step 3. Wall pipes that mean something (gap 4)

The dice's pipes go. In their place comes what the rooms behind that wall really take.

- `src/ship/sections.js` works out for each corridor what leaves it: for every entry in `PLAN.ends`, which line, which wall, how many metres along, and the name of the room behind. It already does the same from the room's side (`room.inputs`).
- At such a place a pipe comes down from its lane to a **shut-off valve** at the height of a hand, with a small plate that names the room, and goes through the wall. A real ship has exactly that. Neighbours within a metre or two share a bracket.
- Rooms without water get no wall pipes. Their conduit for power and network is there already.
- What may stay: thin grey cable conduits, but fewer, and only between two junction boxes or sockets.
- `loosePipes` goes.
- Sign boards, posters and street things look for free wall (`along`, `hung`, `slots`): the new valves must be in those lists.

**Show the owner before publishing:** the corridors change a lot. Same places, BEFORE and AFTER on the picture. If they look too bare, more valves and conduits, not random pipes.

### Step 4. Behind torn panels (gap 5)

- `torn` and `innards` get the lines of the two rooms on either side of the wall. Water and coolant only show where one of them has it. Otherwise cables, wool or bare ribs.
- Cables are always right: power and network reach every room.

### Step 5. More windows to the corridor (gap 7)

- **Let the crawlway make way.** `serviceWalls` in `src/plan/crawl.js` picks for each straight corridor the side with the fewest rooms behind it. Add the `glass` of those rooms to the cost, so that the robots go behind the other wall. This alone should free up to 74 rooms.
- **What must have a window gets one:** from `glass: .8` on it is no matter of luck.
- **Both sides:** `sketch` only takes the longest free side of a room. If there is a second corridor, let it look at that one too.
- **More kinds:** go through `src/rooms/` with the owner's eye: where would people want to be seen, or watch the corridor? Sickbays, offices, workshops, shops. Never cabins, washrooms, stores of value or the armoury.
- Expect about 230 rooms with 300 windows. More would take away the walls that boards, posters and hoses need.

**Watch out for:**
- **Speed.** Through a window one sees into another loaded room, with its lamps. Measure with `node tools/bench/bench.mjs --ref HEAD` in a corridor that gained several, and tell the owner that a phone has to be tried.
- **The lamps of a room shine into the corridor** through the new windows. That is wanted, but dark stretches must stay dark enough: look at a few.
- The creatures see and come through broken windows (`play.md`).

### Step 6. Tall halls (gap 6)

The hardest and the rarest, so it comes last.

- Lines enter a hall at the height of the corridor beside it, about 2.7 m. Draw them on the wall at that height, on brackets, to whoever uses them. No rods up to a ceiling 8 m above.
- `plumb` and `branches` reckon everything from the ceiling (`lift = roomHeight - LOW`). For tall rooms `lift` is 0 and what hangs becomes a bracket.
- Walkways (`gallery.js`), cranes and screens are in the way at that height: ask `site.keep` and the colliders.
- Then `overheadPipes` loses its random part altogether.

## How to prove it

- `node tools/before-push.mjs` must say All good after every step, `node tools/fit.mjs 0` to `4` before that.
- `node tools/dice.mjs` for phone and computer: a pipe that is only drawn on one of them must throw no dice.
- `node tools/reach.mjs`: a new valve or sink must not shut anything off.
- Pictures with `node tools/bench/survey.mjs --walls` and `scene.mjs --ref HEAD`.
- Rooms will change, and that is allowed. Raise `SAVE` in `src/game/save.js` when the plan itself changes (steps 2 and 5).
- A line in `src/game/news.js` for each step the player can see.

**To count again:** copy `src/` to a place outside the project, let `pipe` in `fittings.js` call `globalThis.LOG?.(new Error().stack)`, build every fourth room with `buildRoom(room, 1, false, 1)`, and sort by the first caller that is not `fittings.js` or `made.js`. A minute for 750 rooms.

## For the owner to decide

The work can start without the answers: what is in brackets is what happens otherwise.

1. **Wall pipes in corridors:** real shut-off valves with a name plate in place of the many random pipes? (Yes, with pictures before it is published.)
2. **How many windows to the corridor?** About twice as many rooms as now, or more? (About twice.)
3. **May he turn the valves?** Shutting off the water of a room could stop a leak there. (Not now: they only stand there.)

## Not part of this

Which lamp hangs on which fuse, fans and dampers in the crawl tunnels, robots with errands, and how well people lived. They stand in [best-of-both.md](best-of-both.md).
