# How the ship is laid out

How the ship is planned stands in [new-ship.md](new-ship.md), the larger picture in [DESIGN.md](../DESIGN.md). This page is about what the plan is made into.

## Rooms and doors

- A door to the next section leads to a cell outside this one. Ask `roomAt`.
- **Windows between rooms** are in the `panes` of a section's layout, never in its `doors`, because nobody walks or hears through them.
- **Hatches, dead doors and hideouts** (`later.js`) have dice of their own, so they never move a wall.
- Rooms that belong nowhere are placed by `later.js`, behind hatches, each step in stranger than the last.

## Where the player wakes

- The plan places the suspension bays (`bays` in `sections.js`). The first life always begins in the first, and never two lives in a row in the same.
- Each has a way out, an armoury and a crowbar not far away, and no dangerous creatures nearby (`nearStart`).
- Only the player's own bay (`BAY`) has power in its pods.

## Water

- Water lies only at the bow end of the lowest deck, behind watertight doors, and is climbed down into (`src/plan/basin.js`). A lamp at each door shows what is behind.
- The pump stands one deck up and drains all of it. It needs a gasket and power in its room.
- The water (2.3 m) nearly reaches the top of the doors, so they must be dived through while every room keeps some air.

## Lifts and trams

Both work by a trick: **the player is moved to another place while the door is shut.** So the cab must look exactly the same everywhere. All of its dice come from the shaft or the line, never from the deck.

- **Lifts** stop where the plan has a door (`liftOn`). A stuck one goes nowhere.
- **The tram** has a stop at every crossing, on the deck below the great halls.
- The tram car never moves. `src/game/tram.js` moves the scenery, two passing lamps and the point the view is painted from.
- The car's two lines of light are reflected in its windows by `GLASS` in `src/game/tram.js`. If `line` in `src/ship/tram.js` moves, change both.
- The car is 2.6 m wide inside (owner's decision: 3.7 m felt empty).

## Air tunnels

The plan decides where they run. Each is either high enough to walk in or only to crawl in. The owner wants both. Fans count as doors of the kind `fan`. A dead fan stands still and can be passed.

## Windows and airlocks

- Windows in the hull come from the blueprint (`src/plan/windows.js`, `room.ports`): most rooms along the hull and every corridor that ends there, on all four sides. Without: shafts, locks, cold and small wet rooms, stores of value, and machine halls. Long halls with windows are `observation`. The plan also gives each window its style and width, by what the room is for and whose district it is in; `src/ship/viewports.js` builds the styles.
- `room.out` says which way one looks. `z0` and `z1` are painted as half a sphere, with what sticks out of the hull. `all` (bow, stern, corner rooms) is the whole sphere, painted from far outside so that no hull is in it.
- About one hull section in four has an airlock (`room.lock`). `src/game/outside.js` opens it in two steps, which it takes back after 14 seconds, and then shows the player drifting outside. That view replaces the ship completely while it lasts.
- The hull near the lock is real geometry (`src/ship/hull.js`). Everything further away is painted, see [renderer.md](renderer.md#outer-space).
