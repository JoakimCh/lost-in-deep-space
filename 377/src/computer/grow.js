// The beds of a garden or a grow room as a tray of pictures: choose one, water it, turn its lamp. A second page shows
// what he has planted himself, wherever that is, and can send it water through the pipes.
import { BLACK, BRIGHT, DIM, TEXT, GREEN, ROWS } from './screen.js'
import { SEEDS, STAGE, stage, tend, MOIST } from '../game/grow.js'
import { roomById } from '../ship/layout.js'
import { ROOMNAME } from '../ship/plan.js'
import { percent } from '../lib/numbers.js'
import { diceFor } from '../lib/chance.js'
import { foot } from './pages.js'

const PLANTS = ['BEAN', 'FERN', 'TOMATO', 'IVY', 'BASIL', 'LEMON', 'UNKNOWN', 'MINT', 'ORCHID', 'POTATO', 'PEPPER']
const ACROSS = 4
const DOWN = 3

const moodOf = ({ water, light, odd }) =>
  water < 35 ? 'THIRSTY' : water > 96 ? 'PADDLING' : light < 30
    ? 'LEANING OVER'
    : light > 95
    ? 'SQUINTING'
    : odd || 'CONTENT'

// a plant of a few strokes, swaying. height 0 to 1
function plant(pen, x, y, height, seed, time, dry) {
  const dice = diceFor('drawn plant', seed)
  const leaves = 2 + Math.round(height * 5)
  const sway = Math.sin(time * .9 + seed) * 4 * height
  const top = y - 14 - height * 58
  const bend = dry ? 16 : 0
  pen.beginPath()
  pen.moveTo(x, y)
  pen.quadraticCurveTo(x, y - height * 34, x + sway + bend, top + bend)
  pen.stroke()
  for (let i = 1; i <= leaves; i++) {
    const share = i / leaves
    const side = i & 1 ? 1 : -1
    const long = (8 + dice.random() * 12) * (1.2 - share * .5)
    const leafX = x + (sway + bend) * share * share
    const leafY = y - (y - top) * share + bend * share
    pen.beginPath()
    pen.moveTo(leafX, leafY)
    pen.quadraticCurveTo(leafX + side * long * .5, leafY - 9 + bend * .6, leafX + side * long, leafY + 2 + bend * .5)
    pen.quadraticCurveTo(leafX + side * long * .5, leafY + 4, leafX, leafY)
    pen.fill()
  }
}

export function grow(computer) {
  const { sid, save, audio } = computer
  const dice = diceFor('plants', sid)
  // what one does here lasts for as long as the machine has power: until he leaves the ship's hour behind
  const beds = Array.from({ length: ACROSS * DOWN },
    (_, i) => ({ name: dice.pick(PLANTS), water: dice.whole(18, 90), light: dice.whole(20, 90),
      height: dice.between(.15, 1), seed: sid + i,
      odd: dice.pick(['', '', '', 'TOO HAPPY', 'HAS LEFT ITS POT', 'SINGING?', 'RESTING']) }))
  let at = 0
  let rain = 0
  const act = what => {
    const bed = beds[at]
    if (what === 'w') {
      if (save.ship.water < 3) return audio.beep(220)
      save.ship.water = percent(save.ship.water - .2)
      bed.water = Math.min(100, bed.water + 22)
      rain = 1.2
      audio.noise(null, .05, 1.1, 3400, .6, 'highpass', .3, .2)
    } else {
      bed.light = bed.light > 80 ? 20 : bed.light + 20
      audio.beep(500 + bed.light * 4)
    }
  }
  return {
    keys: [['◄', 'left'], ['▲', 'up'], ['▼', 'down'], ['►', 'right'], ['WATER', 'w'], ['LAMP', 'l'], ['YOURS', 'y']],
    draw(screen, time, dt) {
      const wide = screen.columns
      const bed = beds[at]
      screen.bar(0, BLACK, GREEN)
      screen.print(1, 0, 'GROW/2  PLANT CARE', BLACK, GREEN)
      screen.right(wide - 1, 0, `${beds.filter(one => one.water < 35).length} THIRSTY`, BLACK, GREEN)
      screen.print(2, 22, `BED ${at + 1}  ${bed.name}`, BRIGHT)
      screen.right(wide - 2, 22, moodOf(bed), BRIGHT)
      screen.print(2, 24, 'WATER')
      screen.meter(9, 24, 24, bed.water / 100)
      screen.print(2, 25, 'LAMP')
      screen.meter(9, 25, 24, bed.light / 100)
      screen.button(36, 24, 'W WATER IT', 'w')
      screen.button(36, 25, 'L TURN LAMP', 'l')
      screen.button(2, 27, 'Y  WHAT YOU HAVE PLANTED YOURSELF', 'y')
      foot(screen, 'LAST TALKED TO: 31,204 DAYS AGO')
      beds.forEach((_, i) => screen.area(1 + i % ACROSS * 13, 2 + Math.floor(i / ACROSS) * 6.5, 12, 6, '#' + i))
      screen.flush()
      const pen = screen.wipe(12, 24, 616, 318)
      beds.forEach((one, i) => {
        const x = 16 + i % ACROSS * 154
        const y = 28 + Math.floor(i / ACROSS) * 104
        one.water = Math.max(0, one.water - dt * .05)
        pen.globalAlpha = i === at ? 1 : .35
        pen.lineWidth = i === at ? 3 : 1.5
        pen.strokeRect(x, y, 144, 96)
        pen.globalAlpha = .12 + one.light / 260 // the lamp over it
        pen.beginPath()
        pen.moveTo(x + 52, y + 5)
        pen.lineTo(x + 92, y + 5)
        pen.lineTo(x + 122, y + 80)
        pen.lineTo(x + 22, y + 80)
        pen.fill()
        pen.globalAlpha = 1
        pen.lineWidth = 2
        pen.fillStyle = pen.strokeStyle = screen.inks[GREEN]
        plant(pen, x + 72, y + 82, one.height, one.seed, time, one.water < 35)
        pen.fillStyle = pen.strokeStyle = screen.inks[BRIGHT]
        pen.globalAlpha = .7
        pen.fillRect(x + 40, y + 82, 64, 9)
        if (i === at && rain > 0) {
          rain -= dt
          pen.globalAlpha = .9
          for (let j = 0; j < 14; j++) pen.fillRect(x + 24 + j * 7, y + 8 + (time * 190 + j * 37) % 72, 2, 7)
        }
        pen.globalAlpha = 1
      })
    },
    key(name) {
      if (name === 'left') at = (at + beds.length - 1) % beds.length
      if (name === 'right') at = (at + 1) % beds.length
      if (name === 'up') at = (at + beds.length - ACROSS) % beds.length
      if (name === 'down') at = (at + ACROSS) % beds.length
      if (name[0] === '#') at = +name.slice(1)
      if (name === 'w' || name === 'enter') act('w')
      if (name === 'l') act('l')
      if (name === 'y') computer.open(own(computer))
    }
  }
}

function own(computer) { // the seed boxes he has used
  const { save, audio } = computer
  const list = () => Object.entries(save.plots || {}).filter(([, plant]) => SEEDS[plant.kind]).slice(0, 8)
  let says = ''
  return { keys: [['WATER ALL', 'w']], draw(screen) {
    screen.bar(0, BLACK, GREEN)
    screen.print(1, 0, 'GROW/2  YOUR OWN', BLACK, GREEN)
    const plants = list()
    if (!plants.length) {
      screen.paragraph(2, 4, 'NOTHING OF YOURS IS GROWING. SEEDS COME IN PAPER PACKETS. ANY BOX OF EARTH WILL DO.')
    }
    plants.forEach(([key, plant], i) => {
      tend(plant, save.hours)
      const seed = SEEDS[plant.kind]
      const room = roomById(key.split(':')[0])
      const dry = save.hours - plant.watered > MOIST
      screen.print(2, 3 + i * 3, seed.name.toUpperCase(), BRIGHT)
      screen.print(16, 3 + i * 3, `${ROOMNAME[room?.type] || 'A ROOM'}, DECK ${room?.cy ?? '?'}`)
      screen.meter(2, 4 + i * 3, 20, plant.height / seed.height)
      screen.print(24, 4 + i * 3, `${STAGE[stage(plant)].toUpperCase()}${dry ? ', DRY' : ''}`, dry ? BRIGHT : DIM)
    })
    if (plants.length) screen.button(2, ROWS - 4, ' W  SEND THEM WATER ', 'w', BLACK, BRIGHT)
    if (says) screen.print(24, ROWS - 4, says, TEXT)
    foot(screen)
  }, key(name) {
    if (name !== 'w' && name !== 'enter') return
    const plants = list()
    const cost = plants.length * 1.5
    if (!plants.length) return
    if (save.ship.water < cost + 4) {
      says = 'THE PIPES ARE TOO LOW'
      return audio.beep(220)
    }
    save.ship.water = percent(save.ship.water - cost)
    for (const [, plant] of plants) tend(plant, save.hours).watered = save.hours
    says = 'SOMEWHERE A PIPE KNOCKS.'
    audio.knock(null, 2)
  } }
}
