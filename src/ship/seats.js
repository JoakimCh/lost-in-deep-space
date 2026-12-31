// Public seating: the moulded shells of the platforms and the reclining chairs of the planetarium. And suitcases, which
// stand next to both.
import { M, curve } from './geo.js'
import { pad } from './theatre.js'

const { STEEL, FABRIC, CERAMIC, PAPER } = M
const NEAT = { rust: .15, grow: .14 }
// front lip, seat, bend, back, rolled edge: [z, y]
const PATH = curve([[.235, -.055, 0], [.225, -.005, 0], [.12, .012, 0], [-.06, -.012, 0], [-.18, .03, 0], [-.235, .16,
  0], [-.285, .37, 0], [-.303, .435, 0], [-.322, .452, 0], [-.342, .444, 0]], 28)

// one piece of pressed plastic, .54 wide, the seat at y = 0, looking along +z
export function shell(g, t, { rust = .04 } = {}) {
  const n = PATH.length - 1
  const at = (u, v, o) => {
    const f = Math.min(n - .001, Math.max(0, v * n))
    const i = f | 0
    const a = PATH[i]
    const b = PATH[i + 1]
    const q = f - i
    const dz = b[0] - a[0]
    const dy = b[1] - a[1]
    const l = Math.hypot(dz, dy) || 1
    const X = u * 2 - 1
    const lift = .045 * Math.abs(X) ** 3.4 * Math.min(1, (1 - v) * 5) * Math.min(1, v * 6) + o
    const w = .27 * (1 - .16 * Math.max(0, v * 6 - 5) ** 2 - .1 * Math.max(0, 1 - v * 7) ** 2)
    return [X * w, a[1] + dy * q - dz / l * lift, a[0] + dz * q + dy / l * lift]
  }
  g.set(CERAMIC, t, { rust, grow: .12, ex: 4 }).sheet(8, 20, (u, v) => at(u, v, 0), .8).sheet(8, 20,
    (u, v) => at(1 - u, v, -.009), .8)
  g.set(CERAMIC, [.04, .04, .04], { rust: 0, grow: 0 })
  for (const x of [-.12, .12]) g.cyl([x, .0, .02], [x, .006, .02], .012, .012, 8)
  g.set(STEEL, [.7, .7, .72], NEAT).slab(-.16, -.05, -.12, .16, -.022, .12, .004)
}

// planetarium: seat at .4, the sitter looks along -z, leaning `back` from upright. A stuffed seat and back in moulded
// shells, on one foot
export function recliner(g, r, t, back) {
  const white = [CERAMIC, [.88, .87, .83], { rust: .2, grow: .12, ex: 4 }]
  const iron = [STEEL, [.5, .5, .52], NEAT]
  g.set(...iron).lathe(0, 0, .02, [[.2, 0], [.2, .015], [.07, .04], [.05, .08], [.05, .3], [0, .3]], 20)
  g.push().rotY(Math.PI)
  g.push().move(0, .335, .3).rotX(-Math.PI / 2 + .07)
  pad(g, t, .54, .56, { top: .05, foot: .11, soft: .085, shell: .04, wrap: .015, sag: .25, back: white })
  g.pop()
  g.push().move(0, .33, -.2).rotX(-back)
  pad(g, t, .54, 1.02, { top: .17, foot: .05, soft: .07, shell: .045, wrap: .012, sag: .2, nv: 14, back: white })
  g.push().move(0, .71, .045)
  pad(g, t.map(v => v * 1.5 + .05), .34, .2, { top: .06, foot: .06, soft: .07, shell: .02, wrap: .004, sag: .12, nu: 9,
    nv: 10, back: [FABRIC, t, NEAT] })
  g.pop()
  g.pop()
  for (const s of [-1, 1]) {
    g.set(...iron).tube(curve([[s * .16, .305, 0], [s * .29, .31, 0], [s * .325, .4, .01], [s * .325, .53, .03]], 9),
      .015, 7)
    g.set(CERAMIC, [.12, .11, .1], { rust: 0, grow: .1, ex: 4 }).tube(
      curve([[s * .325, .52, .25], [s * .325, .55, .2], [s * .325, .56, 0], [s * .325, .55, -.17], [s * .325, .52,
        -.22]], 9),
      .028,
      9
    )
  }
  g.pop()
}

// standing or lying: the handle side is up, the lid towards +z
export function suitcase(g, r, w, h, d, t) {
  const O = { rust: 0, grow: .16 }
  const dark = t.map(v => v * .42)
  g.set(FABRIC, t, O).box(0, h / 2, 0, w, h, d, Math.min(.04, d * .2))
  const e = .004
  const z = d * .22
  // where the lid closes
  g.set(CERAMIC, dark, { rust: 0, grow: .1, ex: 4 })
  g.tube([[-w / 2 - e, .03, z], [-w / 2 - e, h - .03, z], [-w / 2 + .03, h + e, z], [w / 2 - .03, h + e, z], [w / 2 + e,
    h - .03, z], [w / 2 + e, .03, z]], .007, 5)
  for (const x of [-1, 1]) {
    for (const y of [0, 1]) {
      for (const q of [-1, 1]) {
        g.box(x * (w / 2 - .035), y ? h - .035 : .035, q * (d / 2 - .035), .082, .082, .082, .025)
      }
    }
  }
  for (const x of [-.27, .27]) g.box(x * w, h / 2, 0, .034, h + .012, d + .012, .008)
  g.set(STEEL, [1.5, 1.25, .8], NEAT)
  for (const x of [-.27, .27]) g.box(x * w, h * .72, d / 2 + .009, .05, .04, .006, .002)
  for (const x of [-.16, .16]) g.box(x * w, h + .006, z, .05, .012, .035, .003)
  g.set(CERAMIC, dark, { rust: 0, grow: .1, ex: 4 }).tube(
    curve([[-.075, h, 0], [-.065, h + .042, 0], [.065, h + .042, 0], [.075, h, 0]], 9),
    .012,
    8
  )
  if (r.chance(.6)) {
    g.push().move(w * r.r(-.12, .12), h * r.r(.4, .6), d / 2 + .002).rotZ(r.r(-.2, .2))
    g.set(PAPER, r.pick([[1, .95, .8], [.8, .3, .2], [.3, .5, .6]]), { rust: 0, ex: r.i(0, 7) % 3 }).slab(-.055, -.04,
      0, .055, .04, .0015, 0)
    g.pop()
  }
}
