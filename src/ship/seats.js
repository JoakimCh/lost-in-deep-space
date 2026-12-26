// Public seating: the moulded shells of the platforms and the reclining chairs of the planetarium. And suitcases, which stand next to both.
import { M, curve } from './geo.js'
import { cushion } from './cushion.js'
const { STEEL, RUBBER, FABRIC, CERAMIC, PAPER } = M, NEAT = { rust: .15, grow: .14 }
const PATH = curve([[.235, -.055, 0], [.225, -.005, 0], [.12, .012, 0], [-.06, -.012, 0], [-.18, .03, 0], [-.235, .16, 0], [-.285, .37, 0], [-.303, .435, 0], [-.322, .452, 0], [-.342, .444, 0]], 28) // front lip, seat, bend, back, rolled edge: [z, y]
export function shell(g, t, { rust = .04 } = {}) { // one piece of pressed plastic, .54 wide, the seat at y = 0, looking along +z
  const n = PATH.length - 1, at = (u, v, o) => { const f = Math.min(n - .001, Math.max(0, v * n)), i = f | 0, a = PATH[i], b = PATH[i + 1], q = f - i, dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, X = u * 2 - 1, lift = .045 * Math.abs(X) ** 3.4 * Math.min(1, (1 - v) * 5) * Math.min(1, v * 6) + o, w = .27 * (1 - .16 * Math.max(0, v * 6 - 5) ** 2 - .1 * Math.max(0, 1 - v * 7) ** 2); return [X * w, a[1] + dy * q - dz / l * lift, a[0] + dz * q + dy / l * lift] }
  g.set(CERAMIC, t, { rust, grow: .12, ex: 4 }).sheet(8, 20, (u, v) => at(u, v, 0), .8).sheet(8, 20, (u, v) => at(1 - u, v, -.009), .8)
  g.set(CERAMIC, [.04, .04, .04], { rust: 0, grow: 0 }); for (const x of [-.12, .12]) g.cyl([x, .0, .02], [x, .006, .02], .012, .012, 8); g.set(STEEL, [.7, .7, .72], NEAT).slab(-.16, -.05, -.12, .16, -.022, .12, .004)
}
export function recliner(g, r, t, back) { // planetarium: seat at .4, the sitter looks along -z, leaning `back` from upright
  const W = { rust: .25, grow: .14, ex: 4 }, white = [.88, .87, .83], soft = { nu: 9, nv: 8, split: .02 }
  g.set(STEEL, [.5, .5, .52], NEAT).lathe(0, 0, .02, [[.2, 0], [.2, .015], [.07, .04], [.05, .08], [.05, .27], [0, .27]], 20); g.set(CERAMIC, white, W).slab(-.27, .265, -.29, .27, .305, .24, .018)
  g.push().move(0, .3, -.05); g.set(FABRIC, t, NEAT); cushion(g, r, .5, .115, .52, { ...soft, crown: .02, sag: .025 }); g.pop(); g.push().move(0, .36, .2).rotX(back)
  const P = (u, v, o) => { const X = u * 2 - 1, w = .275 * (1 - .3 * Math.max(0, v * 3 - 2) ** 2); return [X * w, -.05 + v * 1.02, .02 + o + .045 * Math.sqrt(Math.max(0, 1 - X * X * .92)) * Math.min(1, (1 - v) * 8 + .2)] }; g.set(CERAMIC, white, W).sheet(10, 10, (u, v) => P(u, v, 0)).sheet(6, 6, (u, v) => P(1 - u, v, -.008))
  g.push().move(0, .33, .03).rotX(-Math.PI / 2); g.set(FABRIC, t, NEAT); cushion(g, r, .48, .1, .64, { ...soft, crown: .02, sag: .015 }); g.pop(); g.push().move(0, .8, .03).rotX(-Math.PI / 2); g.set(FABRIC, t, NEAT); cushion(g, r, .32, .11, .2, { ...soft, split: 0, sag: .02 }); g.pop(); g.pop()
  for (const s of [-1, 1]) { g.set(CERAMIC, white, W).slab(s * .3 - .018, .27, -.26, s * .3 + .018, .54, .22, .016); g.set(CERAMIC, [.12, .11, .1], W).tube([[s * .3, .53, -.27], [s * .3, .555, -.24], [s * .3, .56, 0], [s * .3, .555, .2], [s * .3, .53, .23]], .03, 9) }
}
export function suitcase(g, r, w, h, d, t) { // standing or lying: the handle side is up, the lid towards +z
  const O = { rust: 0, grow: .16 }, dark = t.map(v => v * .42); g.set(FABRIC, t, O).box(0, h / 2, 0, w, h, d, Math.min(.04, d * .2)); const e = .004, z = d * .22
  g.set(CERAMIC, dark, { rust: 0, grow: .1, ex: 4 }); g.tube([[-w / 2 - e, .03, z], [-w / 2 - e, h - .03, z], [-w / 2 + .03, h + e, z], [w / 2 - .03, h + e, z], [w / 2 + e, h - .03, z], [w / 2 + e, .03, z]], .007, 5) // where the lid closes
  for (const x of [-1, 1]) for (const y of [0, 1]) for (const q of [-1, 1]) g.box(x * (w / 2 - .035), y ? h - .035 : .035, q * (d / 2 - .035), .082, .082, .082, .025)
  for (const x of [-.27, .27]) g.box(x * w, h / 2, 0, .034, h + .012, d + .012, .008); g.set(STEEL, [1.5, 1.25, .8], NEAT); for (const x of [-.27, .27]) g.box(x * w, h * .72, d / 2 + .009, .05, .04, .006, .002); for (const x of [-.16, .16]) g.box(x * w, h + .006, z, .05, .012, .035, .003)
  g.set(CERAMIC, dark, { rust: 0, grow: .1, ex: 4 }).tube(curve([[-.075, h, 0], [-.065, h + .042, 0], [.065, h + .042, 0], [.075, h, 0]], 9), .012, 8); if (r.chance(.6)) { g.push().move(w * r.r(-.12, .12), h * r.r(.4, .6), d / 2 + .002).rotZ(r.r(-.2, .2)); g.set(PAPER, r.pick([[1, .95, .8], [.8, .3, .2], [.3, .5, .6]]), { rust: 0, ex: r.i(0, 7) }).slab(-.055, -.04, 0, .055, .04, .0015, 0); g.pop() }
}
