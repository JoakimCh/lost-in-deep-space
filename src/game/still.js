// The water recycler (shape: src/ship/still.js). He pees into it, and in forty seconds it is water. Nothing is stored
// but when he started and how much: save.still[room|number] = [hour, amount 0-1, whose]
import { MATERIAL } from '../ship/geo.js'
import { GLASS } from '../ship/still.js'
import { Bits } from './drips.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('still')
const FILL = 6
const BOIL = 20
const DONE = 40
const FULL = .82
const SMOOTH = { rust: 0, grow: 0, variant: 2 }
const CLEAN = { rust: 0, grow: 0 }
const clamp = v => Math.max(0, Math.min(1, v))
const pick = list => luck.pick(list)
const cyl = (layer, tint, options) => geo =>
  geo.set(layer, tint, options).lathe(0, 0, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 26)
const ball = (layer, tint, options) => geo => geo.set(layer, tint, options).blob(0, 0, 0, 1, 1, 1, 8, 0)

export class Still {
  constructor(game) {
    this.game = game
    const renderer = game.renderer
    this.herds = {
      pee: new Bits(renderer, 6, cyl(MATERIAL.GLOW, [.72, .5, .05], CLEAN)),
      mid: new Bits(renderer, 6, cyl(MATERIAL.GLOW, [.6, .56, .36], CLEAN)),
      clean: new Bits(renderer, 6, cyl(MATERIAL.GLOW, [.3, .46, .52], CLEAN)),
      drop: new Bits(renderer, 24, ball(MATERIAL.CERAMIC, [.95, .62, .05], SMOOTH)),
      wet: new Bits(renderer, 24, ball(MATERIAL.CERAMIC, [.6, .8, .88], SMOOTH)),
      air: new Bits(renderer, 60, ball(MATERIAL.CERAMIC, [1.25, 1.1, .6], SMOOTH)),
      heat: new Bits(renderer, 6, cyl(MATERIAL.GLOW, [.8, .3, .06], CLEAN)),
      lamp: new Bits(renderer, 9, ball(MATERIAL.GLOW, [.2, .75, .35], CLEAN))
    }
    this.blip = 0
  }

  key(u) {
    return `${u.room.id}|${u.number}`
  }

  state(u) { // seconds since he started, and how much. One in four was left ready by somebody
    const still = this.game.save.still ||= {}
    const fall = still[this.key(u)]
    const stream = this.game.stream.on
    if (stream?.aim?.use === u) {
      return { time: 0, fill: stream.in / 100, own: 1, live: this.game.elapsed - stream.seen < .25 ? 2 : 1 }
    }
    if (fall) return fall[1] ? { time: (this.game.save.hours - fall[0]) * 150, fill: fall[1], own: 1 } : null
    return chanceOf('somebody at the still', u.room.room.seed) < .25 ? { time: 1e9, fill: .7, own: 0 } : null
  }

  target(use) {
    const game = this.game
    const save = game.save
    const still = this.state(use)
    const say = (text, seconds = 6) => game.ui.say(text, seconds)
    if (still && this.pour?.use === use) {
      return { label: 'Water recovery', sub: 'Filling the cup', act: () => {} }
    }
    if (still && still.time >= DONE) {
      return { label: 'Drink', sub: still.own ? 'It was yours to begin with' : 'Somebody left this ready', act: () =>
        this.drink(use, still) }
    }
    if (still) {
      return {
        label: 'Water recovery',
        sub: still.time < FILL
          ? 'Filling'
          : still.time < BOIL
          ? `Boiling, ${Math.round((still.time - FILL) / (BOIL - FILL) * 100)}%`
          : `Filtering, ${Math.round((still.time - BOIL) / (DONE - BOIL) * 100)}%`,
        act: () =>
          say(
            pick(['It is not ready. You are in no position to hurry it.',
              'You watch the yellow go up and come out as something else. You have known people like that.',
              'It bubbles. You try to think of it as chemistry.'])
          )
      }
    }
    return { label: 'Pee', sub: 'Only what hits the funnel', act: () => {
      const v = (save.pee || 0) / 100
      if (v < .15) {
        return say(
          pick(['You stand there. Nothing. You have never felt so watched by a machine.',
            'Not a drop. Drink something, and come back.'])
        )
      }
      game.audio.clunk(use.worldPos)
      save.still[this.key(use)] = [save.hours, 0, 1]
      game.stream.start({ kind: 'funnel', use, reach: .084, at: use.fun.map((v, i) => v + use.room.origin[i]) })
    } }
  }

  caught(u, v, acc) { // what hit the funnel is what there is to drink
    const game = this.game
    const save = game.save
    const say = text => game.ui.say(text, 7)
    if (v < .05) {
      return say(
        v > .003
          ? 'A few drops in the bottom of the glass. The machine does not find it worth its while.'
          : 'None of it went in. The machine waits. It has all the time in the world.'
      )
    }
    save.still[this.key(u)] = [save.hours - FILL / 150, Math.min(1, v), 1]
    say(
      acc > .9
        ? pick(['Almost every drop. The glass is a good colour. You think it is a good colour.',
          'It is warm, it is yellow, and it is on display.'])
        : acc > .4
        ? 'Some of it went in. The rest of your drinking water is on the floor.'
        : 'A finger’s breadth in the glass, and wet boots. You were aiming for the other way round.'
    )
    game.store()
  }

  drink(use, still) {
    const game = this.game
    const save = game.save
    if (this.pour) return
    this.pour = { use, fill: still.fill, own: still.own, time: 0 }
    game.audio.noise(use.worldPos, .1, 1.6, 900, 1.2, 'bandpass', .3, .1, 1700)
  }

  drunk({ use, fill, own }) {
    const game = this.game
    const save = game.save
    save.still[this.key(use)] = [save.hours, 0, 1]
    save.water = Math.min(100, save.water + 2 + fill * 34)
    game.tally('drunk')
    for (let i = 0; i < 3; i++) {
      after(() => game.audio.noise(null, .1, .12, 420 - i * 30, 1.4, 'lowpass', .05, .02), i * 260)
    }
    if (!own) {
      return game.ui.say('It is cold and clean. You wonder whose it was, and then you stop wondering.', 7)
    }
    const times = game.tally('recycled')
    game.ui.say(
      times === 1
        ? 'It tastes of nothing at all. It is the cleanest water you have had on this ship.\nYou will tell nobody.'
        : pick(['A good year.', 'Round and round it goes.',
          'You raise the cup to the machine. It has seen you at your worst.',
          'You and the ship have this in common now: nothing is thrown away.']),
      8
    )
    game.store()
  }

  update(dt) {
    const game = this.game
    const herds = this.herds
    const pos = game.player.pos
    const origin = game.renderer.origin
    const audio = game.audio
    for (const key in herds) herds[key].list.length = 0
    if (this.pour) {
      const pour = this.pour
      pour.time += dt
      if (game.world.rooms.get(pour.use.room.id) !== pour.use.room) {
        this.pour = null
      } else if (pour.time > 2) {
        this.pour = null
        this.drunk(pour)
      }
    }
    for (const room of game.world.rooms.values()) {
      if (game.world.visible.has(room.id)) {
        for (const use of room.uses) {
          if (use.type !== 'recycler') continue
          const far = Math.hypot(use.worldPos[0] - pos[0], use.worldPos[1] - pos[1], use.worldPos[2] - pos[2])
          if (far > 16) continue
          const still = this.state(use)
          const inShip = point => point.map((v, i) => v + room.origin[i])
          const lamp = i => {
            const points = inShip(use.lamps[i])
            herds.lamp.list.push([...points, .009, .009])
          }
          if (!still) continue
          const { time, fill } = still
          const full = FULL * fill
          const boil = clamp((time - FILL) / (BOIL - FILL))
          const filtered = clamp((time - BOIL) / (DONE - BOIL))
          const raw = full * (still.live ? 1 : clamp(time / FILL)) * (1 - boil)
          const boiled = full * .9 * clamp((time - FILL - 3) / (BOIL - FILL - 3)) * (1 - filtered)
          const pour = this.pour?.use === use ? clamp(this.pour.time / 1.8) : 0
          const clean = full * .84 * clamp((time - BOIL - 2) / (DONE - BOIL - 2)) * (1 - pour)
          const at = use.at.map(inShip)
          const elapsed = game.elapsed
          const levels = [raw, boiled, clean]
          const set = (i, herd) => {
            if (levels[i] > .004) herd.list.push([...at[i], GLASS[i][1] - .0025, levels[i] * GLASS[i][2]])
          }
          set(0, herds.pee)
          set(1, herds.mid)
          set(2, herds.clean)
          if (time < FILL + .4) {
            lamp(0)
          } else if (time < BOIL) {
            lamp(1)
          } else {
            lamp(2)
          }
          if (time > DONE && Math.sin(elapsed * 2.5) < -.6) herds.lamp.list.pop()
          const top = i => at[i][1] + GLASS[i][2]
          const surfaceOf = i => at[i][1] + levels[i] * GLASS[i][2]
          const fall = (i, drop, rows, size) => {
            for (let j = 0; j < rows; j++) {
              const fallen = (elapsed * 1.7 + j / rows) % 1
              const y = top(i) - fallen * fallen * (top(i) - surfaceOf(i))
              drop.list.push([at[i][0], y, at[i][2], size, size * 1.5])
            }
          }
          if (still.live ? still.live > 1 : time < FILL) {
            const y = surfaceOf(0)
            const height = top(0) - y
            herds.pee.list.push([at[0][0], y, at[0][2], .0045 + Math.sin(elapsed * 23) * .0006, height])
            fall(0, herds.drop, 2, .006)
          }
          const froth = (i, rows, pace) => {
            const [, round, height] = GLASS[i]
            for (let j = 0; j < rows; j++) {
              const jitter = Math.sin(j * 12.9) * .5 + .5
              const fallen = (elapsed * pace * (.6 + jitter * .7) + j * .37) % 1
              const width = j * 2.4 + Math.sin(elapsed * 3 + j) * .15
              const radius = round - .0015
              const size = .0018 + .0028 * jitter * (.5 + fallen)
              herds.air.list.push([at[i][0] + Math.sin(width) * radius, at[i][1] + fallen * levels[i] * height,
                at[i][2] + Math.cos(width) * radius, size, size])
            }
          }
          if (time > FILL && time < BOIL) {
            herds.heat.list.push([at[0][0], at[0][1] - .034, at[0][2], GLASS[0][1] + .0175, .006])
            if (raw > .03) froth(0, 26, 1.5)
            fall(1, herds.drop, 3, .004)
          }
          if (time > FILL + 4 && boiled > .03) froth(1, 14, .8)
          if (time > BOIL && time < DONE) fall(2, herds.wet, 3, .004)
          if (pour > 0 && pour < 1) {
            const points = inShip(use.tap)
            herds.clean.list.push([points[0], points[1] - .185, points[2], .004, .185])
          }
          if (far < 9 && time < DONE + .5 && (this.blip -= dt) < 0) {
            this.blip = time < BOIL ? .09 + luck.random() * .16 : .5 + luck.random() * .3
            if (time > FILL && time < BOIL) {
              audio.tone(use.worldPos, .02 + luck.random() * .025, .06, 240 + luck.random() * 260,
                520 + luck.random() * 300, 'sine', .3, .004)
            } else if (time > BOIL && time < DONE) {
              audio.tone(use.worldPos, .035, .06, 900 + luck.random() * 200, 1700, 'sine', .4, .002)
            } else if (time >= DONE) audio.noise(use.worldPos, .14, .05, 1700, 2, 'bandpass', .3, .002)
          }
        }
      }
    }
    for (const key in herds) {
      if (herds[key].list.length || herds[key].geometry.instanceCount) herds[key].sync(origin)
    }
  }
}
