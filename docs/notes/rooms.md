# Which file draws what

All in `src/ship/` unless a path is given. The comment at the top of each file says what it contains. The last column is only filled in when there is something to know before changing it. How to build is in [building.md](building.md).

## Rooms

| Room | File | Good to know |
|---|---|---|
| Suspension bays | `pods.js` | an open lid keeps its floor free with `c.front`, not a collider: that shut off doors |
| Cabins | `cabin.js`, `family.js`, `berth.js` | `cabinOf(seed)` picks bed, hobby and the rest, or a bunk room |
| Shared galleys | `shared.js`, `supper.js` | the counter always comes first |
| Kitchens, freezers | `food.js`, `cook.js`, `gear.js` | `coldRoom` in `plan.js` says whether a freezer still runs |
| Mess halls | `mess.js` | three moods: any day, a birthday, closed |
| Washrooms, showers | `bathroom.js`, `shower.js` | always a toilet and a basin |
| Laundries | `folding.js`, `washer.js`, `lock.js` | |
| Closets | `closet.js`, `cupboard.js` | hold one of the things in `SECRET` |
| Lounges | `parlour.js` | piano and billiards are played in `src/game/parlour.js` |
| Long hall with windows | `evening.js`, `observation` in `middle.js` | |
| Lookouts on the Hollow | `lookout.js` | check both sides of the Hollow, they are mirrored |
| Schools | `mess.js`, `playroom.js` | |
| Libraries | `joiner.js`, `reading.js` | |
| Offices, brig | `office.js`, `warden.js`, `cells.js` | an office always starts with a desk |
| Sickbays, morgue | `ward.js`, `sickroom.js`, `coldwall.js` | keep the morgue quiet and respectful: covered, a name, never gore |
| Chapels | `craft.js`, `solace.js` | candles: `src/game/wicks.js` |
| Workshops | `craft.js`, `tools.js`, `carve.js`, `turner.js`, `winder.js` | |
| Laboratories | `lab.js`, `still.js` | any instrument in `TOOLS` can stand on any table |
| Gyms, baths | `sport.js`, `gear.js`, `bath.js`, `swim.js`, `mosaic.js` | `d.pool` tells the game where the water is |
| Aquarium hall | `aqua.js`, `keeper.js` | only the glass is built, the inside is drawn by the shader. Keep tanks rare: they colour the whole room |
| Planetarium | `dome.js`, `starchart.js`, `src/game/sky.js` | seen from inside, so east and west are swapped. Nothing may hang from the ceiling |
| Garden halls, grow bays | `yard.js`, `farm.js` | things people walk on or use need `grow` well under .3, or the moss swallows them |
| Halls four decks high | `giant.js`, `boat.js`, `box.js`, `forge.js` | dock, cargo bay, machine works and great garden (its rain: `src/game/rain.js`). Lamps up high must be far stronger |
| The town | `town.js`, `shops.js`, `diner.js` | cinema films are in `src/game/cinema.js` |
| Technical rooms | `industry.js`, `blower.js`, `tanks.js`, `manifold.js`, `turbine.js`, `pile.js` | `pile.js` is the reactor |
| Computer rooms | `mainframe.js`, `desk.js`, `screens.js` | |
| Stores, cargo holds | `stores.js`, `goods.js`, `spares.js`, `covered.js`, `household.js` | one kind of thing to a big store room |
| Tram stops, telephone exchange | `wait.js`, `stop.js` | |
| Flying hall | `flying.js` | no gravity: `Player.fly`, `src/game/drift.js` |
| Airlocks | `lock.js`, `hull.js` | see [ship.md](ship.md) |
| Rooms that do not belong | `odd.js`, `over.js`, `ingle.js`, `maker.js`, `clockmaker.js` | found behind hatches. Plan boards call them UNLISTED |
| Small rooms without a free wall | `corner.js` | one thing in each corner, under .95 m wide |

The white room (`core` in `odd.js`) is always kept, silent, and only reached by a crawl hatch. Two green lights in its column show his own deck and somebody else's. Never explain them.

## Walls, doors and passages

| What | File | Good to know |
|---|---|---|
| Wall linings, floors, ceilings | `walls.js` | `BY` holds the chances for each room type, `STREET` those for corridors |
| Behind torn walls | `innards.js` | a new room type without a line in `BY` counts as a home |
| Doors | `doors.js` | wood, shell or metal, by the room behind |
| Corridors | `street.js`, `left.js` | nothing deeper than 45 cm |
| Ducts, air tunnels | `vents.js`, `tunnels.js` | a tunnel is made of flat pieces: things on its wall must stand out 1.4 cm, or .7 cm in a small one |
| Signs | `signs.js` | arrows are worked out from the real doors, so they are always right |
| Rescue lines by ladders | `rescue.js` | |
| Burst pipes, leaks | `steam.js`, `leak.js` | drops fall in `src/game/drips.js` |
| Plates beside doors | `innards.js` | their light is `src/game/doorlights.js` |

## Furniture and machines

| What | File | Good to know |
|---|---|---|
| Most wall furniture | `props.js` | |
| Middle of ordinary rooms | `middle.js` | always leaves room to walk round |
| The ship's own white things | `modern.js` | |
| Beds, cushions, public seats | `bedding.js`, `cushion.js`, `seats.js`, `theatre.js` | |
| Clothes, shoes, basins, chairs | `home.js` | a chair's back is at its own `+z` |
| Lockers | `lockers.js` | the parts must keep the name `locker`: hiding and rats look for it |
| District board, fuse board | `fuse.js` | |
| Junction box | `junction.js` | a part of the ship's grid, see new-ship.md |
| Clocks, telephones, extinguishers | `clocks.js`, `phone.js`, `extinguisher.js` | |
| Pneumatic post | `post.js`, `src/game/post.js` | answers arrive only while he is near a station |
| Lift cab, tram car | `cab.js`, `tram.js` | must look the same at every stop, see [ship.md](ship.md) |
| Robots and hatches | `bots.js`, `rail.js` | see [creatures.md](creatures.md) |
| Guns | `guns.js` | see [play.md](play.md) |
| Bobbleheads | `bobble.js` | |
| Himself, dead or outside | `man.js` | a pose is a list of joints |

## Comparing an old model with a new one

`models.html` shows one model in two versions side by side in a real room, and what 30 of each cost. Everything in `PROPS` is there by itself. Before redrawing something, copy the old function into `before.js`, and it can be chosen there.
