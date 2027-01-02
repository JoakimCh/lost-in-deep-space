# The ship

The ship is 480 x 92 m with seven decks, about 3,000 rooms on the usual one, and **planned once, as a whole**. World, map and signs only read that plan. The way of planning comes from the owner's other project, `procedural-webgpu-voxel-engine`. The map of the ship is at `blueprint.html`. `?length=`, `&width=` and `&decks=` after the game's address give another size.

Planning takes about a second on a computer. It is done in a worker (`src/plan/worker.js`) while the graphics are made ready, and the console says how long it took and whether the game had to wait.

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
| `wear.js` | damp, rust, growth, how much each room was used, and the lights that went out |
| `power.js` | the electricity, from the reactor to the fuse of each room. `settle` says what still has power after something broke |
| `crawl.js` | the robots' ways inside the walls |
| `air.js` | the air tunnels large enough to get into |
| `draw.js` | paints a deck. Made for the page, the map in the game and the minimap alike. `know` tells it which rooms he has seen |

`node tools/plan.mjs` checks 40 ships of different sizes in twenty seconds.

## What was decided, and why

- **4 m cells.** Our furnished rooms are made for 4 m. Room sizes are given in 4 m cells and stay close to the originals in metres.
- **A crawlway inside one wall of a main corridor** (`src/ship/crawlway.js`). That wall stands 48 cm further in than the other one: 73 cm for the robots, 13 cm of wall, and 2.7 m left to walk in. Of the two sides the planner takes the one with the fewest rooms behind it. A doorway in this wall is a deep recess, and the passage opens into it on both sides: the robot crosses there, and there a crouched person gets in. Pressure doors end it. A first try put the passage in a low white casing in front of the wall; the owner wanted it inside the wall, and that is better. The passage is 1.06 m high, as low as somebody crouching fits. Every robot hatch on the ship, in corridors and in rooms, is one from the plan and opens into a passage; furniture keeps clear of it. More than 48 cm would cover part of the pressure doors and the pipes. `node tools/crawl.mjs [0-4] [low]` measures how much of it a person can get through (98 %).
- **The space above the crawlway is empty**: about 80 cm deep and 2 m high, cut by every doorway. No air mains there for that reason. Ideas are in [IDEAS.md](../IDEAS.md).
- **Side corridors have no crawlway**, just two slim walls and 2.8 m between them. They are dug into deep blocks wherever they reach enough rooms, best of all where they join two corridors. With fewer of them 43 % of the rooms could only be reached through another room.
- **Optional rooms.** `optional` in a room's file is how many cells of floor a ship must have before it carries that room. The page lists what a small ship leaves out. `vital` is the opposite: if there was no space, an ordinary room gives way.
- **`as`** says which of the furnished kinds a planned room will use. A tailor and a crate store are both a `storage` until somebody makes them their own.
- **Few tiny rooms.** Vents, heating and valves of a district share one plant room. Leftover cells go to the room beside them if a whole side of it can move out; only then do they become closets.
- **Air tunnels to walk in** take the outermost row of a district, two or three decks above each other, joined by ladders. Big fans stand in them and in their fan rooms.
- **Air tunnels to crawl in** run above the ceiling of the corridors, wherever ten rooms or more hang on the same duct. One gets in and out through gratings in the corridor ceiling, each with a ladder folded up under it (`src/ship/loft.js`, `src/game/loft.js`). The plan also has a way in from plant rooms through a fan; that is not built. The duct belongs to the corridor below it, so the doors down there say nothing about what one sees up here: `through` in `world.js` treats it apart. Lamps of the corridor stop at its floor.
- **Robots still come out at doorways.** About half of the cells with a crawlway have a door or a crossing in that wall. There the robot crosses the floor and goes in again.
- **Every pipe and cable runs from a source to somebody who uses it**, along corridors and up the shafts.
- **No burnt rooms unless asked for**, and nothing about people fleeing to the escape pods: both would hint at what happened.
- **At least one robot bay on every deck**, because crawlways do not go between decks.

## How the plan becomes rooms

| File in `src/ship/` | |
|---|---|
| `sections.js` | turns the plan into the rooms and doors the game knows |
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

## Rooms and doors

- A door to the next section leads to a cell outside this one. Ask `roomAt`.
- **Windows between rooms** are in the `panes` of a section's layout, never in its `doors`, because nobody walks or hears through them.
- **Hatches, dead doors and hideouts** (`later.js`) have dice of their own, so they never move a wall.
- Rooms that belong nowhere are placed by `later.js`, behind hatches, each step in stranger than the last.
- What hangs together over several decks (halls, wells) is one room with a `height`; `depth` is always along z.

## Where the player wakes

- The plan places the suspension bays (`bays` in `sections.js`). The first life always begins in the first, and never two lives in a row in the same.
- Each has a way out, an armoury and a crowbar not far away, and no dangerous creatures nearby (`nearStart`).
- Only the player's own bay (`BAY`) has power in its pods.

## Water

- Water lies only at the bow end of the lowest deck, behind watertight doors, and is climbed down into (`src/plan/basin.js`). A lamp at each door shows what is behind.
- The pump stands one deck up and drains all of it. It needs a gasket and power in its room.
- The water (2.3 m) nearly reaches the top of the doors, so they must be dived through while every room keeps some air.

## Power

`power.js` plans a grid: reactor, main switchboards, a board for each district, junction boxes along the corridors, a fuse for each room. About one room in five starts without power: a worn out or flooded box or board, or a blown fuse. `sections.js` turns that into `room.power` (on, emergency, off), and `mend(ids)` repairs parts of it. **The page and every worker each keep the grid**, so a repair is sent to all of them (`World.mend`), and rooms that look different now are built again. `save.mended` holds what he has mended. Whatever fails stands on a corridor wall where he can get at it: `gridBox` in `src/ship/raise/kit.js` looks for the free piece of wall nearest to the planned place (455 of 457 found one, the other two are whole). Lifts, the reactor and the suspension bays always have power.

## Lifts and the tram

Both work by a trick: **he is moved to another place while the door is shut.** So the cab must look exactly the same everywhere. All of its dice come from the shaft or the line, never from the deck.

- **Lifts** stop where the plan has a door (`liftOn`). A stuck one goes nowhere.
- **The tram** has a stop at every crossing (six, 60 m apart), on the deck below the great halls. A car stands at every stop as a room of its own, all from the same seed.
- The car never moves. `src/game/tram.js` slides the tunnel (thirteen fixed pieces), two passing lamps and the point the view is painted from. Nobody can walk in the tunnel, so it has no service doors.
- The car's two lines of light are reflected in its windows by `GLASS` in `src/game/tram.js`. If `line` in `src/ship/tram.js` moves, change both.
- The car is 2.6 m wide inside (owner's decision: 3.7 m felt empty).

## Ladders and stairs

As in the other project (`src/game/climb.js`). The owner wanted to keep that.

- He takes hold of a ladder with the action key, so he can walk past one. Stairs he just walks up.
- Forward carries him along, back turns round, and he can look about freely meanwhile. Either end lets him off by itself.
- The action key or a jump lets go.
- The feet follow a line (`ups` and `downs` of the ladder's use), and the ladder is built from the same line, so the two always agree.
- He climbs through a real hole into a room he could see all along: the deck above or below is already loaded.

## Windows and airlocks

- Windows in the hull come from the blueprint (`src/plan/sketch.js`, `room.ports`): most rooms along the hull and every corridor that ends there, on all four sides. Without: shafts, locks, cold and small wet rooms, stores of value, and machine halls. Long halls with windows are `observation`. The plan also gives each window its style and width, by what the room is for and whose district it is in; `src/ship/viewports.js` builds the styles.
- `room.out` says which way one looks. `z0` and `z1` are painted as half a sphere, with what sticks out of the hull. `all` (bow, stern, corner rooms) is the whole sphere, painted from far outside so that no hull is in it.
- About one hull section in four has an airlock (`room.lock`). `src/game/outside.js` opens it in two steps, which it takes back after 14 seconds, and then shows the player drifting outside. That view replaces the ship completely while it lasts.
- The hull near the lock is real geometry (`src/ship/hull.js`). Everything further away is painted, see [renderer.md](renderer.md#outer-space).

## What the plan does not know

The planner knows nothing of what happened later. `src/ship/later.js` adds that, once, right after the plan is cut into rooms, on the page and in every worker alike:

- **Nests:** about eight, in the foulest sections, never beside one another or in the sections round a bay he can wake up in. The room and those beside it turn foul.
- **Hideouts:** a closet whose door became a crawl hatch. About one section in seven. Not in the thick wall of a main corridor: a hatch does not fit there.
- **Odd rooms:** a plant room with a hatch behind the pipes, that leads on to one or two rooms nobody planned (`src/ship/odd.js`). A few sit behind an ordinary door. There are about ten kinds, and met too often they stop being odd.
- **Dead doors:** rooms that lost their power with something still in them.
- **Diaries:** five pages by one person, spread over a section.

It only takes rooms with a single door, that the ship has many of, and that no robot hatch leads into. Rooms keep their number and place.

What `later.js` changes is on no blueprint, on purpose. Everything else is built exactly as drawn: `tools/ways.mjs` compares the two, door by door. When something drawn cannot be built, mend the planner. So halls without a walkway are marked `bare` in their file and get no doors up there, and the tram tunnel, which nobody can walk in, has no service doors.

## Not built yet

What is still to come from the other project stands in [best-of-both.md](best-of-both.md). From our own plan: robots with errands of their own, the way into the crawl tunnels from a plant room through a fan, and locked doors.
