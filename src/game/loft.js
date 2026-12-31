// The gratings in the corridor ceilings that lead up into the small air ducts, and the ladder folded up under each. It
// comes down when he takes hold,
// the grating swings up, and both close again behind him. The ducts themselves are built in src/ship/loft.js.
import { Mesh, Group } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { LOFT } from '../ship/loft.js'
import { grab } from './climb.js'
import { Dice } from '../lib/chance.js'

const N = 5
const PART = .66
const TOP = LOFT.floor - .1
const S = { rust: .06, grow: 0, ex: 2 }
const SHELL = [.9, .9, .87]

const mesh = f => {
  const g = new Geo(new Dice(77))
  g.solid = false
  g.dirt = 20
  f(g)
  return toGeometry(g.finish())
}

// hinged at x = 0
const leaf = g => {
  const h = LOFT.hole - .008
  g.set(M.STEEL, [.9, .92, .94], { rust: .25, grow: 0 })
  for (const s of [-1, 1]) {
    g.slab(s > 0 ? 2 * h - .03 : 0, -.02, -h, s > 0 ? 2 * h : .03, 0, h, .003).slab(0, -.02, s > 0 ? h - .03 : -h,
      2 * h, 0, s > 0 ? h : -h + .03, .003)
  }
  for (let i = 1; i < 14; i++) {
    g.slab(i * 2 * h / 14 - .004, -.018, -h, i * 2 * h / 14 + .004, -.002, h, 0)
  }
  for (const z of [-.12, .12]) g.slab(0, -.02, z - .004, 2 * h, -.012, z + .004, 0)
}

const rung = i => g => {
  const w = .15 + i * .014
  g.set(M.CERAMIC, SHELL, S)
  for (const s of [-1, 1]) g.slab(s * w - .009, -PART, -.012, s * w + .009, 0, .012, .004)
  g.set(M.STEEL, [1.2, 1.2, 1.2], S)
  for (const y of [-.2, -.5]) g.cyl([-w, y, 0], [w, y, 0], .011, .011, 10)
  g.set(M.CERAMIC, [.9, .5, .08], S)
  if (i === N - 1) {
    for (const s of [-1, 1]) {
      g.slab(s * w - .012, -PART, -.016, s * w + .012, -PART + .07, .016, .004)
    }
  }
}

export class Lofts {
  constructor(game) {
    this.g = game
    this.list = []
    const w = game.w
    w.listeners.push((e, d) => {
      if (e === 'load') {
        this.add(d)
      } else if (e === 'unload') {
        this.list = this.list.filter(a => a.d !== d || (a.m.removeFromParent(), a === this.at && this.stow(), false))
      }
    })
  }

  add(d) {
    if (d.room.type !== 'corridor') return
    const y = d.org[1] + LOFT.floor - .05
    for (const l of d.lampsW) { l.hi = [l.hi[0], Math.min(l.hi[1], y), l.hi[2]] }
    if (!d.gratings?.length || this.list.some(a => a.d === d)) return
    this.shut ||= mesh(g => {
      g.push().move(-LOFT.hole + .008, LOFT.floor, 0)
      leaf(g)
      g.pop()
      for (let k = 0; k < N; k++) {
        g.push().move(.12 - k * .001, TOP, 0).rotY(Math.PI / 2)
        rung(k)(g)
        g.pop()
      }
    })
    // No lamp of the corridor shines through the floor of the duct. What comes up through a grating is a small lamp of
    // its own there, in the colour of the nearest one
    const real = [...d.lampsW]
    for (const q of d.gratings) {
      const p = [q.x + d.org[0], y + .12, q.z + d.org[2]]
      const l = real.filter(l =>
        l.s && l.c[0] + l.c[1] + l.c[2] > .1
      ).map(l => [Math.hypot(l.p[0] - p[0], l.p[2] - p[2]), l]).sort((a, b) => a[0] - b[0])[0]
      if (!l || l[0] > 6) continue
      const k = .2 / (1 + l[0] * l[0] * .12)
      const [u, v] = q.dir.map(Math.abs)
      d.lampsW.push({ p, c: l[1].c.map(e => e * k), s: l[1].s, r: 3, lo: [p[0] - .42 - u * 3, y, p[2] - .42 - v * 3],
        hi: [p[0] + .42 + u * 3, y + 1.2, p[2] + .42 + v * 3], i: 0 })
    }
    for (const q of d.gratings) {
      const m = new Mesh(this.shut, this.g.R.mat)
      m.rotation.y = Math.atan2(-q.dir[1], q.dir[0])
      m.visible = false
      this.g.R.scene.add(m)
      this.list.push({ d, q, m, p: [q.x + d.org[0], d.org[1], q.z + d.org[2]] })
    }
  }

  // it hangs nearer the middle of the cell, he climbs on the other side
  line(a) {
    const [x, y, z] = a.p
    const [u, v] = a.q.dir
    const at = (k, h) => [x + u * k, y + h, z + v * k]
    return [at(.62, 0), at(.3, .3), at(.24, LOFT.floor - .3), at(.62, LOFT.floor)]
  }

  see(see) {
    const pl = this.g.pl
    const P = pl.p
    if (pl.rung) return
    for (const a of this.list) {
      if (Math.abs(P[0] - a.p[0]) > 3 || Math.abs(P[2] - a.p[2]) > 3) continue
      const up = P[1] - a.p[1] > LOFT.floor - .4
      const y = up ? LOFT.floor : LOFT.floor - .95
      see([a.p[0], a.p[1] + y, a.p[2]], up ? 1.9 : 2.3, .5,
        () => ({ label: up ? 'Climb down' : 'Pull down the ladder',
          sub: up ? 'Back into the corridor' : 'Up into the air duct', f: () => {
            this.open(a)
            this.g.audio.clunk([a.p[0], a.p[1] + LOFT.floor, a.p[2]])
            grab(pl, this.line(a), up ? -1 : 1)
            pl.rung.low = a.p[1] + 1.9
            pl.rung.hold = .55
          } }))
    }
  }

  // One grating and ladder that move, for the one he is using. All others are a single piece, drawn shut
  open(a) {
    if (!this.group) {
      const m = this.g.R.mat
      const G = this.group = new Group()
      this.leaf = new Mesh(mesh(leaf), m)
      this.R = Array.from({ length: N }, (_, i) => new Mesh(mesh(rung(i)), m))
      this.leaf.position.set(-LOFT.hole + .008, LOFT.floor, 0)
      this.R.forEach(o => {
        o.rotation.y = Math.PI / 2
      })
      G.add(this.leaf, ...this.R)
    }
    this.at = a
    this.t = 0
    this.group.rotation.y = a.m.rotation.y
    this.g.R.scene.add(this.group)
  }

  stow() {
    this.at = null
    this.group.removeFromParent()
  }

  update(dt) {
    const g = this.g
    const O = g.R.O
    const A = this.at
    for (const a of this.list) {
      a.m.visible = a !== A && g.w.visible.has(a.d.id)
      const x = a.p[0] - O[0]
      const z = a.p[2] - O[2]
      if (a.x !== x || a.z !== z) {
        a.x = x
        a.z = z
        a.m.position.set(x, a.p[1], z)
      }
    }
    if (!A) return
    const to = g.pl.rung?.low ? 1 : 0
    if (!to && this.to) g.audio.clunk([A.p[0], A.p[1] + LOFT.floor, A.p[2]])
    this.to = to
    this.t += Math.sign(to - this.t) * Math.min(Math.abs(to - this.t), dt * 1.7)
    if (!to && !this.t) {
      A.m.visible = true
      return this.stow()
    }
    const k = this.t * this.t * (3 - 2 * this.t)
    this.group.position.set(A.p[0] - O[0], A.p[1], A.p[2] - O[2])
    this.leaf.rotation.z = k * 1.75
    this.R.forEach((o, i) => o.position.set(.12 - i * .001, TOP - i * (PART - .05) * k, 0))
  }
}
