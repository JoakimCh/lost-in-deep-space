# A new kind of room

One file, and its name in one list. The planner then finds a place for it on the ship, lays water and power to it, puts up the sign, and it shows on the map and the blueprint. Doors, walls, moss, dirt, lamps, wear, robots and loose things come by themselves.

## In five minutes

1. Copy the file of a room that comes near, in `src/rooms/`, and give it a new name: `src/rooms/teahouse.js`.
2. Change what it says. Everything you leave out has a sensible default.
3. Add the name to `src/rooms/index.js`: one line with `import`, and one word in the list.
4. `node tools/rooms.mjs teahouse` says in plain words what is wrong, and where the room lies on the ship.
5. `node tools/serve.mjs`, and open the page with `?test`. Choose the room in the test panel to be taken there.

A small one that works:

```js
// Where one went to sit down for a quarter of an hour.
export default {
  sign: 'TEA HOUSE', group: 'food', letter: 'i', notes: 'food',
  enter: 'It still smells of tea, or you want it to.',
  plan: { zone: 'living', size: [3, 2], once: 1, optional: 3000, wood: 1, uses: ['water'] },
  floor: 'TILE', walls: 'PANEL', lamps: ['warm'],
  wall: { galley: 2, mugs: 2, sofa: 2, eggs: 1, sink: 1 },
  centre: { table: 1 },
  loot: { can: 2, note: 2 }
}
```

`src/rooms/pottery.js` is a complete one, with furniture of its own.

**Only a variation of a room there is?** Then it needs no file. A dentist is a sickbay with other things in it: one line under `sorts` in `medbay.js`. A bakery is one line under `kinds` of the shop in `storage.js`: `sorts` are rooms the planner counts by themselves, `kinds` are what one such place may turn out to be.

## What a file can say

| | |
|---|---|
| **`sign`** | the words over the door |
| **`group`** | its colour on the map: `live`, `food`, `tech`, `med`, `store`, `guard`, `view`, `odd` |
| **`plan`** | what the planner must know. See below |
| **`floor`, `walls`** | a material from the list `MATERIAL` in `src/ship/geo.js`: `TILE`, `PANEL`, `STEEL`, `TREAD`, `GRATE`, `CARPET` … |
| **`lamps`** | `warm`, `cold`, `green`, `red`, `sodium`. One is drawn for each lamp; named twice, twice as often |
| **`wall`, `centre`** | what stands along the walls and in the middle, and how often next to the others |
| `never` | what does not happen here, a list: `nest` (of the brood), `walkers`, `cats`, `rats up` (on shelves), `sensors` (lamps that come on for him), `pipes` (under the ceiling), `outlets` (of air), `leaks`, `tour` (the walk behind the menu goes round it), `two colours` (paint on the walls), `spills` (dirt over the threshold), `lent` (things from next door), `rules` (no first aid box and the like), `checked` (whether everything in it can be reached) |
| `rattles`, `crumbs` | the floor is loose underfoot; cockroaches like it |
| `ring` | high up, the walkway goes all the way round |
| `rank` | how worthy of a place on the signs in the corridor: 0 first |
| `letter` | its letter on the map in a terminal |
| `enter` | what he thinks when he comes in for the first time |
| `notes` | whose loose notes lie here: `home`, `food`, `grow`, `work`, `store`, `think`, `care`, `view`, `town` |
| `loot` | what may be found, and how often |
| `light` | `work`: nearly all lamps were put in. `rest`: often half, or a single one |
| `door` | `wood` or `shell`. Otherwise metal |
| `lining` | how the walls may be covered: `papered`, `boards`, `moulded`, `slats`, `panelled`, `tiled`, `metal` |
| `windows`, `highWindows`, `bays` | windows on space: `none` or `few`; also in a tall hall; the large ones for places where people sit |
| `hurts`, `burns`, `drain` | people get hurt here (first aid box), it burns easily (extinguisher), the floor gets wet (drain) |
| `behind` | what shows behind a torn wall: `tech`, `plant`, `wet`, `store`, or six chances (`innards.js`) |
| `moss` | where moss comes from: `wet`, `store`, `hall`, or six chances (`moss.js`) |
| `lush`, `steam`, `steamLeft` | more or less growth than elsewhere; how likely steam pipes are; how many still have steam in them |
| `posters` | how often a stretch of wall has one, and which (`posters.js`) |
| `screens` | what the wall screens show (`screens.js`) |
| `robots`, `rail` | how likely a robot hatch is; whether the arm on the ceiling rail may be here |
| `toy`, `tapes`, `seeds`, `bobble`, `crowbar`, `tracker` | small finds that may lie here |
| `stack` | how many boxes high they stack here, where three is too many |
| `sight`, `camera`, `worth`, `cosy` | how much the walk behind the menu likes it; seen on the cameras of the terminals; worth a sign in the corridor; he dries and warms up here |
| `common`, `pages` | may become a hideout; which page of somebody's diary can lie here (0 cabin, 1 work, 2 meals, 3 company, 4 alone) |

### `plan`

Sizes are in cells of 4 x 4 m.

| | |
|---|---|
| **`zone`** | `command`, `living`, `medical`, `life`, `engineering`, `cargo` |
| **`size`** | `[along, deep]`, either way round |
| **how many** | one of: `once: 1`, one on the ship. `per: 300`, one for every 300 people. `every: 260`, one for so many cells of each district (`but`: not in this zone). `fill: 2`, takes what is left over, a higher number more often, but no more than one for `most` people |
| `level` | at least one on every deck |
| `vital` | no ship is without it, however small. Another room gives way |
| `optional` | a ship with fewer cells of floor does without. The usual ship has about 14,000 |
| `name` | what the blueprint calls it, if not the name of the file |
| `tall` | how many decks high. `bare`: without a walkway round it |
| `likes` | `atrium`, `window`, `inner`, `stern`, `bow`, `stack` (above its like), or a room to be next to |
| `hull`, `view`, `front` | needs an outer wall; its long side lies along it; so many cells must lie along a corridor |
| `with`, `inside`, `open` | rooms that come with it; opens only onto the room it belongs to; without a door between |
| `uses`, `feeds` | lines it needs besides air, power and network: `water`, `coolant`; the line it is the source of |
| `damp`, `light`, `wood`, `fire` | how wet it is by its own doing, 0 to 1; grows things; rots; may burn |
| `glass`, `dry`, `splash` | how likely a window onto the corridor is; no sprinklers; something may splash (eye wash) |
| `loud`, `quiet` | makes noise; needs peace. Rooms with `beds` count as quiet. The planner keeps the two apart |
| `never` | what the planner keeps away from it, a list: `panes` (no windows of any kind), `hatches` (for robots), `robots` (they seldom come), `water` (must not lie in the flooded end) |
| `busy` | how much it was used, 0 to 1: so worn it is by hands and feet. Left out, it goes by `group` (`BUSY` in `src/rooms/index.js`) |
| `work`, `crew`, `food` | robots have something to do here; the crew has a hatch here; draws the brood |
| `street` | what a corridor beside it takes after in the living quarters, if not `social`: `store`, `science`, `grow` |
| `beds`, `comfort`, `sleepers` | how many live here; 0 bunkroom to 4 captain; frozen ones for each cell |

### How the planner thinks

It knows nothing about a room but what `plan` says, so that is where the sense of a new room comes from. "Living, 3 by 2" gets a sensible spot in the living quarters and no more. In this order:

1. **Zones.** Every stretch of every deck gets a zone: engines at the stern, command high at the bow, people in between.
2. **What the ship cannot do without**, then the rest that is counted (`once`, `per`), large ones first. A room goes down together with the rooms in its `with`, or moves on to another spot. Each spot gets points: at a corridor, beside what it `likes`, far from its own like, full height.
3. **Side corridors**, where rooms would otherwise lie out of reach. Then escape pods, and what every stretch needs (`every`).
4. **`fill`** takes the space left over, until nothing is free.
5. **`vital`** rooms that found no space take the place of an ordinary one.
6. **Peace and quiet.** Where a `loud` room touches a `quiet` one, beside, above or below, or a wet one lies over one that must stay `dry`, two rooms of about the same size trade places. Rooms with a wish of their own (`likes`, `hull`, `with` …) stay where they are.
7. Doors, pipes, cables, air and signs, to fit what lies where.

| The room is | Write |
|---|---|
| a must, one of it | `once: 1, vital: 1` |
| a must, more on a larger ship | `per: 300` |
| something only a large ship has | `once: 1, optional: 6000` |
| common, wherever there is space | `fill: 3` |
| there, but only a few | `fill: 1, most: 500` |

### `sorts` and `kinds`

What a variation says replaces what the room says: `wall`, `centre`, `lamps`. Also `middle`: whose middle it has (`MIDDLE` in `middle.js`), `null` for none. `crop`: what grows there (`crops.js`). `wares`: what a shop sells. A sort also has a `plan`.

## Furniture

**All furniture is shared.** Any room can name any piece. [rooms.md](rooms.md) lists them, and the page `models.html` shows them one by one.

**A piece of your own** stands in the same file, under `pieces`. In that file it is called by its own name, `samovar`. Every other room can have it too, as `'teahouse.samovar'`: `wall: { 'teahouse.samovar': 1 }`. So two rooms may each have their own `chair`. If the room is renamed, change it where it is borrowed; `tools/rooms.mjs` says where.

```js
pieces: {
  samovar: {
    size: [.6, 1.3, .5],            // wide, high and deep in metres. Along a wall at most 2.7 wide
    needs: ['water', 'power'],      // without it the piece is not put there, and the planner lays the pipe
    once: 1,                        // no more than one to a room
    made: 'iron',                   // how it sounds: iron, wood, china, card, soft. Otherwise plastic
    look: ['Samovar', 'What he thinks when he looks at it.', 'And the second time.'],
    draw({ geo, dice, MATERIAL, on, lamp, surf }) {
      geo.set(MATERIAL.TIMBER, [1, .8, .5]).slab(-.3, 0, .02, .3, .8, .5)
      geo.set(MATERIAL.STEEL, [1.6, 1.1, .6], { rust: .3 }).lathe(0, .8, .25, [[.12, 0], [.17, .1], [.17, .35], [.05, .45], [0, .45]])
      surf([.2, .82, .4])
    }
  }
}
```

Draw it with its back to the wall: `x` along the wall from the middle, `y` up, `z` out into the room. `geo` is the drawing kit ([building.md](building.md#the-drawing-kit)), `dice` the chance, `MATERIAL` the materials. `on` says whether it has power, `lamp(place, colour, strength, reach)` adds a light, `surf(place)` is a spot where something may lie.

What you need not think about: that it is solid, that it has dice of its own, that it stands the right way round in the middle of a room, and that nothing blocks the door.

What you should: fewer shapes are better on a phone, and it has to look like something people used.

## Before it is done

`node tools/rooms.mjs`, and the checks for every change (CLAUDE.md). `node tools/reach.mjs` finds a room one cannot walk through.
