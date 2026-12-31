// Small animals and bullets. A rat that is hit lies where it fell and can be taken; now and then there is nothing left
// to take. Spiders leave a yellow splash on whatever is behind them.
// Only bullets do that: the bar kills without a mark. A cat is never hit: it is gone before the echo is, for some hours
// (Cats.spook)
import { GUNS } from '../ship/guns.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('blood')
// how often a rat comes apart, and how often there is blood on the wall behind it
const RED = [.3, .012, .01]
const GOO = [.62, .5, .06]
const BURST = { colt: .38, beretta: .14, mac: .1, mp7: .16 }
const SPLASH = .55
const r = () => luck.f() * 2 - 1
const at = (p, v, t) => p.map((q, i) => q + v[i] * t)

const unit = v => {
  const l = Math.hypot(...v) || 1
  return v.map(q => q / l)
}

export class Gore {
  constructor(game) {
    this.g = game
    this.falls = []
  }

  aim(e, d, max, fat = 0) { // the nearest rat or cat along a line
    let best = null
    let m = max
    const see = (a, kind, h, R) => {
      const v = [a.p[0] - e[0], a.p[1] + h - e[1], a.p[2] - e[2]]
      const t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]
      if (t < .1 || t > m) return
      if (Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - t * t)) < R + fat) {
        m = t
        best = { a, kind, t }
      }
    }
    for (const a of this.g.fauna.rats.list) {
      if (a.st !== 'in' || a.q > .3) see(a, 'rat', .05 * a.s, .085 * a.s)
    }
    for (const a of this.g.cats.list) {
      see(a, 'cat', .2, .16)
      see(a, 'cat', .1, .14)
    }
    return best
  }

  stain(p, v, max, kind, s) {
    const I = this.g.impacts
    const h = I.find(p, unit(v), max)
    if (h && h.k < 5) I.mark(h, kind, s * 2 * (.8 + luck.f() * .4), v)
  }

  spray(p, d, n, c, pow = 1) {
    for (let i = 0; i < n; i++) {
      const u = [d[0] * 1.6 * pow + r() * .9, .5 + luck.f() * 1.5 * pow, d[2] * 1.6 * pow + r() * .9]
      this.g.impacts.run([...p], u, .3 + luck.f() * .25, c, .002 + luck.f() * .003, .9)
    }
  }

  hit({ a, kind }, d, k) { // k: the gun, or the bar
    const g = this.g
    const F = g.fauna.rats
    if (kind === 'cat') return g.cats.spook(a, d)
    const bar = !!GUNS[k].melee
    const p = [a.p[0], a.p[1] + .05, a.p[2]]
    F.list = F.list.filter(q => q !== a)
    g.audio.squeak(p)
    g.audio.squelch(p, bar ? .25 : .5)
    g.tally('rats')
    for (const q of F.list) {
      if (q.st !== 'flee' && Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < 6) {
        q.st = 'flee'
        q.tg = q.home
      }
    }
    if (!bar && luck.chance(BURST[k])) { // nothing left worth picking up
      this.spray(p, d, g.R.t.low ? 9 : 20, RED, 1.4)
      g.impacts.puff(p, [0, 1, 0], [.3, .03, .025], 2, .7)
      g.parts.burst('meat', a.room, p, d, 9, .06)
      this.stain(p, [0, -1, 0], .5, 8, .24 * a.s)
      const l = Math.hypot(d[0], d[2]) || 1
      const a0 = Math.atan2(d[0], d[2])
      this.stain(p, [d[0] / l, .35 + luck.f() * .35, d[2] / l], 3, 8, .26)
      for (let i = 0; i < 6; i++) {
        const w = a0 + (i < 4 ? r() * .9 : r() * 3.14)
        this.stain(p, [Math.sin(w), luck.f() * (i < 3 ? .9 : .35), Math.cos(w)], i < 4 ? 2.6 : 1.4, 8,
          .06 + luck.f() * .1)
      } /* all over the walls round about */
      for (let i = 0; i < 3; i++) {
        this.stain([p[0] + r() * .4, p[1], p[2] + r() * .4], [0, -1, 0], .5, 8, .05)
      }
      return
    }
    // off the shelf it goes, turning over on the way
    if (a.up) {
      const P = g.fauna.perch
      const q = a.jump?.to || P.down(a, d)
      if (q) {
        const rec = g.pack.lay('rat', 1, [q[0], q[1] + .002, q[2]], a.room, { y: a.yaw, z: +a.s.toFixed(2), at: g.t })
        this.falls.push({ rec, j: P.leap(a, [q[0], q[1] + .002, q[2]], bar ? .4 : .9),
          w: (luck.chance(.5) ? 1 : -1) * 6.283, bar })
        if (!bar) {
          this.spray(p, d, 6, RED)
          this.stain(p, [0, -1, 0], .3, 8, .05)
          const l = Math.hypot(d[0], d[2]) || 1
          if (luck.chance(SPLASH + .2)) this.stain(p, [d[0] / l, d[1] * .5, d[2] / l], 2.2, 8, .13)
        }
        return
      }
    }
    const to = [p[0] + d[0] * .16, 0, p[2] + d[2] * .16]
    const free = !g.w.solid(to, .1, a.p[1] + .03, a.p[1] + .12, [], a.room.room).length
    g.pack.lay('rat', 1, [free ? to[0] : a.p[0], a.p[1] + .002, free ? to[2] : a.p[2]], a.room, { y: a.yaw,
      z: +a.s.toFixed(2), at: g.t })
    if (bar) return
    this.spray(p, d, 5, RED)
    this.stain(p, [0, -1, 0], .5, 8, .07 * a.s)
    if (luck.chance(SPLASH)) {
      {
        const l = Math.hypot(d[0], d[2]) || 1
        this.stain(p, [d[0] / l, .28 + luck.f() * .4, d[2] / l], 2.2, 8, .14)
        if (luck.chance(.5)) {
          this.stain(p, [d[0] / l + r() * .5, .1 + luck.f() * .4, d[2] / l + r() * .5], 1.8, 8, .06)
        }
      }
      this.stain(at(p, [d[0], 0, d[2]], .25), [0, -1, 0], .5, 8, .09)
    }
  }

  update(dt) { // what is on its way to the floor
    if (!this.falls.length) return
    const g = this.g
    const O = g.R.O
    this.falls = this.falls.filter(f => {
      const p = g.fauna.perch.along(f.j, dt)
      const k = f.j.t / f.j.T
      for (const [it, m] of g.items) {
        if (it.lay === f.rec) {
          m.position.set(p[0] - O[0], p[1] + Math.sin(k * 3.14) * .04, p[2] - O[2])
          m.rotation.x = k < 1 ? f.w * k : 0
        }
      }
      if (k < 1) return true
      g.audio.thud(p)
      if (!f.bar) {
        g.audio.squelch(p, .3)
        this.stain([p[0], p[1] + .06, p[2]], [0, -1, 0], .3, 8, .08)
      }
      return false
    })
  }

  // what was in it goes the way the bullet went
  spider(p, d, s) {
    this.spray(p, d, s > .2 ? 9 : 4, GOO)
    this.stain(at(p, d, .04), d, 1.8, 9, s)
  }
}
