# Lost in Deep Space

**[▶ Play it in your browser](https://joakimch.github.io/lost-in-deep-space/)** (phone or desktop, needs WebGPU)

You went into cryo-sleep with everyone else aboard the *Erebos*. You wake up more than a century after them, for no reason the pod can give you, on a derelict eight kilometres long. Something has been growing in it ever since. Keep four things running, eat what you can catch, and see how far the corridors go.

A first-person, mindful exploration and survival game built with **Three.js and WebGPU**. No image, model or sound files: every surface, room, creature and noise is generated.

**[Ship blueprints](https://joakimch.github.io/lost-in-deep-space/blueprint.html)**: proposed shapes for the whole ship, to choose between.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

Needs a browser with WebGPU (recent Chrome or Edge, Safari 26, Android 12+). WebGPU only works over `https://` or on `localhost`, so to try it on a phone, use the deployed site or an https tunnel. A plain LAN address will not work.

| | Desktop | Touch |
|---|---|---|
| Walk / run | WASD / Shift | left thumb / push further |
| Look | mouse | right thumb |
| Use | E, or click with empty hands | tap it, or the hand button that appears |
| Jump | Space | an arrow, when there is something to jump up on |
| Lamp, crouch | F, C | the two small buttons |
| Draw, switch or put away a gun | Q or mouse wheel | gun button (once you own one) |
| Shoot, reload | click, R | hold the red button (drag to aim), tap the ammo count |
| Menu: map, bag, notes, settings | M, Tab | tap the minimap |
| Fullscreen | G | in Settings |
| Ladders | look up or down and walk | same |

`?q=low`, `?q=medium` and `?q=high` force a quality tier. Settings remembers your choice, along with look speed and volume.

## How to stay alive

Power, air, water and heat run down slowly. Any matching machine on the ship restores them if you have the part: **fuse** (power), **filter** (air), **gasket** (water), **coil** (heat). **Finding your way.** Every deck has a straight main street with cross streets, and ladders sit at the crossings. Signs show the way to ladders, trams, medbays and more. Trams run along the Hollow. A fuse in a section board brings that section's lights back for good.

Terminals show levels and a plan of the whole sector; your own map fills in as you enter rooms and marks machines, water, bunks and other useful things. Sleep in bunks; that is also where you wake if things go badly. Moths, beetles, cockroaches and spiders of all sizes are harmless, whatever they look like. Rats are food. Crouch to catch them and cook them on a hot plate.

**Water.** A century of leaks has run down into the bilges, the two lowest decks. Ride a lift down along the Hollow, walk outwards and climb the last ladder into it. Every section down there is shut off by watertight doors: a red lamp means water behind, green means dry. Open one and the two levels even out. A pump room drains a section (it needs a gasket) and everything opened to it, but not while its motor is under water. What sank there is worth finding.

**Getting about.** Trams run along the Hollow, lifts run from deck 0 to 59 in every sixth section beside it, and here and there stands a transfer plate. Give a plate a fuse and a battery cell and it will send you to any plate you have woken, or somewhere of its own choosing. The nearest is one deck above where you wake.

**Rooms that are on no plan.** Some plant rooms have a hatch behind the pipes, and some of those rooms have another. Terminals can show a camera elsewhere on the ship, point to the nearest lift or bunk, or let go of a door that has been held shut.

**Bigger places.** Against the hull there are docks, cargo bays and machine halls four decks high, with stars behind the glass. Closer to the middle there are neighbourhoods with a diner, a cinema and an arcade of shops.

**Test panel.** On the start menu and in the bag, while the game is being made: name a ship, change how much there is of things, jump to any kind of room, and note what is fun or boring.

**Hideouts.** Somebody uses them while you are away. You can leave food.

**Nests.** Some rotten sections have been taken over by something that lays eggs. Nobody was left to put up signs: broken shells and claw marks are the only warning. The creatures hunt by sound: crouch, or shut a door, because they cannot open one. Armouries hold pistols, submachine guns and a few rounds; there is one a section from your pod. Kill the big one and clear the eggs in her room, and the section is safe for good. Most of the ship has none of this, so you can also walk around it.

Plan boards at the crossings list every room in the section. You can copy the outlines onto your map, but a room only gets its name and colour there once you have been inside.

**Hatches and dead doors.** Low hatches join some rooms; crouch to crawl through, which the big creatures cannot. Some doors have lost power. A battery cell opens them, and what is behind has not been touched for a century. A few lockers on the plan are not lockers any more. If the crickets stop, so should you.

## How it works

See [docs/DESIGN.md](docs/DESIGN.md) for the rendering approach, the world generator and the roadmap.

## Deploying

The title screen shows the build number (the workflow run) and offers to load a newer build if one is out.

`.github/workflows/pages.yml` builds and publishes to GitHub Pages. Enable it once under *Settings → Pages → Source: GitHub Actions*, then push or run the workflow.
