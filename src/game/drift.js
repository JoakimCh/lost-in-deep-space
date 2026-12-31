// Things that never came down. A handful of separate meshes, only while he is in or near a flying hall: they turn
// slowly, nudge off the walls, and off him.
import { Mesh } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, diceFor, luckOf } from '../lib/chance.js'
import { clock } from '../lib/clock.js'

const luck = luckOf('drift')
const O = { rust: 0, grow: 0 }

const MAKE = {
  ball: g =>
    g.set(M.FABRIC, [.85, .3, .15], O).blob(0, 0, 0, .13, .13, .13, 16, 0).set(M.FABRIC, [1.1, 1, .8], O).cyl([0, -.012,
      0], [0, .012, 0], .132, .132, 20, false),
  shoe: g =>
    g.set(M.RUBBER, [2.2, 2, 1.8], O).box(0, .012, 0, .075, .024, .21, .01).set(M.FABRIC, [.2, .3, .42], O).blob(0,
      .045, .045, .036, .034, .06, 10, 0, true).tube([[0, .03, -.06], [0, .07, -.062], [0, .1, -.066]], .038, 9),
  plane: g => {
    for (const s of [-1, 1]) {
      g.set(M.PAPER, [1.15, 1.12, 1.05], { ...O, ex: 1 })
      g.quad([0, .015, .16], [s * .09, .022, -.12], [s * .05, .02, -.12], [0, .012, -.12])
      g.quad([0, .012, -.12], [s * .05, .02, -.12], [s * .09, .022, -.12], [0, .015, .16])
      g.quad([0, .015, .16], [0, .015, -.12], [s * .006, -.04, -.12], [0, -.02, .1])
      g.quad([0, -.02, .1], [s * .006, -.04, -.12], [0, .015, -.12], [0, .015, .16])
    }
  },
  book: g =>
    g.set(M.PAPER, [1, .95, .8], { ...O, ex: 1 }).box(0, 0, 0, .13, .025, .19, .002).set(M.FABRIC, [.45, .14, .12], O)
      .box(0, .015, 0, .14, .005, .2, .002).box(0, -.015, 0, .14, .005, .2, .002).box(-.069, 0, 0, .005, .034, .2,
        .002),
  cup: g =>
    g.set(M.CERAMIC, [1.3, 1.25, 1.1], O).lathe(0, -.045, 0, [[0, 0], [.036, 0], [.04, .09], [.036, .09], [.032, .008],
      [0, .008]], 14),
  water: g =>
    g.set(M.GLOW, [.045, .085, .1], O).blob(0, 0, 0, .075, .075, .075, 14, .05).blob(.03, .035, .04, .012, .012, .012,
      6, 0),
  star: g => {
    g.set(M.PANEL, [1.4, 1, .25], O)
    for (let i = 0; i < 5; i++) {
      g.push().rotZ(i * 1.2566)
      g.box(0, .055, 0, .045, .1, .02, .004)
      g.pop()
    }
  }
}

const KINDS = ['ball', 'shoe', 'plane', 'book', 'cup', 'water', 'water', 'star', 'plane', 'shoe', 'water', 'ball',
  'book', 'star']

export class Drift {
  constructor(R, w) {
    Object.assign(this, { R, w, id: null, list: [], geos: {} })
  }

  geo(t) {
    if (this.geos[t]) return this.geos[t]
    const g = new Geo(new Dice(9))
    g.solid = false
    g.dirt = 12
    MAKE[t](g)
    return this.geos[t] = toGeometry(g.finish())
  }

  update(dt, room, P, h) {
    const id = room?.type === 'drift' && this.w.rooms.has(room.id) ? room.id : null
    const O = this.R.O
    if (id !== this.id && (id || !this.w.rooms.has(this.id) || !this.w.visible.has(this.id))) {
      for (const a of this.list) this.R.scene.remove(a.m)
      this.list = []
      this.id = id
      if (id) {
        const d = this.w.rooms.get(id)
        const r = diceFor('drifting', room.seed)
        for (const [i, t] of KINDS.entries()) {
          const m = new Mesh(this.geo(t), this.R.mat)
          m.rotation.set(r.r(0, 6), r.r(0, 6), r.r(0, 6))
          this.R.scene.add(m)
          this.list.push({ t, m, r: t === 'water' ? .09 : .15,
            p: [d.org[0] + r.r(1, d.size[0] - 1), d.org[1] + r.r(.6, d.size[1] - .8), d.org[2] + r.r(1, d.size[2] - 1)],
            v: [r.r(-.09, .09), r.r(-.05, .05), r.r(-.09, .09)], w: [r.r(-.35, .35), r.r(-.35, .35), r.r(-.3, .3)],
            s: t === 'water' ? r.r(.45, 1.4) : 1 })
        }
      }
    }
    const d = this.id && this.w.rooms.get(this.id)
    if (!d) return
    for (const a of this.list) {
      const q = [a.p[0] - P[0], a.p[1] - Math.min(P[1] + h, Math.max(P[1], a.p[1])), a.p[2] - P[2]]
      const l = Math.hypot(...q)
      if (l < .42 && l > .001) {
        for (let i = 0; i < 3; i++) {
          a.v[i] += q[i] / l * dt * 5
          a.w[i] += (luck.f() - .5) * dt * 6
        }
      }
      const sp = Math.hypot(...a.v)
      const k = Math.exp(-dt * (sp > .14 ? .5 : 0))
      for (let i = 0; i < 3; i++) {
        a.v[i] *= k
        a.p[i] += a.v[i] * dt
        const lo = d.org[i] + .28 + a.r
        const hi = d.org[i] + d.size[i] - .28 - a.r
        if (a.p[i] < lo && a.v[i] < 0 || a.p[i] > hi && a.v[i] > 0) {
          a.v[i] *= -.8
          a.p[i] = Math.min(hi, Math.max(lo, a.p[i]))
        }
      }
      a.m.position.set(a.p[0] - O[0], a.p[1] - O[1], a.p[2] - O[2])
      a.m.rotation.x += a.w[0] * dt
      a.m.rotation.y += a.w[1] * dt
      a.m.rotation.z += a.w[2] * dt
      const wob = a.t === 'water' ? Math.sin(clock.now * 2 + a.s * 9) * .07 : 0
      a.m.scale.set(a.s * (1 + wob), a.s * (1 - wob), a.s * (1 + wob * .5))
    }
  }
}
