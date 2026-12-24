# Lost in Deep Space

**[▶ Play it in your browser](https://joakimch.github.io/lost-in-deep-space/)** (phone or desktop, needs WebGPU)

You wake up alone aboard the *Erebos*, a derelict eight kilometres long. It has been silent for a century, and something has been growing in it ever since. Keep four things running, eat what you can catch, and see how far the corridors go.

A first-person, mindful exploration and survival game built with **Three.js and WebGPU**. No image, model or sound files: every surface, room, creature and noise is generated.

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
| Use | E, or click with empty hands | tap or Use |
| Lamp, crouch, bag | F, C, Tab | buttons |
| Draw or switch gun | Q or mouse wheel | Gun |
| Shoot, reload | click, R | hold Fire (drag to aim), tap the ammo count |
| Map | M | tap the minimap |
| Fullscreen | G | Fullscreen button |
| Ladders | look up or down and walk | same |

`?q=low`, `?q=medium` and `?q=high` force a quality tier. The title screen remembers your choice.

## How to stay alive

Power, air, water and heat run down slowly. Any matching machine on the ship restores them if you have the part: **fuse** (power), **filter** (air), **gasket** (water), **coil** (heat). **Finding your way.** Every deck has a straight main street with cross streets, and ladders sit at the crossings. Signs show the way to ladders, trams, medbays and more. Trams run along the Hollow. A fuse in a section board brings that section's lights back for good.

Terminals show levels and a plan of the whole sector; your own map fills in as you enter rooms and marks machines, water, bunks and other useful things. Sleep in bunks; that is also where you wake if things go badly. Moths, beetles, cockroaches and spiders of all sizes are harmless, whatever they look like. Rats are food. Crouch to catch them and cook them on a hot plate.

**Nests.** Some rotten sections have been taken over by something that lays eggs. Broken shells and claw marks mean you are close, and yellow NEST signs hang at the gates. The creatures hunt by sound: crouch, or shut a door, because they cannot open one. Armouries hold pistols, submachine guns and a few rounds; there is one a section from your first bunk. Kill the big one and clear the eggs in her room, and the section is safe for good. Most of the ship has none of this, so you can also walk around it.

Plan boards at the crossings copy a whole section onto your map. If the crickets stop, so should you.

## How it works

See [docs/DESIGN.md](docs/DESIGN.md) for the rendering approach, the world generator and the roadmap.

## Deploying

`.github/workflows/pages.yml` builds and publishes to GitHub Pages. Enable it once under *Settings → Pages → Source: GitHub Actions*, then push or run the workflow.
