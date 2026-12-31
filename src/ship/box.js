// Freight containers: walls pressed in folds, a frame with a casting at every corner, and two doors held by four bars.
// Used by the cargo bay and by its crane.
import { made } from './made.js'
import { M } from './geo.js'
import { text } from './signs.js'
import { Dice } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, CERAMIC } = M
const P = { rust: .34, grow: .14 }
const O = { rust: .55, grow: .1 }
const DEEP = .036

// A folded wall from (x0, z0) to (x1, z1), its outer face there; it faces the right hand of somebody walking from the
// first point to the second... seen from above with z towards you
export function folds(g, x0, z0, x1, z1, y0, y1, pitch = .28) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const dx = (x1 - x0) / len
  const dz = (z1 - z0) / len
  const nx = dz
  const nz = -dx
  const n = Math.max(1, Math.round(len / (g.low ? pitch * 1.5 : pitch)))
  const w = len / n
  const at = (u, q, y) => [x0 + dx * u - nx * q, y, z0 + dz * u - nz * q]
  const face = (a, qa, b, qb) => {
    const s = b - a
    const t = qb - qa
    const l = Math.hypot(s, t)
    const N = [(nx * s + dx * t) / l, 0, (nz * s + dz * t) / l]
    g.quad(at(b, qb, y0), at(a, qa, y0), at(a, qa, y1), at(b, qb, y1), N, [b, y0, a, y0, a, y1, b, y1])
  }
  for (let i = 0; i < n; i++) {
    const u = i * w
    face(u, 0, u + w * .36, 0)
    face(u + w * .36, 0, u + w * .5, DEEP)
    face(u + w * .5, DEEP, u + w * .86, DEEP)
    face(u + w * .86, DEEP, u + w, 0)
  }
}

export function castings(g, x0, z0, x1, z1, y0, y1) { // the eight corners the crane takes hold of
  for (const x of [x0, x1]) {
    for (const z of [z0, z1]) {
      for (const y of [y0, y1]) {
        const a = x === x0 ? 1 : -1
        const b = z === z0 ? 1 : -1
        const c = y === y0 ? 1 : -1
        const X = x - a * .006
        const Z = z - b * .006
        const Y = y - c * .004
        g.set(STEEL, [.62, .6, .56], O).slab(Math.min(X, X + a * .17), Math.min(Y, Y + c * .12),
          Math.min(Z, Z + b * .16), Math.max(X, X + a * .17), Math.max(Y, Y + c * .12), Math.max(Z, Z + b * .16), .008)
        if (!g.low) {
          g.set(RUBBER, [.03, .03, .03], { rust: 0, grow: 0 }).slab(X + a * .055, Y + c * .06 - .025, Z - .0015,
            X + a * .055 + a * .07, Y + c * .06 + .025, Z + .0015, 0).slab(X - .0015, Y + c * .06 - .025, Z + b * .05,
              X + .0015, Y + c * .06 + .025, Z + b * .115, 0)
        }
      }
    }
  }
}

export function container(...a) {
  return made('iron', container_, a)
}

// from the corner at the origin; the doors at the far end. swung: thrown open, back along its sides, and lined inside
function container_(g, r, y, t, code, L = 6.1, swung = 0) {
  const was = g.rng
  g.rng = new Dice(r.i(0, 1e9))
  const D = 2.5
  const a = y + .05
  const b = y + 2.55
  const dim = t.map(v => v * .82)
  const plate = t.map(v => v * .22)
  g.solid = false
  g.set(PANEL, dim, P)
  for (const x of [0, L - .13]) {
    for (const z of [0, D - .13]) g.slab(x, a, z, x + .13, b, z + .13, .006)
  }
  for (const z of [0, D - .1]) {
    g.slab(.1, a, z, L - .1, a + .15, z + .1, 0).slab(.1, b - .09, z, L - .1, b, z + .1, 0)
  }
  for (const x of [0, L - .1]) {
    g.slab(x, a, .1, x + .1, a + .15, D - .1, 0).slab(x, b - .1, .1, x + .1, b, D - .1, 0)
  }
  g.set(PANEL, t, P)
  folds(g, .13, .015, L - .13, .015, a + .15, b - .09)
  folds(g, L - .13, D - .015, .13, D - .015, a + .15, b - .09)
  folds(g, .015, D - .13, .015, .13, a + .15, b - .1)
  g.slab(.05, b - .05, .05, L - .05, b - .02, D - .05, 0).slab(.05, a + .1, .05, L - .05, a + .13, D - .05, 0)
  castings(g, 0, 0, L, D, a, b)
  if (swung) {
    const q = .06
    const i = t.map(v => v * .75)
    g.set(PANEL, i, P)
    folds(g, L - .13, q, .13, q, a + .15, b - .09)
    folds(g, .13, D - q, L - .13, D - q, a + .15, b - .09)
    folds(g, q, .13, q, D - .13, a + .15, b - .1)
    g.set(M.TIMBER, [.95, .74, .5], { rust: .2, grow: .1 })
    for (let j = 0; j < 9; j++) {
      g.slab(.1, a + .13, .1 + j * (D - .2) / 9, L - .06, a + .155, .1 + (j + 1) * (D - .2) / 9 - .008, .002)
    }
  }
  g.push().move(L - .02, 0, D / 2).rotY(Math.PI / 2)
  for (const s of [-1, 1]) {
    g.push()
    if (swung) g.move(s * 1.16, 0, .03).rotY(s * (4.2 - .07 * (s + 1))).move(-s * 1.16, 0, 0)
    const x0 = s < 0 ? -1.11 : .006
    const x1 = s < 0 ? -.006 : 1.11
    g.set(PANEL, t, P).slab(x0, a + .16, -.05, x1, b - .11, -.012, .006)
    for (let i = 0; i < 4; i++) {
      const h = (b - a - .4) / 4
      const v = a + .23 + i * h
      g.slab(x0 + .07, v, -.02, x1 - .07, v + h - .07, .006, .008)
    }
    g.set(RUBBER, [.12, .12, .12], { rust: 0, grow: .1 }).slab(s < 0 ? -.012 : 0, a + .16, -.02, s < 0 ? 0 : .012,
      b - .11, -.004, 0)
    g.set(STEEL, [.75, .74, .7], O)
    for (const u of [.2, .78]) {
      const x = s * u
      g.cyl([x, a + .1, .035], [x, b - .05, .035], .017, .017, 6)
      for (const v of g.low ? [a + .3, b - .3] : [a + .3, a + .95, a + 1.55, b - .3]) {
        g.slab(x - .045, v, .004, x + .045, v + .05, .056, 0)
      }
      for (const v of [a + .08, b - .1]) g.slab(x - .04, v, .01, x + .04, v + .05, .06, 0)
      if (!swung) {
        g.push().move(x, a + (u < .5 ? 1.12 : 1.02), .058)
        g.slab(Math.min(0, s * .34), -.016, 0, Math.max(0, s * .34), .016, .014, 0).slab(s * .3 - .03, -.05, -.05,
          s * .3 + .03, .04, .002, 0)
        g.pop()
      }
    }
    if (!g.low) {
      for (let i = 0; i < 4; i++) {
        g.slab(Math.min(s * 1.08, s * 1.17), a + .32 + i * .6, -.02, Math.max(s * 1.08, s * 1.17), a + .44 + i * .6,
          .016, 0)
      }
    }
    g.pop()
  }
  if (!swung) {
    text(g, code, .56, b - .36, .012, .09, plate, { width: .74 })
    g.set(CERAMIC, [.8, .78, .66], { rust: .3, grow: .1, ex: 4 }).slab(.5, a + .5, .006, .7, a + .64, .012, .001)
  }
  g.pop()
  const nr = String(r.i(1, 96)).padStart(2, '0')
  for (const s of [0, 1]) {
    g.push()
    if (s) g.move(L, 0, D).rotY(Math.PI)
    g.move(L / 2, y, .009).rotY(Math.PI)
    text(g, code, -L / 2 + 1.15, 2.2, 0, .2, plate, { width: 1.3 })
    text(g, nr, L / 2 - .62, 1.95, 0, .52, plate, { pad: .14 })
    g.pop()
  }
  g.solid = true
  g.rng = was
}
