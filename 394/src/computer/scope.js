// A round tube with a beam that never rests. It listens to the pipes and the deck; and with its two knobs a pump that
// runs out of step can be brought back.
import { BRIGHT, DIM, HIGH, WIDE } from './screen.js'
import { deckOf } from './facts.js'
import { percent, TAU } from '../lib/numbers.js'
import { diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('scope')
const MIDDLE_X = WIDE / 2
const MIDDLE_Y = HIGH / 2
const RADIUS = 214
const CHANNELS = ['AIR FLOW', 'LOAD', 'COOLANT', 'BUS B', 'CORE TEMP', 'PRESSURE', 'NOISE', 'TIDE']
const REST = 6 // hours until the same pump can be out of step again

function raster(pen) { // the lines etched into the glass
  pen.globalAlpha = .16
  pen.lineWidth = 1
  for (let i = -4; i <= 4; i++) {
    const at = i * 50
    const half = Math.sqrt(Math.max(0, RADIUS * RADIUS - at * at))
    pen.beginPath()
    pen.moveTo(MIDDLE_X + at, MIDDLE_Y - half)
    pen.lineTo(MIDDLE_X + at, MIDDLE_Y + half)
    pen.moveTo(MIDDLE_X - half, MIDDLE_Y + at)
    pen.lineTo(MIDDLE_X + half, MIDDLE_Y + at)
    pen.stroke()
  }
  pen.globalAlpha = 1
  pen.lineWidth = 2.5
}

export function scope(computer) {
  const { sid, save, audio, game } = computer
  const dice = diceFor('charts', sid)
  const channels = dice.shuffle([...CHANNELS]).slice(0, 3).map(name => ({ name, slow: dice.between(.8, 2.6),
    fast: dice.between(5, 14), rough: dice.between(.02, .22), high: dice.between(.4, .8) })
  )
  const pump = dice.pick(['water', 'air', 'heat'])
  const want = [dice.whole(1, 4), dice.whole(2, 5)]
  if (want[0] === want[1]) want[1]++
  let mode = 'listen'
  let channel = 0
  const knobs = [2.5, 3.5]
  let held = 0
  let won = 0
  let steps = [] // somebody walks: [angle, distance, time left]
  let walk = 0
  let sweep = 0
  const ready = () => save.hours - ((save.pumps ||= {})[sid] ?? -99) > REST
  const names = [['1', 'PIPES', 'listen'], ['2', 'DECK', 'deck'], ['3', 'PUMP', 'pump']]
  return {
    keys:
      () => [...names.map(([key, words]) => [words, key]),
        ...(mode === 'pump' ? [['A-', 'left'], ['A+', 'right'], ['B-', 'down'], ['B+', 'up']] : [['NEXT', 'right']])],
    draw(screen, time, dt) {
      const words = mode === 'listen'
        ? channels[channel].name
        : mode === 'deck'
        ? `DECK ${deckOf(game.player.pos)}`
        : `${pump.toUpperCase()} PUMP`
      names.forEach(([key, name, which], i) =>
        screen.button([11, 18, 24][i], 26, name, key, which === mode ? BRIGHT : DIM)
      )
      screen.middle(3, words, BRIGHT)
      if (mode === 'listen') screen.button(13, 24, 'NEXT SIGNAL ►', 'right', DIM)
      if (mode === 'pump') {
        if (won || !ready()) screen.middle(24, won ? 'IN STEP. IT WILL HOLD A WHILE' : 'IN STEP', BRIGHT)
        else {
          ;[[10, '◄', 'left'], [14, '►', 'right'], [24, '▼', 'down'], [28, '▲', 'up']].forEach(([column, words, key]) =>
            screen.button(column, 23, words, key, BRIGHT)
          )
          screen.print(12, 23, 'A', BRIGHT)
          screen.print(26, 23, 'B', BRIGHT)
          screen.middle(24, held > 0 ? 'HOLD IT THERE' : 'MAKE IT STAND STILL', held > 0 ? BRIGHT : DIM)
        }
      }
      if (mode === 'deck') screen.middle(24, steps.length ? '2 REGISTERED' : '1 REGISTERED', DIM)
      screen.flush()
      const pen = screen.wipe(0, 72, WIDE, 292)
      pen.save()
      pen.beginPath()
      pen.rect(0, 72, WIDE, 292)
      pen.clip()
      raster(pen)
      if (mode === 'listen') {
        const one = channels[channel]
        pen.beginPath()
        for (let i = 0; i <= 420; i += 2) {
          const place = (i - 210) / 100
          const value = Math.sin(place * one.slow + time * 2.1) * one.high +
            Math.sin(place * one.fast + time * 3.4) * .24 +
            (luck.random() - .5) * one.rough
          pen.lineTo(MIDDLE_X - 210 + i, MIDDLE_Y - value * 92)
        }
        pen.stroke()
      } else if (mode === 'deck') {
        const before = sweep
        sweep = (sweep + dt * 1.5) % TAU
        for (let i = 0; i < 26; i++) {
          pen.globalAlpha = (1 - i / 26) * .7
          pen.beginPath()
          pen.moveTo(MIDDLE_X, MIDDLE_Y)
          pen.lineTo(MIDDLE_X + Math.cos(sweep - i * .018) * RADIUS, MIDDLE_Y + Math.sin(sweep - i * .018) * RADIUS)
          pen.stroke()
        }
        for (const ring of [70, 140, 210]) {
          pen.globalAlpha = .3
          pen.beginPath()
          pen.arc(MIDDLE_X, MIDDLE_Y, ring, 0, 7)
          pen.stroke()
        }
        pen.globalAlpha = 1
        pen.fillRect(MIDDLE_X - 4, MIDDLE_Y - 4, 8, 8)
        // now and then a second pair of feet, some way off. They stop when the beam has found them
        if (time > 9 && !steps.length && luck.chance(dt * .04)) {
          walk = luck.random() * TAU
          steps = [[walk, 150, 14]]
        }
        for (const step of steps) {
          step[2] -= dt
          step[1] -= dt * 5
          const seen = (sweep - step[0] + TAU) % TAU
          if (before <= step[0] && sweep > step[0]) audio.beep(1300)
          pen.globalAlpha = Math.max(0, 1 - seen / 4)
          pen.beginPath()
          pen.arc(MIDDLE_X + Math.cos(step[0]) * step[1], MIDDLE_Y + Math.sin(step[0]) * step[1], 7, 0, 7)
          pen.fill()
        }
        steps = steps.filter(step => step[2] > 0)
        pen.globalAlpha = 1
      } else {
        const done = won || !ready()
        const [first, second] = done ? want : knobs
        // the figure turns as long as the two do not fit together
        const off = done ? 0 : Math.abs(first - want[0]) + Math.abs(second - want[1])
        const drift = time * off * 2.4
        pen.beginPath()
        for (let i = 0; i <= 400; i++) {
          const turn = i / 400 * TAU
          pen.lineTo(MIDDLE_X + Math.sin(turn * first + drift) * 175, MIDDLE_Y + Math.sin(turn * second + .6) * 118)
        }
        pen.stroke()
        if (!done) {
          held = off < .06 ? held + dt : 0
          if (held > 1.6) {
            won = 1
            save.pumps[sid] = save.hours
            save.ship[pump] = percent(save.ship[pump] + 8)
            audio.clunk(null)
            audio.tone(null, .07, 1.6, 70, 92, 'triangle', .5, .3)
          }
        }
      }
      pen.restore()
    },
    key(name) {
      const picked = names.find(([key]) => key === name)
      if (picked) mode = picked[2]
      if (mode === 'listen' && (name === 'right' || name === 'enter')) channel = (channel + 1) % channels.length
      if (mode === 'listen' && name === 'left') channel = (channel + channels.length - 1) % channels.length
      if (mode === 'pump' && !won && ready()) {
        const turn = { left: [0, -.25], right: [0, .25], down: [1, -.25], up: [1, .25] }[name]
        if (turn) {
          const limit = [5, 6.5][turn[0]]
          const value = knobs[turn[0]] + turn[1]
          knobs[turn[0]] = value > limit ? 1 : value < 1 ? limit : value
          audio.tone(null, .02, .05, 200 + knobs[turn[0]] * 90, 200 + knobs[turn[0]] * 90, 'triangle', .2)
        }
      }
    }
  }
}
