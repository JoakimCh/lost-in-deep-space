# Our own library

`src/lib/` holds what any part of the game may need and what knows nothing about the ship. **Look here before writing a small helper.** The same sum used to be written in ten files, each a little differently, and a mistake mended in one stayed in the others.

## What do I need?

| I want to | Use | From |
|---|---|---|
| keep a number between two others | `clamp(value, low, high)`; without the last two: between 0 and 1 | `numbers.js` |
| keep a number between 0 and 100 (health, power) | `percent(value)` | `numbers.js` |
| go softly from 0 to 1 | `smooth(from, to, value)` | `numbers.js` |
| turn the short way round | `wrap(goal - angle)` | `numbers.js` |
| go once round | `TAU` | `numbers.js` |
| know where an elbow or a knee goes | `elbow(reach, upper, lower)` gives how far along, and how far out | `numbers.js` |
| add, turn or measure places written as `[x, y, z]` | `add`, `sub`, `mul`, `dot`, `cross`, `len`, `unit`, `mix` | `vectors.js` |
| know how far apart two places are, seen from above | `levelDistance(a, b)` | `vectors.js` |
| move something in every picture without making new lists | `Vec3`, `Euler`, `Quat`, `Mat4` | `maths.js` |
| find the nearest room that will do, or the way there | `spread`, then `trail` | `search.js` |
| walk or drive round furniture | `floorOf(loaded)` in `src/game/floors.js`, or a `Floor` of one's own | `floor.js` |
| leave something to chance | see below | `chance.js` |
| let something happen later | `after(act, milliseconds)`, `stop(ticket)` | `clock.js` |
| draw many of the same thing | `crowd(herd, things, put)` with `four` | `geometry.js` |
| put a thing in the world | `Mesh`, `Group` | `things.js` |
| ask what a line meets | `Ray` for meshes, `world.ray` for walls and furniture | `things.js` |
| have a new kind of surface | `renderer.material({...})`, see [renderer.md](renderer.md#our-own-library) | `material.js` |
| paint into a picture, work with a pass or a buffer | `Target`, `Pass`, `Uniform`, `computePass` | `gpu.js` |
| send much to the graphics chip | `Sender`, `carry` | `send.js`, `carry.js` |

## Examples

```js
import { clamp, smooth, wrap } from '../lib/numbers.js'
import * as V from '../lib/vectors.js'

robot.yaw += wrap(goal - robot.yaw) * Math.min(1, dt * 4) // never the long way round
lamp.brightness = 5 * smooth(0, 2, clock.now - lamp.since) // on in two seconds
const ahead = V.add(player.pos, player.dir(), 2) // two metres in front of him
```

The nearest pump room, at most six doors away, and the doors on the way:

```js
import { spread, trail } from '../lib/search.js'

const reached = spread(room, room => neighbours(room), { far: 6, done: room => room.type === 'pump' })
if (reached.found) {
  for (const { by, to } of trail(reached, reached.found.thing.id)) open(by, to)
}
```

`neighbours` is yours: it gives a list of `[what lies beside, what joins the two]`, and every one of them has an `id`.

A way round the furniture:

```js
import { floorOf } from './floors.js'

const way = floorOf(loaded).way(cat.pos, bowl.pos) // the corners to go by, or null
```

## Chance

Nothing uses `Math.random`. The same ship and the same steps give the same journey, on every machine.

| Where | How |
|---|---|
| building a room or planning the ship | `dice`, which one is handed |
| one throw for one place, always the same | `chanceOf('steam', room.seed, i) < .3`, or `numberOf` for a whole number |
| several throws for one place | `diceFor('loot', room.seed)` |
| while playing | `const luck = luckOf('rats')` at the top of the file |

All dice can do `random`, `between(from, to)`, `whole(from, to)`, `chance(odds)`, `pick(list)`, `weighted({ oak: 3, pine: 1 })`, `shuffle(list)` and `swing()`, which goes from -1 to 1. `split()` gives new dice to somebody who goes a way of his own. `apart(() => ...)` is for what throws less often on a phone.

The first word says what the throw is for. Use each word for one thing only, or two things happen together for ever.

## Two traps

- **`vectors.js` makes a new list every time, `maths.js` changes the thing it is called on.** For something done hundreds of times in every picture take the second kind, or the browser has to clean up behind it and the picture stutters. `a.clone()` first if `a` is still needed.
- **`floorOf` keeps the floor with the room.** Do not make a `Floor` in every picture.

## Putting something in

- **When you write a helper, ask who else could use it.** If it knows nothing about the ship and the same sum stands, or soon will, in a second file, it belongs here. Write a line above it that says what it gives back, and add it to the table on this page.
- **The old way goes at the same time.** Search for the places that do it by hand and let them use the new one. Two ways side by side are worse than one bad one.
- Prove that nothing changed: `node tools/same.mjs keep` before and `node tools/same.mjs` after compare the rooms, `node tools/repeat.mjs` plays a journey twice.
- **It must not become a framework.** If a helper needs a long explanation, the plain code was better. Two lines that only look alike may stay two.
- What knows the ship but is used by several files has a place too: `src/ship/shared.js` (round shapes, small furniture parts), `src/ship/palette.js` (colours), `src/ship/names.js` (names), `src/game/items.js` (what he can carry), `src/game/floors.js`.
- What a piece of furniture needs is not here but on `site` and `geo`: see [building.md](building.md).

## What may still come

Ideas from when the library was planned. Each only counts as done when no file does it by hand any more.

| Helper | Instead of |
|---|---|
| Buttons, rows and paragraphs for the menu | 46 buttons and 26 paragraphs built by hand |
| A prop that comes and goes with its room and cleans up after itself | 60 times in and out of the scene |
| Common parts: a cup, a book, legs, a wheel | cups drawn in 6 files, books and pots in 7. This changes how things look, so the owner sees it first, BEFORE and AFTER. Parts must take size, colour and wear, or the ship gets duller |
| The camera taken off in one place | 38 places that do it by hand |

Measured before we began: the code is large because the ship is full of different things. Helpers for everything would make it 3 to 5 % shorter. Clear and safe is the reason for them, not short.

**Left as they are on purpose:** the 380 places that switch `solid` off by hand. They are right, and new furniture in `src/rooms/` does not need it.

**One shader text with switches in it** (`override`, as the other project does it) was looked at and left: what is not used is compiled away anyway, and every further version of the large shader costs an old tablet 3 s at the start.
