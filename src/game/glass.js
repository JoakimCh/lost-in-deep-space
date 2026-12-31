// The mirrors. Mostly they are only mirrors (see mirr() in render/lib.js). Once in the whole game somebody stands by
// the door behind him, and is not there when he turns
// round. Nobody ever says a word about it.
import { CELL } from '../ship/core.js'

export class Glass {
  constructor(game) {
    this.g = game
    this.t = 0
    this.on = null
  }

  update(dt) {
    const g = this.g
    const s = g.save
    const E = g.R.env
    const O = g.R.O
    const P = g.pl.p
    const f = [-Math.sin(g.pl.yaw), -Math.cos(g.pl.yaw)]
    if (this.on) {
      const q = this.on
      const away = -(f[0] * q.n[0] + f[1] * q.n[1])
      q.t += dt
      if (away < .62 || Math.hypot(P[0] - q.p[0], P[2] - q.p[2]) < 1.6 || q.t > 11) {
        this.on = null
        E.ghost = null
        return
      }
      E.ghost = [q.p[0] - O[0], q.p[1], q.p[2] - O[2], Math.min(1, q.t / 1.8, (11 - q.t) / 1.5)]
      return
    }
    if (s.felt.glass || s.hours < 11) return
    const d = g.w.rooms.get(g.w.cur?.id)
    const M = d?.uses.filter(u => u.what === 'mirror')
    if (!M?.length) {
      this.t = 0
      return
    }
    for (const u of M) {
      const n = [-Math.sin(u.face), -Math.cos(u.face)]
      const x = P[0] - u.w[0]
      const z = P[2] - u.w[2]
      const far = x * n[0] + z * n[1]
      const side = x * n[1] - z * n[0]
      if (far < .5 || far > 2.6 || Math.abs(side) > u.hw + .3 || -(f[0] * n[0] + f[1] * n[1]) < .86) {
        continue
      }
      this.t += dt
      if (this.t < 4) return
      this.t = 2.5
      return this.come(d, u, n, far, side)
    }
    this.t = 0
  }

  come(d, u, n, far, side) { // a door he could be seen in from here, by way of the glass
    const g = this.g
    const w = g.w
    for (const o of w.doors.values()) {
      if (o.kind === 'pane' || o.kind === 'vent' || o.kind === 'dead' || o.ra?.id !== d.id && o.rb?.id !== d.id ||
        o.leaf && o.t < .5)
      {
        continue
      }
      const c = o.ra?.id === d.id ? o.a : o.b
      const v = o.ax === 'x' ? [Math.sign((c[0] + .5) * CELL - o.p[0]), 0] : [0, Math.sign((c[2] + .5) * CELL - o.p[2])]
      const p = [o.p[0] + v[0] * .35, o.p[1], o.p[2] + v[1] * .35]
      const x = p[0] - u.w[0]
      const z = p[2] - u.w[2]
      const a = x * n[0] + z * n[1]
      const b = x * n[1] - z * n[0]
      if (a < far + 1.5 || Math.abs(side + (b - side) * far / (far + a)) > u.hw - .12) continue
      const h = [p[0], p[1] + 1.55, p[2]]
      const q = [u.w[0] + n[0] * .3 - h[0], u.w[1] - h[1], u.w[2] + n[1] * .3 - h[2]]
      const L = Math.hypot(...q)
      if (w.ray([h[0], h[1], h[2]], q.map(k => k / L), L)[0] < L - .15) continue
      this.on = { p, n, t: 0 }
      g.save.felt.glass = 1
      g.save.hints++
      return
    }
  }
}
