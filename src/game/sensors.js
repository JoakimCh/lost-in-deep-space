// Lamps that mind who is there: in halls with many ceiling lamps each has a sensor and comes on when he, or one of the
// walkers, moves near it. One is always on.
// No more are lit at once than surfaces can be lit by (R.t.lamps), so light never moves from one lamp to another by
// itself. The one that has seen nobody longest goes first.
import { CELL } from '../ship/core.js'
import { doorsOf } from '../ship/layout.js'
import { chanceOf } from '../lib/chance.js'

const NOT = ['corridor', 'pool', 'planetarium', 'aquarium', 'cinema', 'tram', 'station']
const REACH = 4.4
const HOLD = 45
const big = l => l.r > 7.5 && l.s > 0 && !l.own
export const sensed = (room, n) => n >= 4 && !room.giant && !room.odd && !NOT.includes(room.type)

export class Sensors {
  constructor(game) {
    this.g = game
    this.on = new Map()
    this.t = 0
    game.w.listeners.push((e, d) => e === 'load' ? this.load(d) : this.on.delete(d.id))
  }

  load(d) {
    const X = this.g.parts.fittings(d).filter(x => big(x.l))
    if (!sensed(d.room, X.length)) return
    const doors = doorsOf(d.room).map(k => [Math.max(k.a[0], k.b[0]) * CELL, 0, Math.max(k.a[2], k.b[2]) * CELL])
    const near = x => Math.min(99, ...doors.map(h => Math.hypot(h[0] - x.l.p[0], h[2] - x.l.p[2])))
    const L = X.map((x, i) => {
      const q = chanceOf('sensor', d.room.seed, i)
      return { x, lit: true, seen: -1e9, due: 0, blink: 0, kind: q < .08 ? 'dead' : q < .2 ? 'slow' : 'good' }
    })
    const keep = L.filter(o => o.x.s < 1.5).sort((a, b) => near(a.x) - near(b.x))[0] || L[0]
    keep.kind = 'keep'
    for (const o of L) {
      o.x.l.sense = 1
      if (o !== keep) this.put(d, o, false)
    }
    this.on.set(d.id, { d, L, fresh: 1 })
  }

  put(d, o, on) {
    if (o.lit === on) return
    o.lit = on
    this.g.parts.glass(d, o.x, on)
  }

  update(dt) {
    this.t += dt
    const g = this.g
    const A = g.audio
    const s = g.save
    const P = g.pl.p
    const cap = Math.max(2, g.R.t.lamps - 1)
    for (const [id, h] of this.on) {
      // the switch lights them all, and then they mind themselves again
      const { d, L } = h
      if (s.dark?.[id] !== undefined) {
        h.off = 1
        continue
      }
      if (h.off) {
        h.off = 0
        for (const o of L) {
          o.lit = true
          if (o.kind === 'dead') {
            this.put(d, o, false)
          } else {
            o.seen = this.t
          }
        }
      }
      const who = []
      if (g.w.cur?.id === id && (g.pl.moving > .4 || h.fresh)) who.push(P)
      for (const a of g.walkers.list) {
        if (a.st !== 'dead' && a.room.id === id && a.v > .15) who.push(a.p)
      }
      // each holds the nearest few, so that lamps never take turns putting each other out
      const free = L.filter(o => o.kind !== 'keep' && o.kind !== 'dead')
      const held = new Map()
      who.forEach((q, i) => {
        const far = o => Math.hypot(q[0] - o.x.l.p[0], q[2] - o.x.l.p[2]) - (o.lit || o.blink ? 1 : 0)
        for (const o of free.filter(o => far(o) < REACH).sort((a, b) => far(a) - far(b)).slice(0,
          i ? 1 : Math.max(1, cap - who.length)))
        {
          held.set(o, q)
        }
      })
      for (const o of L) {
        if (o.kind === 'keep' || o.kind === 'dead') continue
        const p = o.x.l.p
        const hit = held.get(o)
        if (hit) {
          o.seen = this.t
          if (!o.lit && !o.due && !o.blink) {
            o.due = h.fresh ? this.t : this.t + (o.kind === 'slow' ? 1.3 : .12)
          }
        }
        if (o.due && this.t >= o.due) {
          o.due = 0
          this.put(d, o, true)
          if (!h.fresh) {
            o.blink = this.t + .09
            A.tick(p, .06)
            if (hit === P && !s.felt.sensor) {
              s.felt.sensor = 1
              g.ui.say('The lamp above you comes on by itself. A sensor, still doing its job.', 5)
            }
          }
        }
        if (o.blink && this.t >= o.blink) {
          if (o.lit) {
            this.put(d, o, false)
            o.blink = this.t + .13
          } else {
            this.put(d, o, true)
            o.blink = 0
          }
        }
        if (o.lit && !o.blink && this.t - o.seen > HOLD) {
          this.put(d, o, false)
          A.tick(p, .03)
        }
      }
      const lit = L.filter(o => (o.lit || o.blink) && o.kind !== 'keep').sort((a, b) => a.seen - b.seen)
      while (lit.length > cap - 1) {
        const o = lit.shift()
        o.blink = 0
        this.put(d, o, false)
        A.tick(o.x.l.p, .03)
      }
      h.fresh = 0
    }
  }
}
