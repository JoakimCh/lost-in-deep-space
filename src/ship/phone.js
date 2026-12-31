// A telephone for the wall: a body with a waist, a dial with ten holes, a handset on its hook or hanging from its cord.
import { M, curve } from './geo.js'
import { body } from './shops.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, GLOW, PAPER } = M
const NO = { rust: 0, grow: .05, ex: 4 }
const CARD = [.72, .69, .58]
const TAU = Math.PI * 2

export function phone(c, x, y, z, { hot, off }) { // on a board whose face is at z
  const { g } = c
  const was = [g.solid, g.rng]
  const r = g.rng = diceFor('telephone', c.seed, ...g.spot([x, y, z]))
  const t = hot
    ? [.62, .05, .035]
    : r.weighted({ black: 6, ivory: 1, green: 1 }) === 'black'
    ? [.045, .043, .042]
    : r.pick([[.55, .5, .38], [.13, .2, .15]])
  g.solid = false
  g.push().move(x, y, z)
  // a flat disc: a small cylinder loses its sides on a phone
  const dot = (x, y, z, R, n) =>
    g.sheet(n, 1, (u, v) => [x + Math.cos(u * TAU) * v * R, y - Math.sin(u * TAU) * v * R, z])
  g.set(CERAMIC, t.map(v => v * .8), NO).slab(-.095, -.15, 0, .095, .15, .012, .004)
  g.set(CERAMIC, t, NO)
  body(g, 0, 0, 0, [[-.142, .082, .02, .03], [-.13, .088, .034, .043], [-.09, .086, .036, .045], [0, .076, .03, .039], [
    .06,
    .07,
    .026,
    .035
  ], [.095, .072, .027, .036], [.112, .064, .02, .03], [.118, .04, .01, .028]], g.low ? 12 : 18)
  // the dial, tipped a little upwards
  g.push().move(0, -.045, .073).rotX(-.1)
  g.set(STEEL, [1.2, 1.2, 1.16], NO).cyl([0, 0, 0], [0, 0, .009], .058, .055, 26)
  g.set(PAPER, CARD, { rust: 0, grow: 0, ex: 99 })
  dot(0, 0, .0095, .052, 20)
  const wheel = t[0] < .1 ? [.09, .088, .085] : t.map(v => v * .6)
  const turn = r.r(-.05, .05)
  g.set(CERAMIC, wheel, NO)
  dot(0, 0, .0132, .0485, 20)
  for (let i = 0; i < 10; i++) {
    const a = 1.05 + turn + i * .5
    const u = Math.cos(a) * .0355
    const v = Math.sin(a) * .0355
    g.set(PAPER, CARD, { rust: 0, grow: 0, ex: 99 })
    dot(u, v, .0138, .0076, 7)
    g.set(CERAMIC, [.06, .05, .05], NO).slab(u - .0009, v - .0028, .0138, u + .0009, v + .0028, .014, 0)
  }
  g.set(PAPER, [.85, .82, .7], { rust: 0, grow: 0, ex: 99 })
  dot(0, 0, .0142, .0185, 14)
  g.set(STEEL, [1.3, 1.3, 1.25], NO).tube([[.056, -.022, .006], [.053, -.021, .017], [.036, -.012, .0165]], .0018, 5)
  g.pop()
  g.set(STEEL, [1.2, 1.2, 1.16], NO)
  for (const s of [-1, 1]) {
    g.tube(curve([[s * .034, .088, .055], [s * .036, .092, .085], [s * .037, .106, .098]], 6), .0045, 6)
  }
  g.set(GLOW, hot ? [.9, .06, .03] : [.04, .035, .03], { rust: 0, grow: 0 }).cyl([.052, .06, .062], [.052, .06, .07],
    .007, .006, 10)
  const col = t.map(v => v * 1.15)
  const hy = off ? -.62 - r.r(0, .12) : .1
  const hz = off ? .035 : .098
  const lean = off ? r.r(-.5, .5) + 1.57 : r.r(-.05, .05)
  g.push().move(off ? r.r(-.05, .05) : 0, hy, hz).rotZ(lean)
  g.set(CERAMIC, col, NO).tube(
    curve([[-.086, -.012, .004], [-.06, .011, .008], [0, .019, .011], [.06, .011, .008], [.086, -.012, .004]], 10),
    u => .0125 + .003 * Math.abs(u - .5) * 2,
    8
  )
  for (const s of [-1, 1]) {
    g.cyl([s * .088, .004, .004], [s * .094, -.026, .002], .026, .031, 18).cyl([s * .094, -.026, .002], [s * .0955,
      -.033, .0015], .031, .026, 18)
    g.set(CERAMIC, [.02, .02, .02], NO).cyl([s * .0955, -.033, .0015], [s * .0957, -.0338, .0015], .018, .018, 12)
    g.set(CERAMIC, col, NO)
  }
  g.pop()
  // the cord: a spring, drawn out by its own weight when the handset hangs from it
  const a = [-.06, -.14, .04]
  const e = off ? [0, hy + .09, hz] : [-.094, .075, .1]
  const way = off
    ? [a, [-.05, -.3, .05], [.01, hy + .3, .04], e]
    : [a, [-.12, -.26, .05], [-.165, -.2, .06], [-.14, -.02, .09], e]
  const P = curve(way, 60)
  const n = g.low ? 54 : 130
  const w = off ? 16 : 19
  const L = []
  for (let i = 0; i <= n; i++) {
    const q = i / n * (P.length - 1)
    const j = Math.min(P.length - 2, q | 0)
    const f = q - j
    const p = P[j].map((v, k) => v + (P[j + 1][k] - v) * f)
    const d = P[j + 1].map((v, k) => v - P[j][k])
    const l = Math.hypot(...d) || 1
    const u = [d[1] / l, -d[0] / l, 0]
    const b = i / n * w * TAU
    const R = .0068 * Math.min(1, i / n * 12, (1 - i / n) * 12)
    L.push([p[0] + u[0] * Math.cos(b) * R, p[1] + u[1] * Math.cos(b) * R, p[2] + Math.sin(b) * R])
  }
  g.set(CERAMIC, t.map(v => v * .9), NO).tube(L, .0024, 3)
  g.pop()
  ;[g.solid, g.rng] = was
}
