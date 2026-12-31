# The ship's computers

When he uses a computer, the game shows its monitor close up. Everything about that is in `src/computer/`. What stands in the room, and which system it runs, is in `src/ship/screens.js`.

**The wish (owner, 31 December 2026):** it looks like a real old computer, and not all of them offer the same.

## How it hangs together

| File | What |
|---|---|
| `index.js` | sitting down: picks the program for the system, and starts it. The list of all systems |
| `computer.js` | one computer in use: the window, keys, taps, and the programs that lie on top of each other |
| `screen.js` | the picture before it reaches the glass: 640 x 480 dots, letters in fields |
| `letters.js` | the letters, drawn dot by dot |
| `tube.js` | the curved glass, its glow, and the case round it. One shader |
| `cases.js` | what is printed, screwed and stuck on the case |
| `pages.js` | a page of text and a list to choose from, for every machine |
| `facts.js` | what the machines know about the ship: the nearest of everything, robots, broken boxes, held doors |
| `games.js`, `digger.js`, `crates.js` | the games on the home computers. The rules and levels of DIGGER: `diggerrules.js` |
| `scores.js` | the best scores of the whole ship |
| the others | one file for each system, and `camera.js`, `startup.js` |

## The systems

| System | Works by | Changes in the game |
|---|---|---|
| `ship` | typing commands. Each node has only some of them | calls a robot, opens a dead door, hails all decks |
| `ring` | moving bars between four tanks | moves power, air, water and heat: 10 leave, 7 arrive |
| `own` | a home computer: BASIC, a tape with three of the six games and something else | high scores |
| `med` | questions and answers | some have a drawer with a medicine, once, for whoever is ill or hurt |
| `grow` | choosing beds | sends water to what he has planted himself, wherever it is |
| `dump` | walking through memory, and a lock to crack | the plan of the section on his map, or a note |
| `trend` | a round tube with two knobs | a pump brought into step gives 8 % to its system, once in six hours |
| `chart` | pages with three figures. Some numbers are on no list | |
| `desk` | a card file, a sheet of paper, forms | what he types may be answered, hours later |
| `books` | a catalogue | books he reads there count as read |

Which rooms have which is `screens` in the room's file.

## Adding a program

A program is a plain object. `draw` writes the whole page anew in every picture; only fields that changed are painted.

```js
import { BRIGHT } from './screen.js'
import { foot } from './pages.js'

const greeting = computer => ({
  keys: [['WAVE', 'w']], // what stands on the keys under the glass on a phone
  draw(screen, time) {
    screen.print(2, 4, 'HELLO', BRIGHT)
    screen.button(2, 6, 'W  WAVE BACK', 'w') // a tap on it presses w
    foot(screen)
  },
  key(name) {
    if (name === 'w') computer.audio.beep(880)
  }
})
```

- `computer.open(program)` puts another one on top, `swap` takes its place, Escape goes back.
- For a drawing: write the letters, call `screen.flush()`, then `const pen = screen.wipe(x, y, wide, high)` and draw with it.
- `screen.limit = time * 40` lets letters come one after the other.
- `types: true` when he can type words. A phone then offers its keyboard.
- Everything must work with taps alone, and in 40 letters on the large machines or 53 on the others.
- A new system goes in the list in `index.js`, in `picture` and `FOR` in `src/ship/screens.js`, and in `screens` of some rooms.

## The games

STOW is like Tetris, SNAKE like Snake, LANDER like Lunar Lander, BRICKS like Breakout, DIGGER like Lode Runner, CRATES like Sokoban. Names, levels and pictures are our own.

- **All home computers share one table of scores, and it outlives him** (owner's wish). It is kept with the record of his lives (`lives().scores`). An earlier life stands there as LIFE 1, LIFE 2. SCORES in BASIC shows it.
- **DIGGER:** the first three levels are drawn, the others are invented by dice, different on every machine. `fair` in `diggerrules.js` only lets through levels where all gold and the way out can be reached from every place he can get to, so there is no trap. Tried: 154 levels, all finished by a simple player.
- **CRATES:** the rooms were found by a search that goes backwards from the solved room, and solved again from the front. The number beside each is the fewest pushes there are.
- A program that wants keys to be held gets `release(name)` when one is let go. On a phone it works for the keys and for a finger that slides over the glass.

## Good to know

- **The case close up is the one in the room** (`caseOf` in `src/ship/screens.js`): red, wooden, cream or grey on a desk, a round tube for `trend`, flat and white in a wall.
- One tube has one colour (`hue`), as in the room. `colour` is for some home computers and information screens.
- What one machine keeps is in the save by its number: `cracked`, `pumps`, `drawers`, `sheets`, `signed`. How far he is in CRATES (`warehouse`) counts on all of them.
- The game stands still meanwhile, so `after()` of the game's clock does not run. Programs count time themselves.
- Scan lines and the three colours of a tube fade out on small windows, where they would only make a pattern.
- The texts follow the rules of the story: nobody says why he was left, and hints are never explained.
- `node tools/bench/computers.mjs` presses keys on all of them and takes pictures.
