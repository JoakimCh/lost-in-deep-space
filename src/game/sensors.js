// Lamps that mind who is there: in halls with many ceiling lamps each has a sensor and comes on when he, or one of the
// walkers, moves near it. One is always on.
// No more are lit at once than surfaces can be lit by (renderer.tier.lamps), so light never moves from one lamp to
// another by itself. The one that has seen nobody longest goes first.
import { CELL } from '../ship/core.js'
import { doorsOf } from '../ship/layout.js'
import { chanceOf } from '../lib/chance.js'

const NOT = ['corridor', 'pool', 'planetarium', 'aquarium', 'cinema', 'tram', 'station']
const REACH = 4.4
const HOLD = 45
const big = lamp => lamp.reach > 7.5 && lamp.burns > 0 && !lamp.own
export const sensed = (room, count) => count >= 4 && !room.giant && !room.odd && !NOT.includes(room.type)

export class Sensors {
  constructor(game) {
    this.game = game
    this.on = new Map()
    this.time = 0
    game.world.listeners.push((event, loaded) => event === 'load' ? this.load(loaded) : this.on.delete(loaded.id))
  }

  load(loaded) {
    const fittings = this.game.parts.fittings(loaded).filter(fitting => big(fitting.lamp))
    if (!sensed(loaded.room, fittings.length)) return
    const doors = doorsOf(loaded.room).map(
      door => [Math.max(door.from[0], door.to[0]) * CELL, 0, Math.max(door.from[2], door.to[2]) * CELL]
    )
    const near = lamp =>
      Math.min(99, ...doors.map(place => Math.hypot(place[0] - lamp.lamp.pos[0], place[2] - lamp.lamp.pos[2])))
    const lamps = fittings.map((x, i) => {
      const chance = chanceOf('sensor', loaded.room.seed, i)
      return { x, lit: true, seen: -1e9, due: 0, blink: 0, kind: chance < .08 ? 'dead' : chance < .2 ? 'slow' : 'good' }
    })
    const keep = lamps.filter(lamp => lamp.x.size < 1.5).sort((a, b) => near(a.x) - near(b.x))[0] || lamps[0]
    keep.kind = 'keep'
    for (const lamp of lamps) {
      lamp.x.lamp.sense = 1
      if (lamp !== keep) this.put(loaded, lamp, false)
    }
    this.on.set(loaded.id, { loaded, lamps, fresh: 1 })
  }

  put(loaded, lamp, lit) {
    if (lamp.lit === lit) return
    lamp.lit = lit
    this.game.parts.glass(loaded, lamp.x, lit)
  }

  update(dt) {
    this.time += dt
    const game = this.game
    const audio = game.audio
    const save = game.save
    const spot = game.player.pos
    const cap = Math.max(2, game.renderer.tier.lamps - 1)
    for (const [id, sensor] of this.on) {
      // the switch lights them all, and then they mind themselves again
      const { loaded, lamps } = sensor
      if (save.dark?.[id] !== undefined) {
        sensor.off = 1
        continue
      }
      if (sensor.off) {
        sensor.off = 0
        for (const lamp of lamps) {
          lamp.lit = true
          if (lamp.kind === 'dead') {
            this.put(loaded, lamp, false)
          } else {
            lamp.seen = this.time
          }
        }
      }
      const who = []
      if (game.world.current?.id === id && (game.player.moving > .4 || sensor.fresh)) who.push(spot)
      for (const walker of game.walkers.list) {
        if (walker.state !== 'dead' && walker.room.id === id && walker.speed > .15) who.push(walker.pos)
      }
      // each holds the nearest few, so that lamps never take turns putting each other out
      const free = lamps.filter(lamp => lamp.kind !== 'keep' && lamp.kind !== 'dead')
      const held = new Map()
      who.forEach((point, i) => {
        const far = lamp =>
          Math.hypot(point[0] - lamp.x.lamp.pos[0], point[2] - lamp.x.lamp.pos[2]) - (lamp.lit || lamp.blink ? 1 : 0)
        for (const lamp of free.filter(lamp => far(lamp) < REACH).sort((a, b) => far(a) - far(b)).slice(0,
          i ? 1 : Math.max(1, cap - who.length)))
        {
          held.set(lamp, point)
        }
      })
      for (const lamp of lamps) {
        if (lamp.kind === 'keep' || lamp.kind === 'dead') continue
        const pos = lamp.x.lamp.pos
        const hit = held.get(lamp)
        if (hit) {
          lamp.seen = this.time
          if (!lamp.lit && !lamp.due && !lamp.blink) {
            lamp.due = sensor.fresh ? this.time : this.time + (lamp.kind === 'slow' ? 1.3 : .12)
          }
        }
        if (lamp.due && this.time >= lamp.due) {
          lamp.due = 0
          this.put(loaded, lamp, true)
          if (!sensor.fresh) {
            lamp.blink = this.time + .09
            audio.tick(pos, .06)
            if (hit === spot && !save.felt.sensor) {
              save.felt.sensor = 1
              game.ui.say('The lamp above you comes on by itself. A sensor, still doing its job.', 5)
            }
          }
        }
        if (lamp.blink && this.time >= lamp.blink) {
          if (lamp.lit) {
            this.put(loaded, lamp, false)
            lamp.blink = this.time + .13
          } else {
            this.put(loaded, lamp, true)
            lamp.blink = 0
          }
        }
        if (lamp.lit && !lamp.blink && this.time - lamp.seen > HOLD) {
          this.put(loaded, lamp, false)
          audio.tick(pos, .03)
        }
      }
      const lit = lamps.filter(lamp => (lamp.lit || lamp.blink) && lamp.kind !== 'keep').sort((one, other) =>
        one.seen - other.seen
      )
      while (lit.length > cap - 1) {
        const lamp = lit.shift()
        lamp.blink = 0
        this.put(loaded, lamp, false)
        audio.tick(lamp.x.lamp.pos, .03)
      }
      sensor.fresh = 0
    }
  }
}
