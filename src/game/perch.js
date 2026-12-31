// Rats up high. They cannot climb, so nobody sees how they got there: now and then one is already on top of a shelf, a
// cupboard or an air duct when he comes in. It trots to and fro
// along the edge, and when something frightens it, it jumps down and runs for a hole. A ledge is found by feeling
// downwards for what is really drawn, so it can be anything level
import { touch } from './crawl.js'
import { M } from '../ship/geo.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('perch')
// of them up there at a time
const STEP = .08
const G = 9.8
const NOT = new Set([M.LAMP, M.SCREEN, M.LEAF, M.WATER, M.GLOW, M.EYE, M.MOSS, M.DIRT, M.FLESH])
const MOST = 2
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])

export class Perch {
  constructor(game) {
    this.g = game
    this.w = game.w
  }

  // ---- a place to walk, in the room's own metres: [one end, the other]
  under(d, x, z) {
    const S = d.size
    const m = d.room.T || .2
    if (x < m || z < m || x > S[0] - m || z > S[2] - m) return null
    const t = touch(d, [x, S[1] - .03, z], [0, -1, 0], S[1])
    return t && t[1][1] > .95 && !NOT.has(t[2]) ? S[1] - .03 - t[0] : null
  }

  find(d) {
    // mostly on top of something that stands there
    let at = null
    if (luck.chance(.7)) {
      const C = d.colliders
      const n = C.length / 6 | 0
      for (let i = 0; i < 12 && !at; i++) {
        const k = (luck.f() * n | 0) * 6
        const h = C[k + 4]
        if (h > 1 && h < 3.4 && C[k + 3] - C[k] > .16 && C[k + 5] - C[k + 2] > .16 &&
          Math.max(C[k + 3] - C[k], C[k + 5] - C[k + 2]) > .55)
        {
          at = [C[k] + (C[k + 3] - C[k]) * (.3 + luck.f() * .4),
            C[k + 2] + (C[k + 5] - C[k + 2]) * (.3 + luck.f() * .4)]
        }
      }
    }
    const S = d.size
    const e = .24 + luck.f() * .4
    const w = luck.f()
    const x0 = at ? at[0] : w < .4 ? w < .2 ? e : S[0] - e : .3 + luck.f() * (S[0] - .6)
    const z0 = at ? at[1] : w >= .4 && w < .8 ? w < .6 ? e : S[2] - e : .3 + luck.f() * (S[2] - .6)
    const y = this.under(d, x0, z0)
    if (y === null || y < 1.05 || y > 3.4 || y > S[1] - .2) return null
    const level = (x, z) => {
      const q = this.under(d, x, z)
      return q !== null && Math.abs(q - y) < .018
    }
    let best = null
    let m = 7
    for (const [ax, az] of [[1, 0], [0, 1]]) {
      const n = [0, 0]
      for (const s of [0, 1]) {
        for (let i = 1; i < 24; i++) {
          const k = (s ? 1 : -1) * i * STEP
          const x = x0 + ax * k
          const z = z0 + az * k
          if (!level(x, z) ||
            i % 3 === 1 && !(level(x + az * .05, z + ax * .05) && level(x - az * .05, z - ax * .05)))
          {
            break
          }
          n[s] = i
        }
      }
      if (n[0] + n[1] > m) {
        m = n[0] + n[1]
        const q = k => [x0 + ax * k * STEP, y, z0 + az * k * STEP]
        best = [q(-n[0] + 1.5), q(n[1] - 1.5)]
      }
    }
    return best
  }

  spawn() { // one look at one place in one room he cannot see
    const g = this.g
    const F = g.fauna
    const P = g.pl.p
    const L = F.rats.list
    if (L.length >= F.rats.max || L.filter(a => a.up).length >= MOST) return
    const R = [...this.w.rooms.values()].filter(d =>
      !this.w.visible.has(d.id) && Math.abs(d.org[1] - P[1]) < 1 && d.holesW.length && !d.wet && !d.brood && d.mesh &&
      !(d.high > 40) && !['drift', 'lift', 'tram', 'ladder', 'planetarium', 'duct'].includes(d.room.type) &&
      !(d.room.web > .5) && !L.some(a => a.up && a.room === d)
    )
    if (!R.length) return
    const d = luck.pick(R)
    if (!d.high && luck.chance(.5)) {
      d.high = 99
      return
    } /* not in every room */
    d.high = (d.high || 0) + 1
    if (luck.f() > { kept: .15, worn: .8, green: .8, foul: 1 }[d.cond]) return
    const q = this.find(d)
    if (!q) return
    const o = d.org
    const W = q.map(p => p.map((v, i) => v + o[i]))
    const k = luck.f()
    const a = F.make(d, W[0].map((v, i) => v + (W[1][i] - v) * k), .8 + luck.f() * .6)
    a.st = 'up'
    a.up = W
    a.end = luck.f() * 2 | 0
    a.t = luck.f() * 3
    a.yaw = Math.atan2(W[a.end][0] - a.p[0], W[a.end][2] - a.p[2])
    if (!this.down(a)) return
    d.high = 99
    L.push(a)
  }

  down(a, v) { // where it would land: free floor beside the ledge. v: rather that way
    const d = a.room
    const y0 = d.org[1]
    const a0 = a.luck.f() * 6.3
    let best = null
    let m = 1e9
    for (let i = 0; i < 24; i++) {
      const w = a0 + i * .785
      const l = .4 + (i / 8 | 0) * .3
      const u = [Math.sin(w), 0, Math.cos(w)]
      const q = [a.p[0] + u[0] * l, y0, a.p[2] + u[2] * l]
      if (this.w.roomAtPos(q[0], y0 + .5, q[2])?.id !== d.id) continue
      const c = l - (v ? (v[0] * u[0] + v[2] * u[2]) * .7 : 0)
      if (c >= m) continue
      if (this.w.ray([a.p[0], a.p[1] + .12, a.p[2]], u, l + .1)[0] < l + .08 ||
        this.w.solid(q, .15, y0 + .03, a.p[1] - .05, [], d.room).length ||
        Math.abs(this.under(d, q[0] - d.org[0], q[2] - d.org[2]) ?? 9) > .03)
      {
        continue
      }
      m = c
      best = q
    }
    return best
  }

  leap(a, q, up) {
    const h = a.p[1] - q[1]
    const T = (up + Math.sqrt(up * up + 2 * G * h)) / G
    return { from: [...a.p], to: q, up, T, t: 0 }
  }

  along(j, dt) {
    j.t = Math.min(j.T, j.t + dt)
    const k = j.t / j.T
    return [j.from[0] + (j.to[0] - j.from[0]) * k, Math.max(j.to[1], j.from[1] + j.up * j.t - G / 2 * j.t * j.t),
      j.from[2] + (j.to[2] - j.from[2]) * k]
  }

  // ---- a.up is set for as long as it has not landed. Called by Fauna.update instead of everything else a rat does
  step(a, dt, noise, beam) {
    const g = this.g
    const P = g.pl.p
    const d = flat(a.p, P)
    if (a.jump) {
      a.p = this.along(a.jump, dt)
      a.v = .5
      if (a.jump.t < a.jump.T) return true
      g.audio.noise(a.p, .12, .07, 420, .8, 'bandpass', .3, .002)
      a.up = a.jump = null
      a.p[1] = a.room.org[1]
      a.st = 'flee'
      a.t = 0
      let b = 1e9
      for (const h of a.room.holesW) {
        const q = Math.hypot(h[0] - a.p[0], h[2] - a.p[2]) - .7 * Math.hypot(h[0] - P[0], h[2] - P[2])
        if (q < b) {
          b = q
          a.tg = h
        }
      }
      a.tg ||= g.fauna.some(a)
      return true
    }
    if (a.fear === undefined && this.w.visible.has(a.room.id) &&
      (a.st === 'flee' || d < 1.5 || d < noise * 2.4 || d < 4 && beam && beam(a.p) && a.luck.chance(dt * .35)))
    {
      a.fear = .1 + a.luck.f() * .35
      if (a.luck.chance(.7)) g.audio.squeak(a.p)
    }
    a.st = 'up'
    if (a.fear !== undefined) {
      a.v = 0
      if ((a.fear -= dt) > 0) return true
      const q = this.down(a, [a.p[0] - P[0], 0, a.p[2] - P[2]])
      if (!q) {
        a.fear = undefined
        a.t = 0
        return true
      }
      a.yaw = Math.atan2(q[0] - a.p[0], q[2] - a.p[2])
      a.jump = this.leap(a, q, 1.3 + a.luck.f() * .5)
      return true
    }
    if ((a.t -= dt) > 0) {
      a.v *= Math.exp(-dt * 9)
      return true
    }
    const to = a.up[a.end]
    const l = flat(to, a.p)
    const y = Math.atan2(to[0] - a.p[0], to[2] - a.p[2])
    const e = Math.atan2(Math.sin(y - a.yaw), Math.cos(y - a.yaw))
    a.yaw += e * Math.min(1, dt * 7)
    if (Math.abs(e) > .5) {
      a.v = .15
      return true
    }
    a.v += (.5 + a.id % 5 * .08 - a.v) * Math.min(1, dt * 6)
    const m = Math.min(l, a.v * dt)
    a.p[0] += (to[0] - a.p[0]) / (l || 1) * m
    a.p[2] += (to[2] - a.p[2]) / (l || 1) * m
    a.ph += m * 42 / a.s
    // stops, sniffs, goes on
    if (l < .02) {
      a.end ^= 1
      a.t = .6 + a.luck.f() * 3
    } else if (a.luck.chance(dt * .25)) a.t = .4 + a.luck.f() * 1.8
    return true
  }
}
