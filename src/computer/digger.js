// DIGGER, as it looks and is played. The rules and the levels: diggerrules.js
import { BRIGHT, DIM, TEXT, RED, YELLOW, CYAN, PINK, WIDE } from './screen.js'
import { ACROSS, DOWN, Dig, levelOf } from './diggerrules.js'
import { over } from './games.js'
import { keepScore } from './scores.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('digger')
const FIELD = 22 // dots across, and two more high
const HIGH = 24
const LEFT = 12
const TOP = 50
const LIVES = 4
const POINTS = { gold: 250, held: 75, done: 1500 }

// the people, a letter for each pair of dots
const FIGURES = {
  run: ['...XX....', '...XX....', '....X....', '..XXXX...', '.X.XX.X..', 'X..XX..X.', '...XX....', '..XX.X...',
    '..X..X...', '.X....X..', 'XX....XX.', '.........'],
  pass: ['...XX....', '...XX....', '....X....', '...XXX...', '...XXX...', '...XXXX..', '...XX....', '...XXX...',
    '...X.X...', '..XX.X...', '..X..XX..', '.........'],
  climb: ['.X.XX....', '.X.XX.X..', '.XXXX.X..', '...XXXX..', '...XX....', '...XX....', '..XXXX...', '..X..X...',
    '..X..XX..', '..X......', '.XX......', '.........'],
  hang: ['X......X.', 'X..XX..X.', '.X.XX.X..', '..XXXX...', '...XX....', '...XX....', '...XX....', '..X.X....',
    '..X..X...', '.X...X...', '.........', '.........'],
  fall: ['X......X.', '.X.XX.X..', '..XXXX...', '...XX....', '...XX....', '...XX....', '..XXXX...', '..X..X...',
    '.X....X..', '.X....X..', '.........', '.........'],
  stand: ['...XX....', '...XX....', '....X....', '..XXXX...', '.X.XX.X..', '.X.XX.X..', '...XX....', '..XXXX...',
    '..X..X...', '..X..X...', '.XX..XX..', '.........']
}

// dot: how large each of its dots is
export function figure(pen, name, x, y, turned, hat, dot = 2) {
  FIGURES[name].forEach((line, row) => {
    for (let i = 0; i < 9; i++) {
      if (line[turned ? 8 - i : i] === 'X') pen.fillRect(x + dot * (i + 1), y + row * dot, dot, dot)
    }
  })
  if (hat) pen.fillRect(x + (turned ? 6 : 4), y + (name === 'climb' || name === 'hang' ? 2 : 1), 12, 3)
}

// what stands still is painted once, and again when something has been dug or has closed
function paint(pen, screen, fields) {
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, WIDE, DOWN * HIGH)
  fields.forEach((sign, place) => {
    const x = LEFT + place % ACROSS * FIELD
    const y = Math.floor(place / ACROSS) * HIGH
    if (sign === '#') {
      pen.fillStyle = screen.inks[RED]
      pen.fillRect(x, y, 13, 10)
      pen.fillRect(x + 15, y, 7, 10)
      pen.fillRect(x, y + 12, 5, 10)
      pen.fillRect(x + 7, y + 12, 15, 10)
    } else if (sign === '=') {
      pen.fillStyle = screen.inks[DIM]
      pen.fillRect(x, y, FIELD, HIGH - 2)
      pen.fillStyle = '#000'
      pen.fillRect(x + 3, y + 3, 2, 2)
      pen.fillRect(x + 17, y + 17, 2, 2)
    } else if (sign === 'H') {
      pen.fillStyle = screen.inks[CYAN]
      pen.fillRect(x + 3, y, 3, HIGH)
      pen.fillRect(x + 16, y, 3, HIGH)
      for (const rung of [4, 12, 20]) pen.fillRect(x + 6, y + rung, 10, 2)
    } else if (sign === '-') {
      pen.fillStyle = screen.inks[TEXT]
      pen.fillRect(x, y + 2, FIELD, 2)
    }
  })
}

export function digger(computer) {
  const { sid, audio } = computer
  const still = document.createElement('canvas')
  still.width = WIDE
  still.height = DOWN * HIGH
  const stillPen = still.getContext('2d', { willReadFrequently: true })
  let number = 1
  let left = LIVES
  let score = 0
  let dig
  let level
  let wish = ''
  let waits = true
  let pause = 0
  let end = false
  const start = () => {
    dig = new Dig(level, number, luck)
    wish = ''
    waits = true
    pause = 0
  }
  const load = () => {
    level = levelOf(number, (...words) => diceFor('dug', sid, ...words))
    start()
  }
  const reset = () => {
    number = 1
    left = LIVES
    score = 0
    end = false
    load()
  }
  reset()
  const heard = {
    gold: () => {
      score += POINTS.gold
      audio.beep(880)
      audio.tone(null, .03, .1, 1320, 1320, 'square', .1, .005, .07)
    },
    dig: () => audio.noise(null, .07, .22, 700, .9, 'bandpass', .15, .01, 240),
    held: () => {
      score += POINTS.held
      audio.tone(null, .05, .25, 300, 150, 'square', .1)
    },
    buried: () => {
      score += POINTS.held
      audio.tone(null, .06, .3, 140, 70, 'square', .1)
    },
    open: () =>
      [523, 659, 784, 1046].forEach((pitch, i) => audio.tone(null, .04, .12, pitch, pitch, 'square', .1, .005, i * .09))
  }
  const lost = () => {
    audio.tone(null, .08, .7, 420, 60, 'square', .1)
    if (--left) return start()
    end = true
    keepScore('DIGGER', score)
  }
  return { quiet: true, keys: () =>
    end
      ? [['AGAIN', 'enter']]
      : [['◄', 'left'], ['►', 'right'], ['▲', 'up'], ['▼', 'down'], ['DIG ◄', 'z'], ['DIG ►', 'x'], ['GIVE UP', 'r']],
    draw(screen, time, dt) {
      if (!end && !waits && dig.state === 'runs') {
        dig.step(dt, wish)
        for (const what of dig.events.splice(0)) heard[what]()
      }
      if (!end && dig.state !== 'runs') { // a moment to see what happened
        if (!pause && dig.state === 'done') {
          score += POINTS.done
          audio.beep(1200)
        }
        pause += dt
        if (pause > 1.1) {
          if (dig.state === 'dead') lost()
          else {
            number++
            load()
          }
        }
      }
      screen.print(1, 0, 'DIGGER', YELLOW)
      screen.print(10, 0, `LEVEL ${number}`)
      screen.print(21, 0, '♥'.repeat(left), RED)
      screen.right(39, 0, score, BRIGHT)
      const gold = dig.left
      screen.print(1, 1, gold ? `GOLD LEFT ${gold}` : 'UP AND OUT!', gold ? DIM : BRIGHT)
      if (waits) screen.middle(28, 'Z AND X DIG   ARROWS RUN   R GIVES UP', DIM)
      if (end) over(screen, 'DIGGER', score)
      screen.flush()
      if (end) return
      const pen = screen.wipe(0, 48, WIDE, 392)
      if (dig.changed) {
        paint(stillPen, screen, dig.fields)
        dig.changed = false
      }
      pen.drawImage(still, 0, TOP)
      const spot = place => [LEFT + place % ACROSS * FIELD, TOP + Math.floor(place / ACROSS) * HIGH]
      pen.fillStyle = screen.inks[RED] // a hole about to close
      for (const [place, open] of dig.holes) {
        if (open < 4.7) continue
        const [x, y] = spot(place)
        const high = (open - 4.7) / .7 * 22
        pen.fillRect(x, y + 22 - high, FIELD, high)
      }
      pen.fillStyle = screen.inks[YELLOW]
      for (const place of dig.gold) {
        const [x, y] = spot(place)
        pen.fillRect(x + 5, y + 12, 12, 10)
        pen.fillRect(x + 7, y + 10, 8, 2)
        pen.fillStyle = '#000'
        pen.fillRect(x + 7, y + 14, 3, 2)
        pen.fillStyle = screen.inks[YELLOW]
      }
      const people = (one, ink, hat) => {
        const [x, y] = dig.placeOf(one)
        const sign = dig.fields[one.y * ACROSS + one.x]
        const step = Math.floor(one.steps * 2.6) % 2
        const name = one.falls ? 'fall' : sign === '-' ? 'hang' : one.dy || sign === 'H' && !one.dx ? 'climb' : one.dx
          ? step ? 'run' : 'pass'
          : 'stand'
        pen.fillStyle = screen.inks[ink]
        const turned = name === 'climb' || name === 'hang' ? step : one.face < 0
        const trembles = one.held > 0 && one.held < .8 ? Math.sin(time * 50) * 2 : 0
        figure(pen, name, LEFT + x * FIELD + trembles, TOP + y * HIGH - 1, turned, hat)
        if (one.gold) {
          pen.fillStyle = screen.inks[YELLOW]
          pen.fillRect(LEFT + x * FIELD + 9, TOP + y * HIGH + 8, 4, 4)
        }
      }
      for (const guard of dig.guards) if (guard.away <= 0) people(guard, PINK, true)
      if (dig.state !== 'dead' || Math.floor(time * 10) % 2) people(dig.man, BRIGHT, false)
      if (dig.digging > 0) { // dust
        pen.fillStyle = screen.inks[TEXT]
        const x = LEFT + (dig.man.x + dig.man.face) * FIELD
        for (let i = 0; i < 9; i++)
          pen.fillRect(x + luck.random() * 20, TOP + dig.man.y * HIGH + 12 + luck.random() * 14, 3, 3)
      }
      if (waits && time % .7 < .4) {
        pen.strokeStyle = screen.inks[BRIGHT]
        const [x, y] = spot(dig.man.y * ACROSS + dig.man.x)
        pen.strokeRect(x - 2, y - 3, FIELD + 4, HIGH + 4)
      }
    }, key(name) {
    if (end) return (name === 'enter' || name === 'space') && reset()
    const way = { w: 'up', a: 'left', s: 'down', d: 'right' }[name] || name
    if (['left', 'right', 'up', 'down'].includes(way)) {
      wish = way
      waits = false
    }
    if (name === 'z' || name === 'y' || name === 'q' || name === ',') {
      waits = false
      dig.dig(-1)
    }
    if (name === 'x' || name === 'e' || name === '.') {
      waits = false
      dig.dig(1)
    }
    if (name === 'space') wish = ''
    if (name === 'r' && dig.state === 'runs' && !waits) dig.state = 'dead'
  }, release(name) {
    if (({ w: 'up', a: 'left', s: 'down', d: 'right' }[name] || name) === wish) wish = ''
  } }
}
