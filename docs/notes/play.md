# Playing

What the player can do, what happens to him, and the menu. All in `src/game/` unless a path is given. Each file says at its top what it does. What the owner wants from survival stands at the end.

## Where things are

| About | Files |
|---|---|
| Walking, jumping, climbing, swimming | `player.js`, `dive.js` |
| Keyboard, mouse, touch | `input.js` |
| Hunger, warmth, toilet, illness, drink | `death.js` (`drain`), `warmth.js`, `body.js`, `stream.js`, `drink.js` |
| Death, and the record of all lives | `death.js`, `record.js` |
| Aims shown now and then | `goals.js` |
| What he carries | `pack.js` |
| Looking at and searching things | `deeds.js`, texts in `lore.js` |
| Things that move or break | `parts.js`, `shards.js` (glass), `panes.js` (windows) |
| Weapons | `arms.js`, `reload.js`, `loader.js`, `brass.js`, shapes in `src/ship/guns.js` |
| What a shot does | `impact.js`, `react.js`, `steam.js`, `gore.js`, marks in `src/render/scar.js` |
| Hiding, motion tracker | `hide.js`, `tracker.js` |
| Showers, laundry, fountains, water recycler | `showers.js`, `laundry.js`, `fountain.js`, `still.js` |
| Plants, fishing | `grow.js`, `fishing.js` |
| Computers | `src/computer/`, see [computers.md](computers.md); switching a dark one on: `boot.js` |
| Music, books, toys, balls, chalk, drawing | `tapes.js`, `parlour.js`, `books.js`, `windup.js`, `balls.js`, `chalk.js`, `sketch.js` |
| Crane, photo booth, microphone | `crane.js`, `booth.js`, `speak.js` |
| Diaries, notes, dreams, footprints | `lives.js`, `notes.js`, `dreams.js`, `prints.js`, `tracks.js` |
| Menu, help, map, test panel | `ui.js`, `help.js`, `map.js`, `dev.js` |

## Adding something

| New | Needs |
|---|---|
| something to look at | a `what` that nobody else uses, and a text in `LOOKS` (`lore.js`). If something can be done with it, a line in `SEARCH` (once) or `ACT` (as often as he likes) in `deeds.js` |
| something to carry | a line in `ITEMS` (`items.js`: name, weight, what it gives), a shape in `itemshapes.js`, an effect in `consume` (`taking.js`) if it does more than feed him, a place in the loot table (`src/ship/raise/loot.js`) |
| a gun | a line in `GUNS`, `LOOK`, `ARM` and a shape (`src/ship/guns.js`), a sound in `bang.js`, a reload in `reload.js` |
| a way to be hurt | `game.hurt(damage, from, who)`, and a text for `who` in `END` (`endings.js`). Otherwise it counts as wounds |
| a need | an aim in `GOALS` (`goals.js`) |
| something to count | `game.tally(name)`, and a line in `ROWS` or `MARKS` (`record.js`) |
| a menu page | a line in `TABS` or `OPTIONS` (`ui.js`), and a case in `game.menu` or `ui.options` |
| something nobody finds by himself | a line in `PARTS` (`help.js`) |
| an amount in the test panel | `OPT` (`src/ship/core.js`) and `DIAL` (`dev.js`). It may not move walls |

## The save

- Everything the player changed is in `game.save`. Raise `SAVE` in `save.js` when an old save no longer fits.
- Things in rooms are remembered by room and position.
- **The record of all lives is stored separately.** Write to it only with `keepLives({ ...lives(), ... })`, or the bobbleheads he collected are lost.
- The ship shows no trace of earlier lives.
- The cabin he has slept in twice becomes his home. Its furniture must not move.

## The body

- Only `warmth.js` changes his warmth over time, and only `body.js` handles the toilet and illness.
- Illness always comes from something he did, with a warning first and a cure. `pills` cure everything but venom. `meds` heal, and cure venom.
- What he sees while without drink (delirium) is never real, never on the tracker, and the game never says so.
- Messes are not saved, and are gone after 8 minutes.

## Carrying

A crowbar, one pistol and one bigger gun. From 14 kg he walks slower, at 22 kg nothing more fits. What he puts down stays where he left it.

## Weapons

The owner's decisions:

- Each gun has its own rounds. Which gun found rounds are for depends only on how rare they are, never on what he carries.
- With rounds left he changes the magazine right after the last shot. Only a gun with nothing left clicks. After two or three clicks he takes another weapon, or the crowbar. Empty guns are never drawn.
- The drum for the MP7 can be used once.
- Rates of fire are set by feel: MAC 950, MP7 700 a minute.
- The flash of quick fire should flicker.

Good to know:

- How far shots spread is `Arms.spread`. Tired, cold, drunk or hurt hands add to it through `shaky`. A new condition gets a term there.
- `Arms.cap(kind)` says how many rounds go in. Do not read `GUNS[kind].magSize` for that.
- Up to four shots fit in one picture, or a slow phone would make the fast guns slow.
- The crowbar feels for what is in front of it, so that it does not go through walls.

## What a shot does

A shot finds the first thing really drawn in its way (`find` in `impact.js`), with its material and what it belongs to. Then it leaves a mark and sets off what belongs to it. It may go on through thin things (`Arms.beyond`).

The owner's decisions:

- Only bullets leave holes and blood. The crowbar leaves scratches, and cracks in glass.
- Only metal throws sparks.
- Holes in one material are all the same size. Near an edge the mark is cut, not made smaller.
- Holes in walls stay 5 minutes, and go when he is not looking. Holes and cracks in screens and windows are saved.
- Only about every second straight hit goes into a gas bottle, and none at a slant. It bursts only if a bullet lands right beside a hole that still leaks.
- A muzzle held against a window knocks it out first. The next click shoots.

Good to know:

- What is kept inside a thing (water, gas, books, wiring) is given by `site.hold` where it is drawn.
- What a smooth thing is really made of comes from `src/ship/made.js`.
- Pipes and gas bottles empty only once. All holes in one drain the same pressure.
- Loose bits fall again if what they lie on is broken (`Parts.wake`).
- Windows between rooms have two panes, each whole, cracked, broken or gone. A window with the glass gone is a way in.
- A lit thing that cannot be shot out was probably drawn with `geo.tough` left on, or without `geo.lit`. Some are left out on purpose: fire, holograms, fish tanks, the tram and the lift.
- Materials for effects are drawn once behind the loading screen (`warm`), or the first shot shows nothing.

## Hints

Some things happen once in the whole game, or very seldom, and are **never explained**: wet footprints, an answer to a chalk sign, a figure in a mirror, a light that is on again, a watered plant. Do not add a text that explains them.

Diaries and notes tell of ordinary lives. Dreams and notes never say why he was left.

## Controls

- **Touch:** each finger is given its job where it lands: walking stick, looking around, or firing. The stick is only low on the left, and there is only ever one. Everything else turns the camera.
- **Buttons:** lamp and jump in the corner. Jump held is crouch. The hand shows only when something can be used, the weapon button only once he owns a weapon.
- **The size of the stick's area** can be set by the player (`setZone`), upright and sideways separately.
- **Ladders:** the action key takes hold, forward carries him along, back turns round (`src/game/climb.js`). He used to climb by looking up or down and walking, which nobody found out by themselves.

## The menu

- `panel` in `ui.js` draws every page. The look is in one block, "the menu", in `CSS`: no styles of their own in the pages.
- Long pages are made of sections that fold.
- While the menu is open the game stands still (`game.still`) and the sound is held, except at terminals.
- `news.js` is the "What's new" list.
- The help page says what one needs to get going, and nothing about what lives on board or what happened.

## What the owner asked for (26 December 2026)

All of it is built. It stands here because new things must fit it.

- Real death. The next life is completely fresh, on the same ship, with no trace of the one before, and begins in another suspension bay. Funny, fitting messages, one for each way to die. The camera drifts round the body.
- Aims ("find a weapon", "find something to drink") show when they come and when they are done, and after that only in the menu.
- Food from some of the plants, which grow back. Drinking from toilets: not every dispenser works, and it can make him ill. Warmth from a hot plate, slowly in any cosy room.
- The airlock takes two deliberate steps, and then he floats outside until restart is pressed.
- Seldom he must pee or poop: a warning in words first, then a bar that runs out. Accidents, new clothes, sickness with a cause, medicine, booze that makes him sway, passing out from lack of sleep.
- Looking at his own turd gives different texts ("I made that!"), and sometimes one can put a stick in it, which stays until it all goes away.
- Large weavers are venomous, small spiders stay harmless.
- Special things to collect, counts and achievements. These outlive him.
