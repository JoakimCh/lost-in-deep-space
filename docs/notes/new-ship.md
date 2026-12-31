# The new ship

The ship is 480 x 92 m with seven decks. It replaced one of 8 km with a canyon through the middle in build 318. It is **planned once, as a whole**. The way of planning comes from the owner's other project, `procedural-webgpu-voxel-engine`. The map of it is at `blueprint.html`. `?length=`, `&width=` and `&decks=` after the game's address give another size.

Planning takes about a second on a computer. It is done in a worker (`src/plan/worker.js`) while the graphics are made ready, and the console says how long it took and whether the game had to wait.

## The steps

1. The plan and its map. **Done.**
2. A ship to walk through, with the rooms we have: rooms, doors, stairs, ladders, walkways, lifts, the tram and the map are there. **Done.** Not built: the service doors along the tram tunnel, and walking in it.
3. Pipes, power and damp in the world follow the plan: pipes, cable trays and ducts do (`src/ship/pipes.js`), damp, burst pipes and power cuts too. **Done.**
4. Crawlways, robot bays and charging, with an arm that mends robots. **Done**, but robots have no errands of their own yet.
5. What only our ship has: nests, hideouts, odd rooms, flooded decks. And replicators that slowly make supplies.

## The files

| File in `src/plan/` | |
|---|---|
| `aboard.js` | the zones, and all kinds of room together. The rooms themselves stand in `src/rooms/`: see [new-room.md](new-room.md) |
| `planner.js` | puts it all in place, from the hull inwards. The steps are in the files below |
| `grid.js`, `cells.js` | the squares of the ship: what lies where, and is there space |
| `frame.js` | corridors, the tram, the shafts, and which district lies where |
| `placing.js` | where every room goes: first what the ship cannot do without, then the large ones |
| `ways.js` | doors, airlocks, walkways and ladders. In the end everything can be reached |
| `ranks.js` | who lives where, and what sort of store or shop a room becomes |
| `lines.js` | air, water and power, from the source to whoever uses it |
| `wear.js` | damp, rust, growth, and the lights that went out |
| `power.js` | the electricity, from the reactor to the fuse of each room. `settle` says what still has power after something broke |
| `crawl.js` | the robots' ways inside the walls |
| `air.js` | the air tunnels large enough to get into |
| `draw.js` | paints a deck. Made for the page, the map in the game and the minimap alike. `know` tells it which rooms he has seen |

`node tools/plan.mjs` checks 40 ships of different sizes in twenty seconds.

## What was decided, and why

- **4 m cells, like the old ship** (the other project has 6 m). Our furnished rooms are made for 4 m. Room sizes are given in 4 m cells and stay close to the originals in metres.
- **A crawlway inside one wall of a main corridor** (`src/ship/crawlway.js`). That wall stands 48 cm further in than the other one: 73 cm for the robots, 13 cm of wall, and 2.7 m left to walk in. Of the two sides the planner takes the one with the fewest rooms behind it. A doorway in this wall is a deep recess, and the passage opens into it on both sides: the robot crosses there, and there a crouched person gets in. Pressure doors end it. A first try put the passage in a low white casing in front of the wall; the owner wanted it inside the wall, and that is better. The passage is 1.06 m high, as low as somebody crouching fits. Every robot hatch on the ship, in corridors and in rooms, is one from the plan and opens into a passage; furniture keeps clear of it. More than 48 cm would cover part of the pressure doors and the pipes. `node tools/crawl.mjs [0-4] [low]` measures how much of it a person can get through (98 %).
- **The space above the crawlway is empty**: about 80 cm deep and 2 m high, cut by every doorway. No air mains there for that reason. Ideas are in [IDEAS.md](../IDEAS.md).
- **Side corridors have no crawlway**, just two slim walls and 2.8 m between them. They are dug into deep blocks wherever they reach enough rooms, best of all where they join two corridors. The settings of the other project suit its 6 m cells: on ours they dug almost nothing, and 43 % of the rooms could only be reached through another room.
- **Optional rooms.** `optional` in a room's file is how many cells of floor a ship must have before it carries that room. The page lists what a small ship leaves out. `vital` is the opposite: if there was no space, an ordinary room gives way.
- **`as`** says which of the furnished rooms in `src/ship/rooms.js` a planned room will use. A tailor and a crate store are both a `storage` until somebody makes them their own.
- **Few tiny rooms.** Vents, heating and valves of a district share one plant room. Leftover cells go to the room beside them if a whole side of it can move out; only then do they become closets.
- **Air tunnels to walk in** take the outermost row of a district, two or three decks above each other, joined by ladders. Big fans stand in them and in their fan rooms.
- **Air tunnels to crawl in** run above the ceiling of the corridors, wherever ten rooms or more hang on the same duct. One gets in and out through gratings in the corridor ceiling, each with a ladder folded up under it (`src/ship/loft.js`, `src/game/loft.js`). The plan also has a way in from plant rooms through a fan; that is not built. The duct belongs to the corridor below it, so the doors down there say nothing about what one sees up here: `through` in `world.js` treats it apart. Lamps of the corridor stop at its floor.
- **Robots still come out at doorways.** About half of the cells with a crawlway have a door or a crossing in that wall. There the robot crosses the floor and goes in again.
- **Every pipe and cable runs from a source to somebody who uses it**, along corridors and up the shafts.
- **No burnt rooms unless asked for**, and nothing about people fleeing to the escape pods, which the other project has. Both would hint at what happened.
- **At least one robot bay on every deck**, because crawlways do not go between decks.

## How the plan becomes rooms

| File in `src/ship/` | |
|---|---|
| `sections.js` | turns the plan into the rooms and doors the game knows. Everything else in `src/ship/` is used as it was |
| `variants.js` | what makes a tailor different from a crate store: which things stand at the walls and in the middle, for each kind of room in the plan |
| `crops.js` | what grows in the grow bays: tomatoes, wheat, lemons, herbs, flowers and so on |
| `stairs.js` | the stairwells |
| `pipes.js` | pipes, cable trays and air ducts, drawn from the plan. The plan ends every line in the middle of a cell. Drawn like that, a duct stopped in mid-room and blew downwards: so air for one room alone ends in a grille on the wall, and only ducts that go on to others cross a room. There are no other outlets: no planned duct, no grille (`airInto`). The louvred plates in the walls are the way back, from a room to the corridor, and only sit in walls between the two. Every system has its own lane, and hangs at its own distance under the ceiling of the room it is in. At first all hung at one height, that of the lowest ceiling on the ship, and the ducts came down to 2.42 m |
| `shipmap.js` | the two maps on the corridor walls |
| `gallery.js` | high up in the halls: walkways all the way round, a balcony with a ladder where those do not fit, and the great hall |

- **Noise and sleep are kept apart** by letting rooms trade places at the end (`loud`, `quiet`). Counted over ten ships, a noisy room lay against a quiet one in some 2000 places, now in some 200. What is left mostly has no room of its size to trade with. Weighing it while rooms are being placed gained nothing: by then there is hardly a choice of spot.
- **Lookouts and observation lounges lie with their whole long side at the hull** (`view` in the room's file), as deep as it takes to reach a corridor. Turned the other way the benches faced a wall.
- **What one sees outside is this ship's own hull** (`small` in `farmemory.js`): housings, masts and handrails of a few metres. Nothing larger than a deck or two: a ring 640 m wide, tried earlier, hung over a ship of 90 m like a black wall.
- **No twins side by side.** The planner gives a room the kind whose nearest like is farthest away.
- A doorway on an upper deck of a hall stands in a column of openings in the same stretch of wall (`highDoors` in `raise/walls.js`).
- `node tools/reach.mjs` checks every ninth room; `1` to `8` after it the others. `node tools/dice.mjs` works the same way.

**The tram** runs in a tunnel on the deck below the great halls, with a stop at every crossing (six, 60 m apart). A car stands at every stop as a room of its own, all from the same seed: during a ride he is moved from one to the other behind the shut door, and `game/tram.js` slides the tunnel past the windows. The old one along the Hollow swung out and back; this line is straight, so the whole tunnel is thirteen fixed pieces.

**Power.** `power.js` plans a grid: reactor, main switchboards, a board for each district, junction boxes along the corridors, a fuse for each room. About one room in five starts without power: a worn out or flooded box or board, or a blown fuse. `sections.js` turns that into `room.power` (on, emergency, off), and `mend(ids)` repairs parts of it. **The page and every worker each keep the grid**, so a repair is sent to all of them (`World.mend`), and rooms that look different now are built again. `save.mended` holds what he has mended. Whatever fails stands on a corridor wall where he can get at it: `gridBox` in `rooms.js` looks for the free piece of wall nearest to the planned place (455 of 457 found one, the other two are whole). Lifts, the reactor and the suspension bays always have power.

**Ladders and stairs work as in the other project** (`src/game/climb.js`). The owner wanted to keep that.

- He takes hold of a ladder with the action key, so he can walk past one. Stairs he just walks up.
- Forward carries him along, back turns round, and he can look about freely meanwhile. Either end lets him off by itself.
- The action key or a jump lets go.
- The feet follow a line (`ups` and `downs` of the ladder's use), and the ladder is built from the same line, so the two always agree.
- He climbs through a real hole into a room he could see all along: the deck above or below is already loaded.

## What a walk through the other project showed

Seen on 30 December 2026, in its build 41. Worth taking over, best first:

- **Walkways round every tall hall**, on each deck. One walks round the cryo hall or the engines and looks down into them. This is what makes that ship feel large. **Done** (`around` in `gallery.js`), except where a crane, a screen or a window as high as the hall is in the way.
- **Corridors that show where one is:** dark plates by the engines, concrete by the holds, white tiles by the wards, papered walls and floorboards among the homes. The door frame wears the colour of what lies behind it. **Done** (`WAYS` in `walls.js`).
- **Boards over the corridor with distances** (CRYO HALL 72 M), painted strips on the floor to the sickbay and the labs, and the name and place code over every door. **Done:** the boards (`landmarks` in `sections.js`) and the names. Not the strips.
- **The robot bay:** a row of charging docks, shelves of spare parts, and an arm on a rail under the ceiling that welds the robot on the stand. The same rail over an operating table is a surgeon.
- **An aquarium that leaks:** a jet from each hole, stronger the deeper it sits, until the water stands at the lowest hole. **Done** (`leaks` in `src/game/shards.js`, `aqua` in `lib.js`).
- **Lifts whose car really moves** through a shaft one can look into. The tram one can walk behind.
- **Kiosks in the great hall**, each with its own goods and one lamp over the counter.
- **Name plates beside the cabins**, with the family's name and first names.

Not taken over: the counted days on the walls and the notes about running to the pods (they hint at what happened), and one lamp in the middle of every room.

## Not planned yet

Signs, what hangs on the walls, painted lines on the floor and locked doors. The other project has all of them. Water on the lowest decks is ours to add.

## What came after the plan

The planner knows nothing of what happened later. `src/ship/later.js` adds that, once, right after the plan is cut into rooms, on the page and in every worker alike:

- **Nests:** about eight, in the foulest sections, never beside one another or in the sections round a bay he can wake up in. The room and those beside it turn foul.
- **Hideouts:** a closet whose door became a crawl hatch. About one section in seven. Not in the thick wall of a main corridor: a hatch does not fit there.
- **Odd rooms:** a plant room with a hatch behind the pipes, that leads on to one or two rooms nobody planned (`src/ship/odd.js`). A few sit behind an ordinary door. Rarer than on the old ship: there are about ten kinds, and met too often they stop being odd.
- **Dead doors:** rooms that lost their power with something still in them.
- **Diaries:** five pages by one person, spread over a section.

It only takes rooms with a single door, that the ship has many of, and that no robot hatch leads into. Rooms keep their number and place.

What `later.js` changes is on no blueprint, on purpose. Everything else is built exactly as drawn: `tools/ways.mjs` compares the two, door by door. When something drawn cannot be built, mend the planner. So halls without a walkway are marked `bare` in their file and get no doors up there, and the tram tunnel, which nobody can walk in, has no service doors.
