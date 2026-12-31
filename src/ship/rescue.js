// The rescue line beside a ladder well: a board with a coil of rope over two pegs, a snap hook and a sling. Its own
// dice (stream 370), so nothing after it changes.
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, FABRIC } = M
const TAU = Math.PI * 2

export function rescue(g, seed, T) { // x along the wall from its middle, z out into the room
  const r = diceFor('rescue', seed)
  const was = [g.rng, g.solid]
  const z = T + .05
  g.rng = r
  g.solid = false
  g.set(CERAMIC, r.pick([[.62, .13, .05], [.7, .3, .04], [.55, .53, .47]]), { ex: 4, rust: .3, grow: .15 }).slab(-.3,
    .86, z, .3, 1.78, z + .022, .012)
  g.set(STEEL, [.7, .7, .7], { rust: .4, grow: 0 })
  for (const x of [-.25, .25]) {
    for (const y of [.92, 1.72]) g.cyl([x, y, T], [x, y, z + .03], .013, .013, 7)
  }
  text(g, 'RESCUE LINE', 0, 1.67, z + .024, .062, [.9, .88, .8], { ink: 1, width: .44 })
  g.set(STEEL, [1.2, 1.2, 1.2], { rust: .25, grow: 0 })
  for (const x of [-.055, .055]) {
    g.tube([[x, 1.5, z + .02], [x, 1.5, z + .13], [x, 1.515, z + .148], [x, 1.55, z + .15]], .011, 7)
  }
  const rope = r.pick([[1.5, 1.35, 1], [1.5, .75, .2], [.5, .85, 1.3]])
  const n = 6
  g.set(FABRIC, rope, { rust: 0, grow: .08 })
  // laid over the pegs, so it hangs narrow at the top and wide at the foot
  for (let i = 0; i < n; i++) {
    const w = .13 + r.r(-.012, .02)
    const h = .25 + r.r(-.015, .035)
    const Z = z + .04 + i * .0155
    const k = r.r(-.012, .012)
    g.tube(Array.from({ length: 21 }, (_, j) => {
      const a = j / 20 * TAU + Math.PI / 2
      const s = Math.sin(a)
      return [Math.cos(a) * w * (1 - s * .22) + k * (1 - s), 1.518 - h + s * h + .008, Z + Math.cos(a * 2 + i) * .003]
    }), .0085, 6)
  }
  // the end wound round to keep it together
  for (let i = 0; i < 4; i++) {
    const y = 1.36 + i * .019
    g.tube(Array.from({ length: 13 }, (_, j) => {
      const a = j / 12 * TAU
      return [Math.cos(a) * .118, y + Math.sin(a) * .006, z + .08 + Math.sin(a) * .062]
    }), .0085, 6)
  }
  g.tube([[.118, 1.36, z + .08], [.15, 1.3, z + .1], [.165, 1.2, z + .09], [.17, 1.12, z + .07]], .0085, 6)
  g.set(STEEL, [1.25, 1.25, 1.25], { rust: .12, grow: 0 }).tube(Array.from({ length: 15 }, (_, j) => {
    const a = j / 14 * TAU + Math.PI / 2
    return [.17 + Math.cos(a) * .024, 1.07 + Math.sin(a) * .05, z + .068]
  }), .006, 6)
  g.solid = was[1]
  g.rng = was[0]
  g.hit(0, 1.32, T + .09, .62, .94, .18)
}
