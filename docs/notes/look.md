# Surfaces

How materials, moss, rust and dirt work. Nearly every surface is coloured by one shader, `uber()` in `src/render/lib.js`; what paint, rust, moss and dirt look like is a look, a file in `src/looks/`. How to set a material is in [building.md](building.md).

Every surface carries three numbers besides its colour: `rust`, `grow` (moss) and `ex` (the variant).

## Choosing a material

| For | Use |
|---|---|
| the ship's own white things, tables, toilets, cupboards | CERAMIC `variant: 4`. Takes dirt, rust and moss from the room |
| small personal things that stay clean | CERAMIC `variant: 2`. In an overgrown room it ages all the same |
| painted steel walls and machines | PANEL. Its paint chips look wrong on furniture and on round bodies |
| old dark steel | STEEL with a tint under .85 |
| stainless steel | STEEL with a tint of about 1.15 or more in all three colours. It wipes itself clean, so keep things that should age under 1.1 |
| wood | TIMBER. BARK is only for plants |
| cloth | FABRIC. It is dark, so white cloth needs a tint of about 1.5. `variant: 3` is thin hanging cloth that lets light through |
| plastic seats | CERAMIC with `rust` under .05 |

Variants that are drawn entirely by the shader:

| Material | `variant` |
|---|---|
| CERAMIC | 6 mirror, 7 planetarium dome, 8 to 13 robot hatches and rat holes |
| WATER | 2 and up clear pool water, 132 to 251 an aquarium |
| TILE | 1 to 3 laid patterns |
| WALLPAPER | 0 to 3 patterns, 4 more for a dark motif, 11 plaster |
| SCREEN | 16 to 23 live pictures, plus 32 for amber or 64 for white |
| FUR | 2 bare skin |

In the shader the variant is called `ex`. Round it before using it as a whole number: `i32(ex + .5)`. It arrives as 7.9999.

## The texture lab

`texture-lab.html` (on the published page also `/texture-lab`) shows every material with all its variations in a furnished demo room, or in a real room of the ship. Space switches between two ways of painting surfaces, in the same picture. It times both by turns, for the view one looks at or for every material. "Measure the standard views" times seven fixed views of the way that is switched on, to compare one build with another; `node tools/phone/phone.mjs lab A B` does that on a phone or tablet. On a computer all looks are made ready while one is already looking, in the wall lab with 16 and 32-bit numbers, so no switch has to wait. On a phone or tablet each is made when somebody asks for it: every look takes as much memory again.

- **Only a wall:** `wall-lab.html` (`src/lab/wall.js`) shows one bare wall of any material, without a ship, so it starts sooner. Sliders for wear, moisture, moss and wetness (in the shader: dirt, rust, moss, and how dark a corner is), closeness with marks where scratches and relief begin, the angle, the light, bullet holes and crowbar marks. "Grid" and "Same spot in each" show where a baked picture comes back. The wall is one piece, which is the worst case: on board, seams and doors break it up.
- **From outside:** `window.wallLab` does everything the panel does, without loading the page again, also putting in a changed shader and timing settings by turns. What can be called stands at the top of `wall.js`. On a phone or tablet: open the page there and run `node tools/phone/phone.mjs eval file.js`.
- **Help** in that lab explains with examples how noise, sliders, wear and direction decide where wear shows. If those rules change, change `src/lab/help.js` too.
- **A look is a module** in `src/looks/`: what is baked (`paints`, one piece for each of the 15 pictures) and how one dot is coloured from it (`look`). `today.js` is the game's, and the only one the game loads. `common.js` holds what looks share, with four places a look fills in; a look may also bring a whole function of its own. What it gets and must give stands at the top of `common.js`.
- **A new look:** a file beside `laid.js` and a line in `src/looks/index.js`. Both labs then list it, and `tools/wgsl.mjs` tries it on a phone. To take one over, `src/render/renderer.js` names it in place of `TODAY`.
- A new material or variation needs a line in `src/lab/catalogue.js`.
- **The proposal now (`src/looks/laid.js`):** paint, steel, tread plate and tiles are baked without damage, and the shader decides with slow noise where they are worn. Not decided yet. First timing on the owner's computer (Iris Plus 655, 'medium', while it was in use, so only a hint): about half a millisecond to one more on a picture of 6 to 13, on nearly every material, also those it leaves alone. The same memory. On the old tablet a painted wall is 1 ms of 9 faster with it, steel and tiles the same ([SLOW-DEVICES.md](../SLOW-DEVICES.md)). Until build 364 it did not compile with 16-bit numbers, so not on phones: a new look is tried with `tools/wgsl.mjs`.
- If it is taken over, `src/render/farmemory.js` must change too: it reads the colours of the same pictures for the hull outside, and in the proposal two of the three colour channels hold something else.

## The clean room for materials

`material-lab.html` (`src/material-lab/`) is where a new material system is tried, outside the game. Nothing in the game uses it yet. The reason: today's pictures have wear baked in, so no room can be spotless. **The rule there: a material is clean, and all wear is an effect on top, where 0 means none at all.**

- **One file for each material** (`materials/metal.js`): its size, settings, relief and surface, and which shared effects get hold of it. What such a file consists of stands at its top. **Shared effects** have files of their own (`effects/dirt.js`, `effects/rust.js`); what only one material has, such as how it wears (`wear`), stands in its own file. `paint.js` puts them together.
- **Effects lie on top of each other, and the order counts:** wear, rust, dirt, dents, moss. Each gets the surface the one before left.
- **Wear decides where, damp decides how much.** All wear goes by one map of weak spots (`place.weak`), and wear says how `bare` it has laid the metal. Rust starts there, without knowing what paint is. Its amount is how damp the place is: a busy dry corridor is worn and not rusty, a damp store room the other way round. That is why they are not one amount.
- **Wear brings its own dirt** (`by: 'wear'`), so there is one amount for both. Where hands and feet come (`place.touched`) they rub things smooth and bare, and leave grime around it (`catches`), in corners and seams (`place.sheltered`). With an amount of its own, dirt lay in loose blotches that looked like mould, and seemed to fight with the wear.
- **Scratches are accidents:** few, each its own way, from a hair to a broad gouge, deep where it hit and running out, down to bright metal without any dirt (`scratch` in `paint.js`), on bare metal and at the edge of paint. One in every small square looked like hairs strewn about, and many together as if somebody had gone over it with a steel brush.
- **Dirt goes ahead of the flaking:** on paint it gathers first where the paint comes off next, by the same map. It must stay a stain with the paint showing through, or it cannot be told from bare steel. Edges get it from thousands of hands: a dark, greasy band, a little shiny, long before the paint there goes.
- **Dents** (`effects/dents.js`) come along with wear, a few of them, and what was hit wears sooner. The owner wants them sparing. Many small round ones look like bullet marks.
- **Reliefs come from textures, decided by timing:** with everything on, working them out for every dot costs 5.2 ms more on paint and 5.8 on metal, for the same picture. So that way is gone from the lab (it was there up to build 386). Repeats do not show, because where wear, dirt and rust lie is worked out from the slow noise and never repeats.
- **Dirt needs a fine grain** (`grimePattern` in `effects/dirt.js`). By the slow noise alone it looks out of focus close up; cut off sharply by its relief it looks like mould. Its colour was chosen side by side: umber, laid over how light the paint is with only a little of its own colour. Grey looked like soot, and a plain brown film turned cream yellow.
- **Moss lies around the damage, not in it** (`effects/moss.js`, the last of all effects). It holds on where dirt does (`catches`, `sheltered`): seams, cracks, the edge of broken paint. Hands rub it off, bare steel is too smooth, and rust sheds it but for a few cushions. A thin green film goes ahead of it. The lifted edge of paint counts as half bare, so that damp, rust and moss get in under it: without that a pale line stood between moss and rust. Two greens far apart looked like camouflage, and round lumps of one size like pebbled leather: it needs uneven cushions with fuzz of 1 to 4 mm. On top of wear and rust it costs .4 to .7 ms.
- **Tiles** (`materials/tiles.js`): where they lie is worked out for every dot, so each has a number of its own, by which it is lighter, crooked, cracked or gone, and nothing repeats. Tiles fall in groups (`badWall`), where the wall behind is bad. Joints and the bed behind a fallen tile are the same mortar (`materials/mortar.js`), which holds dirt and moss, and so moss follows the joints by itself. The lines of the comb in that bed run level across the whole wall, as one hand made them, and not each tile its own way. Hair cracks in the glaze are the cracks of the paint, read 7 times smaller (`effects/cracks.js`); strong and on every tile they looked like dried mud. Between two that fell the joint breaks off as well, but for stumps: a whole grid of joints round nothing gave it away at once. Clean tiles cost 1 ms more than clean paint, wear 4.4 ms, moss on top .3.
- **Patterns of tiles** (`materials/tile-patterns.js`): two lists, `LAID` for how they lie (squares, bricks, herringbone, basket and so on) and `MIXED` for which have the second colour. A new pattern is one more entry. Everything else only asks which tile a dot is in and how far from its edge, and so follows along. Each can be turned diagonally. Tiles have to be rectangles. A pattern costs about .1 ms.
- **Wood** (`materials/wood.js`) is boards, and every board its own piece of a tree: year rings and knots are worked out for every dot from how it was sawn, and nothing repeats. Everything that happens to wood goes along the grain (`alongGrain`, slow noise drawn out along the board). With the round lumps the other materials use, damp looked like rust.
- **Rot** (`effects/rot.js`) is for wood what rust is for steel: a dark stain, then blocks along the grain with flat tops, which is how rotten wood really breaks, then holes, in which one sees the next blocks deeper in. Most cracks are hairs and only a few gape. With all of them equally deep it was a brick wall from afar, with small even cubes a basket, and too dark it looked burnt: it has to stay brown and dusty.
- **Clean wood is quiet.** Dark pores and uneven rings were tried against a printed look, and the owner found them speckled. Real varnished oak has a soft grain and no dots: its grain starts at .3, and .8 is rustic pine. Google Images shows far better photos than Wikimedia.
- **Moss wears tiles as well**, but only the glaze: dull, dirty, hair cracks, chipped edges. What breaks a tile goes by the slider for wear alone (`knocks` in `materials/tiles.js`).
- **Every other material ages in its own way:** plastic (`plastic.js`) turns yellow and gets scuffed, rubber dries out grey with fine cracks while its studs get polished, cloth fades and wears through to the foam, concrete gets stained, cracks, and then loses large pieces down to the rusty bars. Only the map of where it is worn, dirt, moss, scratches and the crack picture are shared. The crack picture at its own size looks like dried mud on anything that is not paint: read it larger for concrete and plastic, smaller for rubber and glaze.
- **Concrete was done over after photos of real walls.** Most of a wall stays whole, and few but large pieces fall out. Behind them lies rough cement in the same grey, its stones broken through and level: round pebbles all over looked like bubbles. Its air holes come back with the picture, so a share of them is filled again, others in every square.
- **Tread plate** is a choice of `metal.js`, not a material of its own, and so rust, dents and wear came for free. `patches` in `noise.js` is for cloudy colour on clean things, where the slow noise has not been looked up yet.
- **Helpers for a new material,** so that none writes them anew. In the shader, from `paint.js`: `wornMap` (how far worn it is here), `covered` and `lineOf` (edges and thin lines that do not flicker), `edgeOf` (where something came off, in metres), `instead` (one surface in place of another, all of it), `scratches`, `lightOf`. From `cracks.js`: `crackAt(place, times)`, in metres at any size. In JavaScript, from `noise.js`: `fromHeights`, a relief of which one only writes the heights. Moving them there left 24 pictures of all materials the same.
- **The values in the lab are only where the sliders start.** When these materials go into the game, every kind of room picks its own (colour, grain, wear), as it does now, and then the rooms are looked at one by one and adjusted there. Decided by the owner.
- **Kinds of metal** (`kind` in `materials/metal.js`): steel, stainless, chrome, aluminium, brass, copper. The kind decides how it ages, the colour is only a colour; choosing a kind brings the colour and shine that belong to it. Before, rust went by which colour button was pressed, and brass of one's own colour rusted. All share one slider for damp: steel rusts (`effects/rust.js`), the others tarnish (`effects/tarnish.js`), which reads the relief of the rust and so needs no picture of its own. Damp wears the others much less than steel: with as much wear they all ended as the same dark plate.
- **Grating** is a third choice of plate. Its holes are cut out after all effects (`last`), so that no rust or moss hangs in the air. Beside each bar a little of its side shows, or it is a flat picture of a grating.
- **Wallpaper, carpet and earth** wear in their own way: wallpaper gets stains with a dark rim, mould and rags with plaster behind them (`MORTAR` in a pale colour); carpet goes flat and then bare down to the jute (`CLOTH`); earth gets packed and cracks where it is dry. What is printed or woven is worked out for every dot, and in a carpet every loop has one colour. Smooth pale stones in earth looked like beans: they must be few, rough and dusty.
- **Bark, leaves and biomass.** Furrows in bark lie where stretched noise goes through 0, so they split and meet again; plates cut out as cells looked like a stone wall. Leaves (fallen or growing) are one baked layer, laid three times, each time turned and scaled another way. The veins of the biomass are the cracks of the paint, drawn thick.
- **How much moss the same slider gives,** in per cent of the surface that is covered, measured on the plate. A room sets one amount, and every material answers in its own way through its `hold`. Rough and damp things take most, smooth ones little, copper almost none. So if moss looks wrong in a room, first ask whether the room has the wrong amount (all of it is off) or one material the wrong `hold` (only that one is).

  | | .25 | .5 | .75 | 1 | .5 and worn .5 | why |
  |---|---|---|---|---|---|---|
  | earth | 13 | 56 | 87 | 97 | 46 | its home. Less where it is trodden |
  | bark | 7 | 38 | 75 | 93 | 38 | furrows first |
  | leaves fallen | 5 | 33 | 70 | 91 | 36 | from below, between them |
  | concrete | 4 | 28 | 66 | 90 | 30 | rough, holds water |
  | carpet | 2 | 24 | 70 | 94 | 32 | holds water, worn even more |
  | cloth | 1 | 22 | 67 | 93 | 26 | holds water |
  | wood | 2 | 23 | 67 | 94 | 30 | from the gaps |
  | wallpaper | 1 | 15 | 54 | 85 | 19 | paper feeds it |
  | biomass | 1 | 12 | 41 | 73 | 20 | living and slimy. More once it dries out |
  | tiles | 1 | 12 | 47 | 83 | 13 | joints first, glaze is smooth |
  | rubber | 1 | 10 | 41 | 75 | 11 | smooth, a little between the studs |
  | tread | 1 | 10 | 29 | 60 | 10 | between the lozenges |
  | steel | 0 | 8 | 29 | 60 | 8 | smooth. More where it has rusted |
  | paint | 0 | 7 | 29 | 61 | 26 | smooth, but worn paint holds four times as much |
  | aluminium | 0 | 6 | 25 | 55 | 6 | smooth |
  | plastic | 0 | 6 | 36 | 74 | 9 | smooth, seams first |
  | leaves growing | 0 | 5 | 22 | 52 | 6 | living leaves shed it |
  | stainless | 0 | 4 | 20 | 48 | 4 | smoother than steel |
  | brass | 0 | 3 | 15 | 40 | 3 | the copper in it is poison to moss |
  | chrome | 0 | 3 | 14 | 39 | 3 | the smoothest |
  | copper | 0 | 1 | 10 | 29 | 1 | poison to moss |

  Before this was measured, bare steel had 16 at .5, and wood, cloth, carpet and concrete next to none (0 to 2), then nearly all of it at once towards 1. Three causes: moss clung to half bare metal, which was meant only for the edge of broken paint; the slider did little in its first half (now it goes by the square root); and dirt helped without end, so that worn paint was half covered. A new material gets its `hold` by comparing it with its neighbours in this table.
- **How much wear the same slider gives.** In per cent of the surface: how much one can see has changed / how much has changed strongly, compared with the clean material dot by dot (colour, shine, metal). These are for comparing, not goals: black rubber scores low because black stays black, and metals high because losing their shine counts. The rule by eye: **.25 is touched, .5 clearly used, .75 worn out, and 1 a ruin in which one still sees what it was.** Before, `wornMap` gave an extra push at the end, and at 1 no paint, pile or leaf was left.

  | worn | .25 | .5 | .75 | 1 | what one sees |
  |---|---|---|---|---|---|
  | Steel | 100 / 5 | 100 / 44 | 100 / 72 | 100 / 95 | dull all over at once, then stained |
  | Stainless | 100 / 7 | 100 / 50 | 100 / 77 | 100 / 97 | as steel |
  | Chrome | 100 / 25 | 100 / 79 | 100 / 93 | 100 / 100 | as steel, but it had most shine to lose |
  | Aluminium | 100 / 4 | 100 / 39 | 100 / 68 | 100 / 94 | as steel |
  | Brass | 100 / 12 | 100 / 61 | 100 / 85 | 100 / 99 | as steel |
  | Copper | 100 / 19 | 100 / 71 | 100 / 90 | 100 / 99 | as steel |
  | Painted metal | 39 / 7 | 81 / 39 | 99 / 79 | 100 / 97 | grime, then flakes. Scraps of paint are left at 1 |
  | Plastic | 44 / 7 | 82 / 21 | 100 / 43 | 100 / 60 | yellows, never breaks |
  | Tiles | 47 / 10 | 65 / 19 | 96 / 42 | 100 / 75 | joints, then cracks, then whole tiles |
  | Wood | 48 / 8 | 80 / 23 | 98 / 44 | 100 / 79 | varnish, then grey |
  | Concrete | 69 / 12 | 89 / 35 | 98 / 50 | 99 / 58 | breaks early, in few large pieces |
  | Rubber | 13 / 0 | 42 / 0 | 76 / 1 | 79 / 2 | hardly shows: black stays black |
  | Cloth | 42 / 8 | 46 / 11 | 55 / 16 | 75 / 21 | holes late |
  | Carpet | 66 / 23 | 95 / 59 | 100 / 87 | 100 / 85 | flat and dirty early, bare late |
  | Wallpaper | 43 / 8 | 53 / 15 | 65 / 29 | 80 / 50 | stains, then rags |
  | Earth | 3 / 0 | 55 / 0 | 88 / 1 | 88 / 2 | packed, same colour |
  | Bark | 2 / 0 | 10 / 3 | 28 / 12 | 60 / 36 | lichen, then bare wood |
  | Leaves, fallen | 18 / 0 | 54 / 4 | 80 / 29 | 86 / 65 | each leaf in its own time |
  | Leaves, growing | 41 / 5 | 80 / 22 | 87 / 49 | 87 / 72 | yellow first |
  | Biomass | 17 / 4 | 80 / 51 | 100 / 97 | 100 / 100 | dries from one side to the other |

- **How much damp gives,** in the same way. On whole paint rust came only in the last quarter of the slider, and wood was half rotten at .25; both now come step by step.

  | damp | .25 | .5 | .75 | 1 | what one sees |
  |---|---|---|---|---|---|
  | Steel | 100 / 29 | 100 / 78 | 100 / 100 | 100 / 100 | rust |
  | Stainless | 25 / 0 | 100 / 38 | 100 / 96 | 100 / 100 | stains only |
  | Chrome | 32 / 2 | 100 / 39 | 100 / 98 | 100 / 100 | pits, then patches |
  | Aluminium | 68 / 12 | 100 / 81 | 100 / 100 | 100 / 100 | grey, then white crusts |
  | Brass | 81 / 26 | 100 / 96 | 100 / 100 | 100 / 100 | brown, then green |
  | Copper | 84 / 32 | 100 / 98 | 100 / 100 | 100 / 100 | brown, then green |
  | Wood | 72 / 29 | 98 / 80 | 100 / 99 | 100 / 100 | rot |
  | Painted metal | 0 / 0 | 8 / 1 | 41 / 23 | 81 / 66 | rust, but whole paint keeps most of it out |
  | Carpet | 17 / 7 | 54 / 26 | 76 / 51 | 91 / 76 | dark stains, pale mould |
  | Wallpaper | 27 / 3 | 49 / 12 | 61 / 22 | 78 / 43 | stains with a rim, then black mould |
  | Cloth | 16 / 0 | 49 / 16 | 64 / 30 | 82 / 54 | the same |
  | Concrete | 12 / 0 | 53 / 8 | 76 / 31 | 89 / 55 | the same |
  | Tiles | 15 / 0 | 46 / 9 | 52 / 13 | 65 / 26 | dirty joints |
  | Leaves, fallen | 8 / 0 | 24 / 0 | 51 / 8 | 77 / 34 | they rot |
  | Bark | 1 / 0 | 2 / 0 | 15 / 3 | 44 / 12 | lichen |
  | Plastic | 0 / 0 | 7 / 0 | 24 / 2 | 43 / 9 | next to nothing |
  | Earth | 0 / 0 | 0 / 0 | 24 / 4 | 60 / 17 | dark and wet, no cracks |
  | Biomass | 0 / 0 | 0 / 0 | 5 / 1 | 22 / 10 | stays fresh when the years would dry it |
  | Rubber | 0 / 0 | 0 / 0 | 8 / 0 | 21 / 1 | nothing |
  | Leaves, growing | 0 / 0 | 0 / 0 | 1 / 0 | 6 / 1 | nothing |

- **A room says three things: wear, damp and moss** (`AMOUNTS` in `paint.js`), and every material has all three. Damp is rust on steel, rot on wood and so on; before, it had another name on each, and most had none. For most materials damp is mainly a share of their wear (`along`), for it softens and dirties but does not knock tiles off a wall, and from .5 up a little moss comes by itself. What soaks up water also gets stains and mould (`effects/stains.js`: paper, cloth, carpet, concrete). Earth and biomass go the other way, since their wear is drying out. Mould has to be separate dots that crowd together; as one black patch it looked burnt. What tarnished must count as all bare (`bare` 1), or moss takes it for the edge of broken paint and covers green copper, which is poison to it.
- **What the materials cost.** In ms on top of a plain grey, on the owner's laptop (Intel Iris Plus 655) at 1 m, before and after they were evened out. Worn is wear .6. All is that with damp .6 and moss .5. Nothing of this was measured on a phone or tablet.

  | | clean | worn | all |
  |---|---|---|---|
  | metal | 1.4 → 1.2 | 5.4 → 4.7 | 7.1 → 5.8 |
  | paint | 1.2 → 1.2 | 6.0 → 5.3 | 7.4 → 6.8 |
  | plastic | 1.2 → 1.2 | 4.9 → 4.6 | 5.9 → 5.1 |
  | tiles | 2.5 → 1.9 | 7.6 → 5.6 | 8.3 → 6.2 |
  | wood | 3.0 → 2.4 | 7.7 → 6.0 | 9.6 → 7.5 |
  | concrete | 3.3 → 2.2 | 6.3 → 5.3 | 7.0 → 6.1 |
  | rubber | 1.5 → 1.4 | 4.7 → 4.0 | 5.2 → 4.5 |
  | cloth | 1.2 → 1.2 | 3.6 → 3.7 | 4.5 → 4.6 |
  | carpet | 1.7 → 1.4 | 3.9 → 3.7 | 4.8 → 4.8 |
  | wallpaper | 2.4 → 1.9 | 4.8 → 4.6 | 5.7 → 5.2 |
  | earth | 2.4 → 1.9 | 3.9 → 3.4 | 4.5 → 4.0 |
  | bark | 2.4 → 1.7 | 4.0 → 3.4 | 4.8 → 4.0 |
  | leaves | 9.2 → 2.2 | 11.4 → 4.4 | 12.1 → 5.1 |
  | biomass | 3.0 → 2.0 | 4.6 → 3.4 | 4.8 → 4.0 |

- **What made them dear, and what did not.** Baked pictures cost next to nothing. Throwing dice does: `chance` one by one, up to ten times for every scratch, tile or leaf. So ask for four numbers at once (`chances`), and take soft clouds from the noise block (`patches`, `patches4`) instead of throwing for each corner. Leaves were twelve candidates for every dot, in any way of writing it far dearer than the rest. Now one layer of leaves is baked and laid three times, turned and scaled: one read for each layer, and no repeat to be seen. Detail finer than a dot is not worked out (`lookUp`, `scratches`). What is left is honest work: Mesa says nothing spills (`INTEL_DEBUG=fs`), and no single part of wood, tiles or paint is worth more than half a millisecond.
- **Every pick from a list has a shader of its own** (`shaderOf` in `paint.js`), in which the other picks do not stand. Eight ways to lay tiles cost 1 ms while every dot had to ask which one it was. The price: the first time a pick is used it is compiled, a tenth of a second on the laptop, .4 at worst. In the game it therefore matters how many different picks are aboard, and they should be made while loading.
- **Detail by distance: two levels.** What counts is how many metres a dot covers (`place.reach`), so a phone with few dots gets there sooner by itself.
  - **Near,** the material is worked out. Fine noise, scratches, dents and splits in wood fade and are then skipped. With all of them skipped, metal, paint and wood cost 1.3 to 2.2 ms less.
  - **Far,** the surface is read from a picture of itself with all its wear on it: colour and dullness in one, slope, metal and what is lost in the other (`src/material-lab/stage.js`). The picture has 12 mm a dot, and between 9 and 12 mm the two are blended. Each material then costs 1.3 to 1.4 ms instead of 4.1 to 7.5 (wear .6, damp .6, moss .5). Making the pictures of one plate (2.4 m²) took .6 to .8 ms. It is the same material in the same place, so stains do not move.
  - **Why no cheaper shader for far away:** with averages instead of reliefs and no slopes, 3.9 to 5.8 ms were left of 6 to 8.7, and every effect would have to be written twice. **Why no third level:** far already costs next to nothing, and one between would only be the near shader with less in it.
  - **How much of the screen that is,** by rays from the middle of seven rooms of the game, all round: 18 % at 1080 dots high, 30 % at 670, 40 % at 500. Worked out from that, not timed in the game: a middling material goes from 5.2 to 4.6, 4.2 and 3.8 ms. With 6 mm a dot it would be 37, 52 and 62 %, and 4.0, 3.4 and 3.0 ms.
  - **The price is memory:** about 75 kB for every square metre of surface at 12 mm, 300 kB at 6 mm. The lab has one plate. In the game every surface needs its own place in a picture, made when the room loads; that is not built. The ball in the lab has no far picture.
- **Gained nothing:** scratches and dents out of the same throw of the dice, pictures read without their sharper filter, rings in wood without waves.
- **Hair cracks in glaze** have to be thin as a hair, uneven, and gone in places. An even net of wide lines looked like dried mud close up.
- **Timing one change against another** only works when all are drawn by turns many times over. One after the other, the chip's own clock made differences of 3 ms.
- **Not for this lab:** glass, screens, papers, signs, water and lamps, which are special cases of the light.
- **Rust and moss bring wear along on bare steel** (`along` in `materials/metal.js`): on steel that shone like new they looked stuck on. It is the ordinary wear, with its dirt, dents and scratches. Stains of its own for the damp were tried first and hardly showed. Wear also drives moss off and lets rust in, so for bare metal moss holds on better and rust less (`hold`); otherwise the moss went and rust took the whole plate.
- **Steel wears in one way, whatever lay on it** (`effects/worn.js`). `wornMap` says how far a spot has come, edges first, and `wornSteel` what that looks like: dull, then dark and stained, then pitted. All of it loses its shine early, also where nobody comes: with calm spots as bright as new, rust and moss looked stuck on. More of the same wear did not help: it drove off the moss and let rust take over. Bare metal and the steel under paint both use it, so they match spot for spot, and end as the same plate. A new material with steel in it takes these two as well.
- **Worn paint chips at its edge,** and that is all the flaking there is (`materials/paint.js`). The edge is the map of the wear plus the noise every effect has looked up already, folded in the middle (`abs(noise - .5)`): the creases give it corners. Cracks run out from it, thinner and thinner, and then the paint is whole. They come from a baked texture of pieces that meet, 50 cm wide, so they cost next to nothing. It also holds which way the crack lies, so that the edges curl up and catch the light, and a number for every piece, so that whole ones fall out beside a bare spot. Further off, lone pieces looked like confetti. Cracks made from noise curled into squiggles and led nowhere. Right inside the edge nothing hangs on, so paint goes in whole chips with a crisp, pale edge. When that came later, a spot went through a grey fuzz of primer and specks first. Thin lines and rims go by the height of the map and not by a distance from `dpdx`: that showed as square dots on a phone and as outlines on bare steel. Primer is a thin grey rim, because brown is taken for rust. The steel inside is dull, stained and grimy: shiny steel looked new. **Tried and dropped:** flaking as an effect of its own, with pieces cut out by nearest points. It cost 3.4 to 11.5 ms, and looked like cobbles or like a second pattern across the wear.
- **The shader decides where, a texture what it looks like there.** Under the paint lies the real metal of `metal.js` (`under`), and rust has a relief of its own. The patches do not repeat, so one does not see that what fills them does. Where nearly all is rust it did show, until its age varied in large patches too.
- **How near the edge of a patch is, is read from the map itself.** Worked out in metres it was wrong where the map lies flat, and left white specks of paint in the rust.
- **A brown film on metal leaves it metal.** Made half metal, half not, it turned pale instead of dark.
- **There is one slow noise, the ship's own** (`noise.js` reads it, once for all effects, and makes the map of weak spots). Three others were tried in the lab, with rounder lumps, plates and veins: 8 MB instead of an eighth of one, half a millisecond more, and no better.
- **The noise is read turned.** Straight, its rows showed as level and upright edges on a wall.
- **Lumps of one size look like camouflage,** even when nothing repeats. Real wear has bad corners and quiet ones, so the widest lumps (70 cm) count most, and each size pushes the next one aside a little. Pushed too far it turns into whirls.
- **Only the relief is baked,** from the `pattern` of a material or effect. Colour, shine and wear are worked out for every dot, so one picture serves every colour.
- **What is too fine to be seen from here makes the surface duller instead.** `grain()` leaves out cells smaller than a dot of the picture, the smaller copies of the picture even out more, and both count it as `lost`.
- It uses the game's own sums for light and colour (`src/render/shine.js`), but plain 32-bit numbers, one lamp, and a made-up room to mirror.
- **Timed here, a material looks cheaper than it is.** In the game all of them share one shader, and its size costs every dot. What wins here must be tried there too.
- **Timed on the computer** (Iris Plus 655, painted plate from 1 m, whole window, a clean one takes 2.9 ms): worn with its dirt costs 3.7 ms, of which 1.6 for the noise that all effects share; and some dents; with rust 4.1. Plain metal with all of it: 3.9. Rust from a texture costs 0.1 ms more than plain noise, and looks far better.
- From outside: `window.materialLab`, as in the wall lab.

## The lab's materials in the game

A trial, behind the setting Materials (`made` in `render/gfx.js`, off by default; `?gfx=medium,made:new`). Not decided yet.

- **Which surface gets which material** stands in `src/looks/finishes.js`, and how the builder's colour, dirt, rust and growth become colour, wear, damp and moss. So rooms keep their colours, and each kind of room already has its own amounts through its condition. Changing how a room looks is changing those numbers, not the material.
- **One shader for each material** (`src/render/finished.js`), 14 of them, beside the ordinary one. It cannot be one shader: all of them together would make every dot pay for the largest. Leaves, screens, lamps, water, fur, signs, paper, mirrors and holes stay with the ordinary one, and so do animals. The light is the same text for both.
- **The index is not put in order by material,** because drawers, doors and lamps remember their place in it. Instead a list of runs is made for each material (`finishRuns` in `ship/geo.js`). Runs go on over small gaps, and the shader throws away the corners that are not its own.
- **Edges come from the shape:** boxes, squares and plates write down for every corner where it lies on its face (`face`). From that the shader knows edges, joints and the middle of a floor (`lived` in `finishes.js`). Small things are worn at their edges; along the edge of a whole wall dirt stays, for that is the corner of the room. Round things have no edges yet.
- **The reliefs lie in one picture with 18 layers or so,** as a shader may only be given 16 pictures in all, and the light needs 11.
- **Damp was mapped too weakly at first,** and moss went by the field alone: gardens were brown. Where a builder asks for much growth, it now grows whatever the field says.
- **Wear comes from use, damp from the plan.** The planner says how much hands and feet were in a room (`used` in `src/plan/wear.js`: `busy` in the room's file, and a little more for every door), and `raise/begin.js` makes dirt and wear follow it. What does not rust (cloth, paper, tiles, rubber, earth) has damp in the place where metal has rust (`set` in `ship/geo.js`), straight from the plan: cloth and plaster stain in a wet room, and wood rots there even without moss. The old look shows the use and the rot too, but no stains.
- **Paint** comes off sooner than other things wear, and where it is bare the steel rusts a little also in a dry room. Without that the walls looked only dirty beside the old ones.
- **Seen from afar an edge has no direction.** It is worked out from the difference between neighbouring dots, and where the edge is thinner than a dot that is chance: the ceiling of a cabin was full of small blocks. `edgeOf` lets it fade out there.
- **What it costs** on the computer (Iris Plus 655, 1920 x 900, flashlight on): 3.5 to 4.5 ms on a picture of 11 to 20. A walk through the ship at `medium` had 46 pictures of 1017 that took over 34 ms, without it 4. Of the cost the noise takes about half; wear and dirt, rust and moss share the rest, and none of them stands out. Leaving out the two finest noises saves 0.9 ms, throwing them away sooner only 0.3. The materials' own sums are in 32 bits also where the light is in 16: whether changing that helps can only be seen on a phone. **Not timed on a phone or tablet.**

## Close up

Every layer has a second picture, 20 to 35 cm wide, that fades in within 5 m: scratches, threads, pores (`CLOSE1` in `src/render/bake.js`). The idea is from the voxel engine. Before it the ordinary picture was simply read again 5.3 times smaller, and one saw tiny tiles inside the tiles. It costs nothing extra on walls and floors, because it replaces that read. The white housings read it only within 2.5 m, or a room full of machines gets 1 ms slower.

- Deck plate has it on the raised parts only. Pits made it look cast, and brushing over the grime between them made it look like wood.
- `Surfaces` must be on Fine. Phones use Ordinary, where nothing close up is drawn. What it would cost there has not been measured.

## Moss

The owner's rules: moss grows where the water is, never changes abruptly, and agrees wherever floor, wall, ceiling and things meet.

- `src/ship/moss.js` makes one map of the damp for every overgrown room. There are six ways of being damp (`KINDS`), such as from below, from above or along the walls. Leaks and burst pipes add to it.
- The map is painted onto the finished room by `dampen` and `even` at the end of `buildRoom`.
- So in an overgrown room `grow` on walls, floor and ceiling does not say how much moss there is. Only `grow: 0` still means none.
- On furniture, `grow` is the thing's own amount, plus 30% of what its surroundings have. Over .4 it looks like a hedge. .15 to .3 is right for large white things.
- Elsewhere `geo.growBase` is the usual `grow`: .5 for walls and floors, .16 for things.
- Neighbouring rooms ease to the same level at a door.
- Nothing large may stay spotless in an overgrown room (owner's decision).

## Rust and rot

- Rust uses the same map (`rustMap`): most under leaks, down the wall below them, above a waterline and along the floor.
- It only touches steel and CERAMIC `variant: 4`, and not in kept rooms, lifts, trams, bridges or tunnels.
- Wood does not rust. On TIMBER the same number says how rotten it is. Give personal wooden things `grow: 0` if they should stay nice.

## Dirt and patterns

- **The same chip on every plate:** the paint has few large chips. `press` in `geo.js` turns and mirrors the paint in eight ways, plate for plate. It costs nothing in the shader.
- **Wall over or under an opening** is drawn by `infill` (`src/ship/raise/infill.js`), never by a slab of its own: it goes on with the skirting, the two colours, the steel at the top or the tiles of the wall beside it.
- **Moss, rust, damp and grime are read in the corners of each triangle** and spread between them. A wide surface without corners in the middle loses them.
- **Repeating stains:** a baked texture may not contain large soft patterns, because they come back about once a metre. Large variation belongs in the shader's noise.
- **Things that move** remember where they were first seen (`mesh.rest`), or stains would slide over them like shadows. Rooms and water use their real place (`mesh.fixed`).
- **Planks:** tint them with `plank()`. For stones and wood, vary the brightness with one number, never each colour by itself: that looks like chewing gum.
- **Stains on cloth and china** come in groups (`spots`). An even spread looks like leopard skin.
- **Freezers:** `frost` in `raise/loot.js` whitens the finished room.
- No raised cushions of moss on floors: every shape tried looked like something dropped.
