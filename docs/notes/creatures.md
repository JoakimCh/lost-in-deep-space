# Animals, creatures and robots

Shapes are in `src/ship/`, behaviour in `src/game/`.

## Dangerous

| What | Files | How it lives |
|---|---|---|
| The brood | `brood.js` | egg layers and their young, only in nests. Hear better than they see, cannot open doors |
| Weavers | `weaver.js`, `lair.js`, `webs.js` | one large spider to some tunnel decks, and one of half the size in some of the ducts above the corridors. Feels steps and silk. The flashlight drives it into its hole, until a large one goes mad |
| Walkers | `walker.js`, `walkers.js` | tall figures with red eyes on patrol. Can be hidden from, and killed for good |

- Nests: `nestsOf` in `src/plan/infest.js`. Weavers: `src/ship/webs.js`. Walkers: `walkersAt` in `src/ship/plan.js`.
- **A weaver never crosses a fan or a ladder well,** so those are the way out. In the large tunnels it goes as far as `reach` finds, in a small duct as far as the straight piece in one corridor. Small ones only live in ducts along the ship (x), because the animal is bent round a tube that lies that way in its shader. The small ones never go mad: he can neither stand up nor run there.
- A ship with creatures has at least one weaver in a large tunnel. The amount follows the setting for creatures.
- There are no warning signs. Shells, claw marks, silk and bones are the warning, and they get more frequent closer by.
- What walkers are is never explained, in any text.
- Walkers also move through rooms that are not loaded, from door to door.

## Harmless

| What | Files | Good to know |
|---|---|---|
| Rats | `fauna.js`, `perch.js` | come and go through holes. They cannot climb: one high up was already there |
| Cats | `cats.js` | the one he has fed three times follows him. **Never hurt, never starve.** Bullets only scare them |
| Cockroaches, beetles, spiders | `crawl.js`, `insects.js` | walk on whatever is drawn |
| Birds | `birds.js` | in the great garden |

- `touch` in `crawl.js` finds the nearest drawn surface along a line. Use it for anything that must stand on or hold on to what is really there.
- Only `BUDGET` footholds are worked out in each picture.
- Shot small animals leave blood (`gore.js`). The crowbar never does.
- Once in the whole game the cat stares at something that is not there. Never explain it.

## Robots

| What | Files | Does |
|---|---|---|
| Scrubber, gardener | `bots.js`, `robots.js` | come out of hatches, clean and water |
| Collector | the same | fetches dead rats, about 25 seconds after they die |
| Welders | `welders.js` | six legs, on walls and ceilings |
| Rail arm | `rail.js`, `railarm.js` | goes along a rail and looks at things. In a robot bay it works on the robot on the table |
| Robot bay | `botbay.js` | docks, spare parts, the mending table. The robots standing in the docks are part of the furniture |

The owner's rules: robots are high tech and peaceful, with a white shell, dark glass and a line of light. No faces, hats or jokes. They never visibly repair anything, and stay peaceful when hit. Welders never stay long in one place, and only weld inside a torn wall.

**How welders find their way:** they plan on a coarse map of the wall, then feel the way once before setting off (`survey`). They climb over things up to 36 cm high. Whatever is higher is taken off the map, and they plan again. Feeling ahead in every picture would cost several times as much.
