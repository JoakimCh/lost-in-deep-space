# Lost in Deep Space

![A lounge at the hull with planters and a row of windows onto the stars](docs/pictures/viewport.webp)

**[▶ Play it in your browser](https://joakimch.github.io/lost-in-deep-space/)** on a phone or a computer. Nothing to install; it needs [WebGPU](#what-you-need).

You went into cryo-sleep with everyone else aboard the *Erebos*. You wake 118 years after them, and the pod can give you no reason for it. The ship is half a kilometre long and seven decks high, mostly dark, and something has been growing in it ever since. Keep four things running, eat what you can catch, and see how far the corridors go.

It is a slow first-person game about exploring and staying alive: bleak, quiet and, in places, beautiful. There are no quests, and nobody tells you where to go.

| | |
|---|---|
| ![Trees and a boardwalk under a wall of stars](docs/pictures/garden.webp) | ![A long corridor](docs/pictures/street.webp) |
| **Gardens** that got loose | **Corridors** that look like the part of the ship they run through |
| ![A row of white suspension pods](docs/pictures/pods.webp) | ![Red diner seats in front of an overgrown wall](docs/pictures/diner.webp) |
| **The suspension bay** where you wake up | **Diners, cinemas and shops** where people used to live |
| ![The atrium, with trees and walkways](docs/pictures/atrium.webp) | ![A submachine gun held in a rusty armoury](docs/pictures/armoury.webp) |
| **Halls** several decks high, with walkways round them | **Armouries**, for the sections that are not empty |

## What is special about it

- **Everything is generated.** Apart from a few posters on the walls there is not one image, model or sound file in the game. Every surface, room, plant, creature and noise is made by code when you play. (The pictures on this page are screenshots.)
- **It is large, and one piece.** Seven decks and about three thousand rooms, and you walk from one to the next without a loading screen. The same ship name always gives the same ship.
- **It is planned like a real ship.** Engines at the stern, then freight, homes, wards and farms, and the bridge at the bow. Pipes and cables run from the machines to the rooms that need them. Signs and maps on the walls tell the truth, so you can find your way by reading them.
- **It aims to be believable.** Light, sound, damp and decay follow from what is really there, worked out live, also on a phone. [More about that below](#a-world-that-behaves-like-one).

## A world that behaves like one

The engine is our own, straight on WebGPU, and most of the work goes into one question: what would this do in the real world?

- **Light comes from lamps.** Every bright spot has a lamp, a candle or a screen behind it. The light bounces off walls and floors and takes their colour with it, hangs in the haze, and spills through a door when you open it. Your eyes need a moment to get used to the dark.
- **You hear the room you are in.** On entering, the game feels out how big the room is and what it is made of. Tiles ring, carpets and beds swallow the sound, and a shut door dulls what is behind it. Your steps sound like the floor you walk on.
- **Decay has a cause.** Moss, rust and rot follow the water. [How that works](#moss-rust-and-rot).
- **Water behaves like water.** Shoot a hole in an aquarium and it runs out down to the hole. Swim and dive, come out wet, and you freeze until you are dry.
- **Things can be used, moved and broken.** Drawers slide, taps run, lamps smash, and window panes crack before they shatter. What you broke is still broken when you come back.
- **Animals walk on what is there.** Cockroaches, spiders and welding robots feel for the surface under each foot, over pipes and round corners. Rats run for their holes.
- **You have a body.** Hunger, thirst, cold, sleep, illness and drink follow from what you did, and death is final.

### Moss, rust and rot

The ship has been left alone for more than a century, and it looks different everywhere because of what happened there, not because of a texture somebody picked. Every damp, overgrown room gets its own map of where the water is, and everything in it ages by that one map:

- **Water comes from somewhere.** It rises from the floor, seeps from the ceiling, creeps along the walls or spreads from one spot. Leaks and burst pipes add their own.
- **Moss** is thickest at the source and thins out from there. It carries on from floor to wall to ceiling without a seam. Close to a jet of hot steam it gives up.
- **Rust** takes the steel under a leak and runs down the wall below it. Dry corners keep more of their paint.
- **Rot** takes the wood that stays wet. Paper turns yellow and spotted with mould.
- **Floods leave a line.** Deep water has turned everything green. In shallow water the growth thins out as it climbs the wall. Where the flood is recent there is only a thin band, with rust above it.
- **Things age with their room.** A desk, a lamp or an air duct in an overgrown room does not stay spotless, but each material ages in its own way: moss finds little hold on glazed tiles, and bare steel rusts instead of growing over.

It is worked out when a room is built, so it costs next to nothing while you walk around, even on a phone.

## Controls

| | Computer | Phone |
|---|---|---|
| Walk, run | WASD, Shift | thumb low on the left, push further to run |
| Look | mouse | swipe anywhere else |
| Use | E, or click with empty hands | tap it, or the hand button that appears |
| Jump | Space | the arrow in the corner |
| Lamp | F | the small lamp button |
| Crouch | C | hold the arrow; tap it to stand up |
| Draw, switch or put away a weapon | Q or mouse wheel | weapon button, once you own one |
| Aim | right click | hold the weapon button |
| Fire, swing, reload | click, R | one finger turning, hold a second one above the stick; tap the ammo count |
| Map, bag, journal, settings | M or Tab | tap the minimap |
| Fullscreen | G | in Settings |
| Ladders | look up or down and walk | the same |

## How to stay alive

<details>
<summary>Hints. Skip them if you would rather find out for yourself.</summary>

Power, air, water and heat run down slowly. Any matching machine on the ship restores them if you have the part: **fuse** (power), **filter** (air), **gasket** (water), **coil** (heat). 

**Finding your way.** Every deck has a straight main street with cross streets, and ladders sit at the crossings. Signs show the way to ladders, trams, medbays and more. Maps on the corridor walls show the rooms nearby and the whole deck. Where it is dark something failed: the junction boxes on the corridor walls say what and where, and a fuse there brings the light back for good.

Terminals show levels and a plan of the whole sector; your own map fills in as you enter rooms and marks machines, water, bunks and other useful things. Sleep in bunks. If you die, that life is over, and the next one begins in another suspension bay. Moths, beetles, cockroaches and spiders of all sizes are harmless, whatever they look like. Rats are food. Crouch to catch them and cook them on a hot plate.

**Getting about.** Lifts, stairs and ladders join the decks. Some lifts are stuck and some stairs are blocked, so learn more than one way.

**Rooms that are on no plan.** Some plant rooms have a hatch behind the pipes, and some of those rooms have another. Terminals can show a camera elsewhere on the ship, point to the nearest lift or bunk, or let go of a door that has been held shut.

**Bigger places.** Engine rooms, reactor, cargo holds, gardens and the atrium are several decks high, with walkways round them. There is a diner, a cinema and an arcade of shops.

**Test panel.** Under Settings, while the game is being made: name a ship, change how much there is of things, jump to any kind of room, and note what is fun or boring.

**Hideouts.** Somebody uses them while you are away. You can leave food.

**Nests.** Some rotten sections have been taken over by something that lays eggs. Nobody was left to put up signs: broken shells and claw marks are the only warning. The creatures hunt by sound: crouch, or shut a door, because they cannot open one. Armouries hold pistols, submachine guns and a few rounds; there is one a section from your pod. Kill the big one and clear the eggs in her room, and the section is safe for good. Most of the ship has none of this, so you can also walk around it.

Plan boards at the crossings list every room in the section. You can copy the outlines onto your map, but a room only gets its name and colour there once you have been inside.

**Hatches and dead doors.** Low hatches join some rooms; crouch to crawl through, which the big creatures cannot. Some doors have lost power. A battery cell opens them, and what is behind has not been touched for a century. A few lockers on the plan are not lockers any more. If the crickets stop, so should you.

</details>

## What you need

A browser with WebGPU: a recent Chrome, Edge or Brave, Safari 26, or Chrome on Android 12 or later. On Linux, Chrome and Brave may have to be started with `--enable-features=Vulkan`.

If it runs slowly, pick a lower preset under Graphics in the menu, or turn single things down there. `?gfx=old`, `low`, `medium` or `high` after the address does the same for one visit, also with changes: `?gfx=low,sharp:50,beam:off`. `models.html` shows single models in different levels of detail and measures them.

## Run it yourself

The game is plain JavaScript files: nothing to install and nothing to build. Any web server will do, and this one needs only Node (22 or newer):

```bash
node tools/serve.mjs      # http://localhost:5173
```

WebGPU only works over `https://` or on `localhost`. To try it on a phone, use the published page or an https tunnel; a plain network address will not work.

| Command | What it does |
|---|---|
| `node tools/bench/bench.mjs` | measures the graphics on your own computer, and against an earlier version with `--ref HEAD~1` |
| `node tools/bench/survey.mjs` | photographs rooms, to look for things that could be better |
| `node tools/bench/shots.mjs` | takes the pictures on this page again |
| `node tools/bench/check.mjs` | starts the real page and opens every page of the menu, to see that nothing is broken |
| `node tools/bench/scene.mjs scene.js` | sets up one scene from a small script and photographs it, before and after with `--ref HEAD` |

These open a Brave, Chrome or Chromium window by themselves, and close it when they are done.

## How it is made

Built with WebGPU and nothing else: no engine, no libraries.

- [docs/DESIGN.md](docs/DESIGN.md): how the pictures, the light and the ship are made
- [docs/notes](docs/notes): notes by subject, for whoever changes something
- [docs/IMPROVE.md](docs/IMPROVE.md): how we go about making the game better
- [docs/IDEAS.md](docs/IDEAS.md): loose ideas
- [Ship map](https://joakimch.github.io/lost-in-deep-space/blueprint.html): the plan of the ship, deck by deck (it gives everything away), with settings for its size and what is aboard

`node tools/publish.mjs` checks everything, lays the site out as static files and pushes them to the branch `site`. GitHub only hands them out; no workflow of ours runs there. The start menu shows the build number, says what is new, and offers to load a newer build when there is one. In a copy of your own, first choose *Settings → Pages → Deploy from a branch → `site`* (after publishing once).
