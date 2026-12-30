# The new ship

The 8 km ship will be replaced by one of 480 x 92 m and seven decks that is **planned once, as a whole**. The way of planning comes from the owner's other project, `procedural-webgpu-voxel-engine`. The game does not use it yet. It can be seen at `blueprint.html`.

## The steps

1. The plan and its map. **Done.**
2. A ship to walk through, with the rooms we have. The Hollow goes, `SAVE` is raised.
3. Pipes, power and damp in the world follow the plan.
4. Crawlways, robot bays and charging. Robots may mend each other there.
5. What only our ship has: nests, hideouts, odd rooms, flooded decks. And replicators that slowly make supplies.

## The files

| File in `src/plan/` | |
|---|---|
| `aboard.js` | every kind of room: size, how many, where it likes to be, what it needs. New rooms go here |
| `planner.js` | puts it all in place, from the hull inwards, and works out pipes, damp and decay |
| `power.js` | the electricity, from the reactor to the fuse of each room. `settle` says what still has power after something broke |
| `crawl.js` | the robots' ways inside the walls |
| `air.js` | the air tunnels large enough to get into |
| `draw.js` | paints a deck. Made for the page, the map in the game and the minimap alike. `know` tells it which rooms he has seen |

`node tools/plan.mjs` checks 40 ships of different sizes in twenty seconds.

## What was decided, and why

- **4 m cells, like the old ship** (the other project has 6 m). Our furnished rooms are made for 4 m. Room sizes are given in 4 m cells and stay close to the originals in metres.
- **A crawlway on one side of a corridor.** The thick wall takes 1.25 m: 25 cm behind, 75 cm for the robots, 25 cm of panel. About 2.5 m is left to walk in; on both sides it would have been 1.5 m. Of the two sides the planner takes the one with the fewest rooms behind it, and a room that touches two corridors puts its door in the thin wall.
- **Side corridors have no crawlway**, just two slim walls and 2.8 m between them. They are dug into deep blocks wherever they reach enough rooms, best of all where they join two corridors. The settings of the other project suit its 6 m cells: on ours they dug almost nothing, and 43 % of the rooms could only be reached through another room.
- **Optional rooms.** `optional` in `aboard.js` is how many cells of floor a ship must have before it carries that room. The page lists what a small ship leaves out. `vital` is the opposite: if there was no space, an ordinary room gives way.
- **`as`** says which of the furnished rooms in `src/ship/rooms.js` a planned room will use. A tailor and a crate store are both a `storage` until somebody makes them their own.
- **Few tiny rooms.** Vents, heating and valves of a district share one plant room. Leftover cells go to the room beside them if a whole side of it can move out; only then do they become closets.
- **Air tunnels to walk in** take the outermost row of a district, two or three decks above each other, joined by ladders. Big fans stand in them and in their fan rooms.
- **Air tunnels to crawl in** run above the ceiling of the corridors, wherever ten rooms or more hang on the same duct. One gets in through a fan in a plant room, an air plant or a fan room, and drops out through grilles in the ceiling. A duct nobody could get into is left out.
- **Robots still come out at doorways.** About half of the cells with a crawlway have a door or a crossing in that wall. There the robot crosses the floor and goes in again.
- **Every pipe and cable runs from a source to somebody who uses it**, along corridors and up the shafts.
- **No burnt rooms unless asked for**, and nothing about people fleeing to the escape pods, which the other project has. Both would hint at what happened.
- **At least one robot bay on every deck**, because crawlways do not go between decks.

## For step 2

**Ladders and stairs work as in the other project** (`js/climb.js` and `PATHS` in `js/deck.js` there). The owner wants to keep that.

- He takes hold of a ladder with the action key, so he can walk past one. Stairs he just walks into.
- Forward carries him along, back turns round, and he can look about freely meanwhile. Either end lets him off by itself.
- The action key or a jump lets go. He drops a little to the side, onto the deck below.
- The feet follow a line, and the ladder is built from the same line, so the two always agree.
- He climbs through a real hole into a room he could see all along: the deck above or below is already loaded.

In the old ship he climbs by looking up or down and walking, inside a ladder room of its own.

## Not planned yet

Signs, what hangs on the walls, painted lines on the floor and locked doors. The other project has all of them. Water on the lowest decks is ours to add.
