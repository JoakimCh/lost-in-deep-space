# How the ship is laid out

This is the ship the game has today. The one that will replace it is in [new-ship.md](new-ship.md).

`src/ship/plan.js` decides what each part is, `src/ship/layout.js` places rooms and doors. The larger picture is in [DESIGN.md](../DESIGN.md).

## Rooms and doors

- Everything here is worked out from the position alone, so any section can be made by itself and still fit its neighbours.
- **Some rooms are never a way through** (`ENDS`): freezers, washrooms, closets, armouries, cells and the like. A freezer has one door, to a kitchen. Where that cannot be, it becomes a store room.
- A door to the next section leads to a cell outside this one. Check for that before looking it up in `L.grid`.
- **Windows between rooms** are in `L.panes`, never in `L.doors`, because nobody walks or hears through them.
- **Hatches, dead doors and hideouts** (`secrets`) have dice of their own, so they never move a wall.
- Rooms that belong nowhere are placed by `oddities`, behind hatches, each step in stranger than the last.

## Where the player wakes

- `STARTS` in `plan.js` lists eight suspension bays. The first life always begins in the first, and never two lives in a row in the same.
- Each has a way out, an armoury and a crowbar in the next section, and no dangerous creatures nearby (`nearStart`).
- Only the player's own bay (`BAY`) has power in its pods.

## Water

- Water lies only in the bilges, the lowest decks (`bilgeTop`, `levelAt`), and is climbed down into. The rows along the Hollow are dry.
- Watertight doors close off every section there. A lamp shows what is behind. Opening one evens out the two sides, and a pump drains everything that is joined.
- The deepest water (`DEEP`, 2.3 m) nearly reaches the top of the doors, so they must be dived through while every room keeps some air.

## Lifts and trams

Both work by a trick: **the player is moved to another place while the door is shut.** So the cab must look exactly the same everywhere. All of its dice come from the shaft or the line, never from the deck.

- **Lifts:** one shaft in every sixth section along the Hollow, from deck 0 to 59 (`liftAt`).
- **Trams:** a stop in every fourth section and on every fifth deck, one deck below the footbridges (`isStation`).
- The tram car never moves. `src/game/tram.js` moves the scenery, two passing lamps and the point the view is painted from.
- The car's two lines of light are reflected in its windows by `GLASS` in `src/game/tram.js`. If `line` in `src/ship/tram.js` moves, change both.
- The car is 2.6 m wide inside (owner's decision: 3.7 m felt empty).

## Air tunnels

`ductAt` decides where they run: two to four decks, connected by ladders. Each deck is either high enough to walk in or only to crawl in. The owner wants both. Fans count as doors of the kind `fan`. A dead fan stands still and can be passed.

## Windows and airlocks

- Windows in the hull come from the blueprint (`src/plan/windows.js`, `room.ports`): most rooms along the hull and every corridor that ends there, on all four sides. Without: shafts, locks, cold and small wet rooms, stores of value, and machine halls. Long halls with windows are `observation`. The plan also gives each window its style and width, by what the room is for and whose district it is in; `src/ship/viewports.js` builds the styles.
- `room.out` says which way one looks. `z0` and `z1` are painted as half a sphere, with what sticks out of the hull. `all` (bow, stern, corner rooms) is the whole sphere, painted from far outside so that no hull is in it.
- About one hull section in four has an airlock (`room.lock`). `src/game/outside.js` opens it in two steps, which it takes back after 14 seconds, and then shows the player drifting outside. That view replaces the ship completely while it lasts.
- The hull near the lock is real geometry (`src/ship/hull.js`). Everything further away is painted, see [renderer.md](renderer.md#the-hollow-and-space).
