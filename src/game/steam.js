// Steam from a burst pipe (built by ship/steam.js). The nearest jet is drawn by the fog itself (gl(125) and gl(126) in
// lightfield.js), so lamps shine into it.
// Its handwheel turns it off and on again, kept in save.steam. Turning it mends nothing.
import { coldRoom } from '../ship/plan.js'
const DAMP = each('steamLeft') // how many lines still have steam in them
import { enters } from './react.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { each } from '../rooms/index.js'

const luck = luckOf('steam')
const BREATH = .035
const at = (p, v, t) => p.map((q, i) => q + v[i] * t)

export class Steam {
  constructor(game) {
    Object.assign(this, { g: game, k: 0, at: null, snd: 0, holes: [] })
  }

  // The pipe a bullet has hit, if it was one: p in the ship, d the room
  tube(d, p) {
    let best = null
    let bd = .03
    for (const o of d.tubes || []) {
      const q = p.map((v, i) => v - d.org[i] - o.a[i])
      const l = o.b.map((v, i) => v - o.a[i])
      const L = l[0] ** 2 + l[1] ** 2 + l[2] ** 2 || 1
      const t = Math.max(0, Math.min(1, (q[0] * l[0] + q[1] * l[1] + q[2] * l[2]) / L))
      const e = Math.abs(Math.hypot(...q.map((v, i) => v - l[i] * t)) - o.r * 1.1)
      if (e < Math.min(bd, o.r * .5 + .004)) {
        bd = e
        best = o
      }
    }
    return best
  }

  // Did it go in? The same rule as for a bottle of gas (`enters`): about every second square hit, never at a flat
  // angle. Every hole lets the same line empty faster. Only some lines hold steam, and what is in one comes out once:
  // it is written down as empty at once, so it stays empty when he comes back.
  pierce(d, o, p, n, v, gun) {
    const s = this.g.save
    const square = Math.abs(n[0] * v[0] + n[1] * v[1] + n[2] * v[2])
    if (o.r < .018 || !enters(gun, square)) return false
    const id = d.id
    const S = (s.spent ||= {})[id] ||= []
    const line = this.holes.find(h => h.d === d && h.o.i === o.i)?.line
    if (!line &&
      (S.includes(o.i) || s.ship.heat < 25 || chanceOf('pipe', d.room.seed, o.i) > (DAMP[d.room.type] ?? .22)))
    {
      if (!S.length) delete s.spent[id]
      return true
    }
    const V = Math.min(34, 7 + o.r * 190) * (.7 + chanceOf('pressure', d.room.seed, o.i) * .6)
    const L = line || { left: V, all: V }
    if (!line) S.push(o.i)
    if (L.left <= 0 || line && this.holes.filter(h => h.line === line).length > 6) return true
    const h = { d, o, line: L, w: p.map((q, i) => q + n[i] * .012), n: [n[0], n[1] + .08, n[2]], k: .01 }
    this.holes.push(h)
    this.at = h
    this.k = 1
    this.snd = 0
    const A = this.g.audio
    A.noise(h.w, .5, .5, 2600, .5, 'bandpass', .5, .002, 4200)
    if (!s.felt.pierced) {
      s.felt.pierced = 1
      this.g.ui.say('Steam. There was still pressure in that one.', 5)
    }
    return true
  }

  // a bottle of gas
  vent(d, p, n, L, fire) {
    const h = { d, o: {}, line: L, w: at(p, n, .012), n: [...n], k: .01, gas: 1, thin: fire ? .25 : 1 }
    this.holes.push(h)
    this.at = h
    this.k = 1
    this.snd = 0
    this.g.audio.noise(h.w, .7, .6, 3600, .5, 'bandpass', .6, .002, 5200)
    return h
  }

  update(dt) {
    const g = this.g
    const w = g.w
    const P = g.pl.p
    const s = g.save
    const R = g.R
    let best = null
    let bd = 15
    // the pressure falls, and near the end it coughs
    if (this.holes.length) {
      this.holes = this.holes.filter(h => w.rooms.get(h.d.id) === h.d && h.line.left > 0)
      if (!g.paused) {
        for (const h of this.holes) {
          h.line.left -= dt
          const f = Math.max(0, h.line.left / h.line.all)
          h.k = .62 * (h.thin || 1) * Math.min(1, f * 1.25) ** .8 *
            (f < .25 ? .75 + .25 * Math.sin(R.time * 23) * Math.sin(R.time * 9.1) : 1)
          const q = Math.hypot(h.w[0] - P[0], (h.w[1] - P[1] - 1) * 2, h.w[2] - P[2]) - (h.d.id === w.cur?.id ? 4 : 0)
          if (q < bd && (w.visible.has(h.d.id) || h.d.id === w.cur?.id)) {
            bd = q
            best = h
          }
        }
      } else if (this.at?.line) best = this.at
    }
    // The fog draws one jet, the nearest. The others blow too, as loose puffs
    if (!g.paused) {
      for (const h of this.holes) {
        if (!h.gas && h !== this.at && w.visible.has(h.d.id) && (h.c = (h.c || 0) - dt) < 0) {
          h.c = R.t.low ? .1 : .05
          const v = 1.2 + h.k * 4
          g.impacts.mist(h.w, h.n.map(x => x * v + (luck.f() - .5) * .25), [.5, .53, .55], .022, .8, .24, .4)
          if (luck.chance(.12)) g.audio.noise(h.w, .1 * h.k, .9, 3600, .5, 'bandpass', .25, .2)
        }
      }
    }
    for (const d of w.rooms.values()) {
      for (const a of d.airs) {
        if (a.t === 'steam') {
          a.w ||= a.p.map((v, i) => v + d.org[i])
          a.k ??= s.steam?.[d.id] ? 0 : 1
          const live = g.parts.live.get(d.id + ':' + a.part)
          const to = s.steam?.[d.id] ? live ? 1 - live.k : 0 : live ? 1 - live.k : 1
          a.k += (to - a.k) * Math.min(1, dt * 5)
          const q = Math.hypot(a.w[0] - P[0], (a.w[1] - P[1] - 1) * 2, a.w[2] - P[2]) - (d.id === w.cur?.id ? 4 : 0)
          if (q < bd && a.k > .01 && (w.visible.has(d.id) || d.id === w.cur?.id)) {
            bd = q
            best = a
          }
        }
      }
    }
    if (best !== this.at) {
      this.k -= dt * 3
      if (this.k <= 0 || !this.at) {
        this.at = best
        this.k = 0
      }
    } else {
      this.k = Math.min(1, this.k + dt * 3)
    }
    const a = this.at
    const e = R.env
    if (!a || this.k <= 0) {
      e.plume = g.showers.plume || this.breath(dt)
      return
    }
    e.plume = { p: a.w, n: a.n, k: a.k * this.k * (.88 + .12 * Math.sin(R.time * 7.3) * Math.sin(R.time * 3.1)) }
    const far = Math.hypot(...a.w.map((v, i) => v - P[i] - (i === 1 ? 1.3 : 0)))
    if ((this.snd -= dt) < 0 && !g.paused) {
      this.snd = .75
      g.audio.noise(a.w, .13 * a.k, 1.5, 3400 + 1200 * a.k, .45, 'bandpass', .25, .6)
      g.audio.noise(a.w, .06 * a.k, 1.5, 700, .6, 'bandpass', .25, .6)
    }
    if (far < 2.2 && a.k > .3 && !a.gas) {
      s.warmth = Math.min(100, s.warmth + dt * .9)
      if (!s.felt.steam) {
        s.felt.steam = 1
        g.ui.say('Wet heat, coming out of the wall. So this is where the damp is from.', 6)
      }
    }
  }

  // In a freezer, or anywhere once the ship itself has gone cold, he can see his own breath. Out through the mouth and
  // left hanging where it was let go.
  breath(dt) {
    const g = this.g
    const s = g.save
    const P = g.pl
    const cur = g.w.cur
    const cold = cur && (coldRoom(cur) ? 1 : s.ship.heat < 25 ? .55 : 0)
    if (!cold || g.paused || cur.type === 'tram') {
      this.b = null
      return null
    }
    const b = this.b ||= { t: 1.2, k: 0 }
    b.hard = Math.max((b.hard || 0) - dt * .08, Math.min(1, P.moving / 3.5))
    if ((b.t -= dt) < 0) {
      b.t = 4.1 - b.hard * 2.5
      b.at = 0
      const d = P.dir()
      const f = [Math.sin(P.yaw) * -1, 0, -Math.cos(P.yaw)]
      b.n = [d[0], d[1] - .32, d[2]]
      b.p = [P.p[0] + f[0] * .16, P.p[1] + P.h - .11, P.p[2] + f[2] * .16]
      b.v = [...P.v]
      g.audio.noise(null, .012 + b.hard * .03, .9, 700, .7, 'bandpass', .1, .3, 420)
    }
    // it drifts off as it thins
    if (b.at === undefined) return null
    b.at += dt
    const k = Math.min(1, b.at * 2.6) * Math.max(0, 1 - b.at / 2.3) ** 1.5
    for (const i of [0, 2]) b.p[i] += b.v[i] * dt * .8
    if (k < .004) return null
    const go = .28 * Math.max(0, b.at - .5)
    const n = Math.hypot(...b.n)
    return { p: b.p.map((v, i) => v + b.n[i] / n * go), n: b.n, k: BREATH * cold * k }
  }

  turn(d, shut) {
    const s = this.g.save
    const S = s.steam ||= {}
    if (shut) {
      if (!S[d.id]) this.g.tally('pipes')
      S[d.id] = 1
    } else {
      delete S[d.id]
    }
    if (shut && !s.felt.valve) {
      s.felt.valve = 1
      after(() => this.g.ui.say('The hiss thins out and stops. The pipe is as split as before, but quiet.', 6), 1800)
    }
  }
}
