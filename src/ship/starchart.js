// The two star charts on the planetarium's walls: the sky they left, with its figures, and the way they are going.
// Everything lies flat: thin quads, no dice from the shapes.
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { CERAMIC, TIMBER } = M
const TAU = Math.PI * 2
const FLAT = { rust: 0, grow: .05, ex: 2 }
const NIGHT = [.035, .055, .14]
const PALE = [.95, .92, .78]
const FAINT = [.12, .17, .32]
const GOLD = [1.1, .78, .25]

// figures as [stars as x, y, size], [lines between them]. North is up, as on any chart
const FIGURES = [
  // the Plough
  [[[0, 0, 3], [.01, -.075, 3], [-.085, -.1, 2], [-.105, -.035, 2], [-.175, -.02, 3], [-.235, -.005, 3], [-.3, -.055,
    3]], [0, 1, 1, 2, 2, 3, 3, 0, 3, 4, 4, 5, 5, 6], .2, .16],
  // the W
  [[[0, .03, 3], [.05, -.03, 3], [.1, .015, 3], [.155, -.035, 2], [.205, .02, 2]], [0, 1, 1, 2, 2, 3, 3, 4], -.36, .22],
  // the hunter
  [[[-.075, .12, 4], [.06, .105, 3], [-.03, -.008, 3], [0, 0, 3], [.03, .01, 3], [-.05, -.13, 2], [.075, -.12, 4], [0,
    .165, 1]], [0, 2, 1, 4, 2, 3, 3, 4, 2, 5, 4, 6, 0, 7, 7, 1], -.17, -.23],
  // the swan
  [[[0, .11, 4], [0, .035, 2], [0, -.12, 2], [-.085, .06, 2], [.09, .0, 2]], [0, 1, 1, 2, 3, 1, 1, 4], .12, -.2],
  // the lyre
  [[[0, 0, 4], [-.03, -.04, 1], [.015, -.045, 1], [.0, -.09, 1], [-.045, -.085, 1]], [0, 1, 1, 2, 2, 3, 3, 4, 4, 1],
    .33, -.08]
]

export function starchart(g, seed, way) { // round (0, 0), 1 m wide and 1.2 high, its back at z = 0
  const r = diceFor('star chart', seed, way)
  g.own(r)
  const z = .031
  const cy = .06
  const R = .44
  const line = (a, b, w, k = 0) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const x = -(b[1] - a[1]) / l * w
    const y = (b[0] - a[0]) / l * w
    g.quad([a[0] - x, a[1] - y, z + k], [b[0] - x, b[1] - y, z + k], [b[0] + x, b[1] + y, z + k], [a[0] + x, a[1] + y,
      z + k], [0, 0, 1])
  }
  const dot = (x, y, s, k = .0012) => {
    const p = Array.from({ length: 8 },
      (_, i) => [x + Math.cos((i + .5) / 8 * TAU) * s, y + Math.sin((i + .5) / 8 * TAU) * s, z + k])
    for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) {
      g.quad(p[a], p[b], p[c], p[d], [0, 0, 1])
    }
  }
  const ring = (x, y, s, w, n = 40) => {
    for (let i = 0; i < n; i++) {
      line([x + Math.cos(i / n * TAU) * s, y + Math.sin(i / n * TAU) * s], [x + Math.cos((i + 1) / n * TAU) * s,
        y + Math.sin((i + 1) / n * TAU) * s], w)
    }
  }
  const E = .5
  const F = .6
  g.set(TIMBER, [.42, .25, .14], { rust: 0, grow: .05 }).slab(-E, -F, 0, E, -F + .035, .04, .006).slab(-E, F - .035, 0,
    E, F, .04, .006).slab(-E, -F + .035, 0, -E + .035, F - .035, .04, .006).slab(E - .035, -F + .035, 0, E, F - .035,
      .04, .006)
  g.set(CERAMIC, NIGHT, FLAT).slab(-E + .03, -F + .03, 0, E - .03, F - .03, .03, 0)
  g.set(CERAMIC, FAINT, FLAT)
  for (const s of [.33, .66, 1]) ring(0, cy, R * s, s === 1 ? .003 : .0012)
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU
    line([Math.cos(a) * R * .08, cy + Math.sin(a) * R * .08], [Math.cos(a) * R, cy + Math.sin(a) * R], .0009)
  }
  g.set(CERAMIC, PALE, FLAT)
  for (let i = 0; i < 90; i++) {
    const a = r.r(0, TAU)
    const q = Math.sqrt(r.f()) * R * .97
    dot(Math.cos(a) * q, cy + Math.sin(a) * q, r.pick([.0016, .0016, .0022, .003]))
  }
  if (!way) {
    for (const [S, L, x, y] of FIGURES) {
      const at = i => [S[i][0] + x, S[i][1] + y + cy]
      g.set(CERAMIC, [.38, .46, .62], FLAT)
      for (let i = 0; i < L.length; i += 2) line(at(L[i]), at(L[i + 1]), .0014, .0006)
      g.set(CERAMIC, PALE, FLAT)
      S.forEach((q, i) => dot(...at(i), .0025 + q[2] * .0018, .0016))
    }
  } // a long bend from a small yellow star to a ring drawn round one of the others, with a mark for every fifty years
  else {
    const P = t => [-.31 + t * .6, cy - .2 + t * .42 + Math.sin(t * Math.PI) * -.075]
    const n = 9
    g.set(CERAMIC, GOLD, FLAT)
    for (let i = 0; i < 30; i++) line(P(i / 30), P((i + 1) / 30), .0018, .0006)
    for (let i = 1; i < n; i++) {
      const a = P(i / n - .01)
      const b = P(i / n + .01)
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      const x = -(b[1] - a[1]) / l * .013
      const y = (b[0] - a[0]) / l * .013
      const p = P(i / n)
      line([p[0] - x, p[1] - y], [p[0] + x, p[1] + y], .0016, .0008)
    }
    dot(...P(0), .012, .0018)
    g.set(CERAMIC, PALE, FLAT)
    dot(...P(1), .008, .0018)
    ring(...P(1), .022, .0014, 16)
  }
  text(g, way ? 'THE WAY' : 'THE SKY WE LEFT', 0, -.485, z + .001, .06, PALE, { ink: 1, width: .8, grow: .05 })
  g.back()
  g.hit(0, 0, .03, E * 2, F * 2, .06)
}
