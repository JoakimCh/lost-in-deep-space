// Two tables with somebody's work on them: the model maker's, with the next ship half planked, and the one in the room
// with the jars.
import { M, curve, BLANK } from './geo.js'
import { spin } from './shared.js'
import { TOOLS } from './lab.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, GLOW, LAMP, PAPER } = M
const TAU = Math.PI * 2
const WOOD = [1.2, .9, .58]
const PALE = [1.5, 1.22, .82]
const N = { rust: 0, grow: .06 }
const S = { rust: .15, grow: .04 }
const C2 = { rust: 0, grow: .05, ex: 2 }
const L4 = { rust: .15, grow: .12, ex: 4 }
const BRASS = [1.7, 1.25, .6]
const CHROME = [1.4, 1.4, 1.38]
// the same lines as the finished one in odd.js
const F = t => Math.min(1, .6 + t * 9) * (t < .62 ? 1 : 1 - .82 * ((t - .62) / .38) ** 1.7)

const line = (g, x0, y0, x1, y1, z, w = .0014) => {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1
  const a = -(y1 - y0) / l * w
  const b = (x1 - x0) / l * w
  g.quad([x0 - a, y0 - b, z], [x1 - a, y1 - b, z], [x1 + a, y1 + b, z], [x0 + a, y0 + b, z], [0, 0, 1])
}

export function maker(c) {
  const { g } = c
  const on = c.lampState(.85)
  c.g.loose(diceFor('violin bench', c.seed), (g, r) => {
    g.set(TIMBER, WOOD, N).slab(-1.2, .73, .03, 1.2, .775, .7, .006)
    for (const x of [-1.1, 1.1]) {
      for (const z of [.1, .62]) g.slab(x - .035, 0, z - .035, x + .035, .73, z + .035, .004)
    }
    g.slab(-1.1, .16, .08, 1.1, .185, .6, .003)
    // two boxes of offcuts on the shelf under it
    for (const [x, t] of [[-.62, [.5, .34, .2]], [.35, [.3, .36, .32]]]) {
      g.set(CERAMIC, t, L4).slab(x - .24, .185, .14, x + .24, .2, .54, 0)
      for (const s of [-1, 1]) {
        g.slab(x + s * .24 - .008, .185, .14, x + s * .24 + .008, .39, .54, .002).slab(x - .24, .185,
          .34 + s * .2 - .008, x + .24, .39, .34 + s * .2 + .008, .002)
      }
      g.set(TIMBER, PALE, N)
      for (let i = 0; i < 7; i++) {
        g.push().move(x + r.r(-.12, .12), .23 + i * .016, .34 + r.r(-.08, .08)).rotY(r.r(-.6, .6)).rotZ(r.r(-.2, .3))
          .slab(-.13, 0, -.012, .13, .012, .012, 0).pop()
      }
    }
    // the drawing it is built from
    {
      const X = -.18
      const Y = 1.62
      const z = .0225
      const w = .74
      const h = .32
      const l = (a, b, d, e, q) => line(g, X + a, Y + b, X + d, Y + e, z, q)
      g.set(TIMBER, WOOD.map(v => v * .7), N).slab(X - w - .02, Y - h - .02, .008, X + w + .02, Y + h + .02, .018, .003)
      g.set(CERAMIC, [.03, .07, .16], C2).slab(X - w, Y - h, .018, X + w, Y + h, .0215, 0)
      g.set(CERAMIC, [.72, .78, .84], C2)
      const X0 = t => -.66 + t * 1.02
      const H = t => .1 * (.35 + .65 * F(t))
      const W = t => .085 * F(t)
      const n = 30
      for (const [y, f] of [[.14, H], [-.15, W]]) {
        for (let i = 0; i < n; i++) {
          for (const s of [-1, 1]) {
            l(X0(i / n), y + s * f(i / n), X0((i + 1) / n), y + s * f((i + 1) / n))
          }
        }
        for (const t of [0, 1]) l(X0(t), y - f(t), X0(t), y + f(t))
        for (let i = 1; i < 26; i++) {
          l(X0(i / 26), y - f(i / 26), X0(i / 26), y + f(i / 26), .0005)
        }
        l(X0(0) - .03, y, X0(1) + .03, y, .0005)
      }
      for (const s of [-.5, 0, .5]) l(X0(0), .14 + s * .1, X0(.66), .14 + s * .1, .0005)
      // cut across, with the long hall in the middle
      {
        const x = .54
        const y = .13
        const P = Array.from({ length: 33 }, (_, i) => {
          const q = i / 32 * TAU
          const a = Math.cos(q)
          const b = Math.sin(q)
          const d = (Math.abs(a) ** 5 + Math.abs(b) ** 5) ** -.2
          return [x + a * d * .1, y + b * d * .12]
        })
        for (let i = 0; i < 32; i++) l(...P[i], ...P[i + 1])
        for (let i = -4; i <= 4; i++) l(x - .1, y + i * .025, x + .1, y + i * .025, .0005)
        for (const q of [-.03, .03]) l(x + q, y - .12, x + q, y + .12, .0011)
      }
      l(.4, -.13, .4, -.28)
      l(.4, -.13, .7, -.13)
      l(.7, -.13, .7, -.28)
      l(.4, -.28, .7, -.28)
      text(g, 'HULL', X + .55, Y - .165, z, .03, [.03, .07, .16], { ink: 2, pad: 0, grow: .05 })
      text(g, 'SHEET ' + r.i(2, 9), X + .55, Y - .215, z, .024, [.03, .07, .16], { ink: 2, pad: 0, grow: .05 })
    }
    // strips of wood on two pegs, under the drawing
    g.set(STEEL, BRASS, S)
    for (const x of [-.75, .4]) {
      g.tube([[x, 1.12, .01], [x, 1.12, .1], [x, 1.14, .108]], .005, 6)
    }
    g.set(TIMBER, PALE, N)
    for (let i = 0; i < 9; i++) {
      const a = r.r(-.08, .08)
      const y = 1.127 + (i / 5 | 0) * .007
      const z = .022 + (i % 5) * .015
      g.slab(-.95 + a, y, z, .62 + a + r.r(-.1, .1), y + .005, z + .011, 0)
    }
    // the next one: ribs on a keel, planked from the stern, painted only a little way
    {
      const L = 1.3
      const Y = .985
      const h = .125
      const w = .13
      const X = t => -1.02 + t * L
      const cut = u => {
        const q = u * TAU
        const a = Math.cos(q)
        const b = Math.sin(q)
        const d = (Math.abs(a) ** 5 + Math.abs(b) ** 5) ** -.2
        return [Math.max(-.93, Math.min(.93, a * d)), Math.max(-.86, Math.min(.86, b * d)) / .86]
      }
      const at = (t, u, k = 1) => {
        const [a, b] = cut(u)
        const f = F(t)
        return [X(t), Y + b * h * (.35 + .65 * f) * k, .36 + a * w * f * k]
      }
      g.set(TIMBER, PALE, N)
      for (let i = 5; i < 19; i++) {
        const t = i / 18
        g.tube(Array.from({ length: 25 }, (_, j) => at(t, j / 24, .97)), .0042, 4)
      }
      for (const u of [.25, .75, .13, .37, .63, .87, 0, .5]) {
        g.tube(Array.from({ length: 16 }, (_, j) => at(.02 + j / 15 * .98, u, .985)),
          u === .25 || u === .75 ? .006 : .0032, 4)
      }
      for (const [a, b, t] of [[0, .13, [.27, .28, .28]], [.13, .2, [.62, .6, .55]]]) {
        g.set(CERAMIC, t, C2).sheet(44, 6, (u, v) => at(a + (b - a) * v, -u))
        if (!a) {
          g.sheet(28, 2, (u, v) => {
            const q = Math.max(.001, v)
            const [m, n] = cut(-u)
            return [X(0), Y + n * h * (.35 + .65 * F(0)) * q, .36 + m * w * F(0) * q]
          })
        }
      }
      const from = g.n
      g.set(TIMBER, PALE.map(v => v * .85), N).sheet(44, 6, (u, v) => at(.2 + .14 * v, -u))
      g.weave(from, 1.2, .3)
      // planks that run on ahead
      for (let i = 0; i < 6; i++) {
        const u = .06 + i * .16
        const e = .34 + r.r(.05, .16)
        const from = g.n
        g.set(TIMBER, PALE.map(v => v * r.r(.75, .95)), N).sheet(2, 5, (p, v) =>
          at(.34 + (e - .34) * v, -(u + p * .035), 1.004))
        g.weave(from, .2, .3)
      }
      g.set(TIMBER, WOOD.map(v => v * .8), N)
      for (const t of [.12, .7]) {
        g.slab(X(t) - .02, .775, .2, X(t) + .02, Y - h * (.35 + .65 * F(t)) + .002, .52, .004)
      }
    }
    // mat, knife, paint, brushes
    g.set(CERAMIC, [.06, .2, .15], C2).slab(.36, .776, .3, .92, .779, .66, .001)
    g.set(CERAMIC, [.3, .5, .42], C2)
    for (let i = 1; i < 11; i++) {
      g.quad([.36 + i * .051, .7794, .66], [.361 + i * .051, .7794, .66], [.361 + i * .051, .7794, .3], [.36 + i * .051,
        .7794, .3], [0, 1, 0])
    }
    for (let i = 1; i < 7; i++) {
      g.quad([.36, .7794, .301 + i * .051], [.92, .7794, .301 + i * .051], [.92, .7794, .3 + i * .051], [.36, .7794,
        .3 + i * .051], [0, 1, 0])
    }
    g.push().move(.6, .784, .5).rotY(r.r(-.9, .5))
    g.set(STEEL, CHROME, S).cyl([-.06, 0, 0], [.05, 0, 0], .0045, .005, 8)
    g.quad([.05, .001, .004], [.085, .001, .001], [.08, .001, -.004], [.05, .001, -.004], [0, 1, 0])
    g.pop()
    g.set(TIMBER, PALE, N)
    for (let i = 0; i < 5; i++) {
      g.push().move(r.r(.42, .86), .781, r.r(.34, .62)).rotY(r.r(0, 6)).slab(-.05, 0, -.004, .05, .003, .004, 0).pop()
    }
    for (let i = 0; i < 9; i++) {
      const x = .4 + (i % 5) * .072 + (i > 4 ? .03 : 0)
      const z = i > 4 ? .2 : .12
      const t =
        [[.27, .28, .28], [.09, .1, .1], [.75, .2, .13], [.78, .5, .14], [.16, .4, .52], [.86, .84, .76], [.2, .32, .2],
          [.5, .3, .18], [.12, .12, .3]][i]
      g.push().move(x, .775, z)
      g.set(CERAMIC, [.8, .8, .76], C2)
      spin(g, 18, [[.026, 0], [.026, .04]])
      g.set(CERAMIC, t, C2)
      spin(g, 18, [[.0262, .008], [.0262, .03]])
      if (i === 5) { spin(g, 18, [[.024, .034], [.0004, .034]]) }
      else {
        spin(g, 18, [[.028, .038], [.028, .05]])
        spin(g, 18, [[.028, .05], [.0004, .051]])
      }
      g.pop()
    }
    g.push().move(.84, .775, .15)
    g.set(CERAMIC, [.66, .6, .48], L4)
    spin(g, 20, [[.034, 0], [.036, .09]])
    spin(g, 20, [[.032, .09], [.03, .01]])
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      const q = [Math.cos(a) * .045, .19 + r.r(-.02, .02), Math.sin(a) * .045]
      g.set(TIMBER, i % 2 ? [.7, .16, .1] : WOOD, N).tube([[Math.cos(a) * .01, .02, Math.sin(a) * .01], q], .0028, 5)
      g.set(FABRIC, [.3, .2, .12], N).tube([q, [q[0] * 1.12, q[1] + .022, q[2] * 1.12]], t => .0036 * (1.1 - t), 5)
    }
    g.pop()
    // a lens in a ring of light, on an arm from the back of the bench
    {
      const P = [[1.05, .775, .12], [1.05, 1.22, .12], [.78, 1.32, .34], [.64, 1.16, .46]]
      g.set(CERAMIC, [.78, .78, .72], L4)
      g.cyl([1.05, .775, .12], [1.05, .8, .12], .05, .045, 16)
      for (let i = 0; i < 3; i++) {
        for (const q of i < 1 ? [0] : [-.012, .012]) {
          g.tube([V3(P[i], q), V3(P[i + 1], q)], .006, 6)
        }
      }
      g.set(STEEL, CHROME, S)
      for (const p of P.slice(1)) {
        g.cyl([p[0], p[1], p[2] - .02], [p[0], p[1], p[2] + .02], .013, .013, 10)
      }
      g.push().move(.64, 1.14, .47).rotX(.35)
      g.set(CERAMIC, [.78, .78, .72], L4)
      for (const q of [[[.09, -.02], [.1, .0]], [[.1, .0], [.095, .02]], [[.095, .02], [.068, .02]], [[.066, .02], [
        .066,
        -.012
      ]]]) {
        spin(g, 28, q)
      }
      g.set(LAMP, on ? [1, .93, .8] : [.1, .1, .1], { rust: 0, grow: 0, ex: on ? 1 : 0 })
      spin(g, 28, [[.066, -.013], [.09, -.02]])
      g.set(GLOW, [.06, .075, .08], { rust: 0, grow: 0 })
      spin(g, 22, [[.066, .006], [.0004, .012]])
      g.pop()
      if (on) c.lamp([.64, 1.08, .48], [.62, .56, .46], on, 3)
    }
    // shavings, and a stool pushed back
    g.set(TIMBER, PALE, N)
    for (let i = 0; i < 7; i++) {
      const x = r.r(-.9, .9)
      const z = r.r(.75, 1.2)
      const a = r.r(0, 6)
      const from = g.n
      g.sheet(9, 1, (u, v) => {
        const q = u * 7
        const R = .012 + u * .006
        return [x + Math.cos(a) * (v * .012) + Math.cos(q) * R * -Math.sin(a), .016 + Math.sin(q) * R * .8,
          z + Math.sin(a) * v * .012 + Math.cos(q) * R * Math.cos(a)]
      })
      g.weave(from, .3, .1)
    }
    g.push().move(.25, 0, 1.0).rotY(r.r(0, 6))
    g.set(TIMBER, WOOD.map(v => v * .85), N)
    for (const q of [[[.15, .5], [.165, .51]], [[.165, .51], [.165, .535]], [[.165, .535], [.0004, .53]], [[.0004, .5],
      [.15, .5]]])
    {
      spin(g, 26, q)
    }
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3
      g.tube([[Math.cos(a) * .1, .505, Math.sin(a) * .1], [Math.cos(a) * .19, 0, Math.sin(a) * .19]], .014, 8)
    }
    g.tube(Array.from({ length: 16 }, (_, i) => [Math.cos(i / 15 * TAU) * .16, .17, Math.sin(i / 15 * TAU) * .16]),
      .007, 6)
    g.pop()
  })
  g.hit(0, .39, .37, 2.4, .78, .68)
  g.hit(-.35, .97, .36, 1.4, .36, .28)
  g.hit(-.18, 1.62, .012, 1.52, .68, .024)
  g.hit(.25, .27, 1, .34, .54, .34)
  c.surf([1.0, .78, .5])
  c.use('look', [-.35, 1.0, .5], { what: 'nextmodel', label: 'A ship, half built' })
  c.use('look', [-.18, 1.62, .1], { what: 'hullplan', label: 'A drawing' })
}

const V3 = (p, q) => [p[0], p[1], p[2] + q]

// The table among the jars: cold, with a gutter round it. Somebody drew what they saw
export function slab(k, lamp) {
  const { c, W, D, H } = k
  if (Math.min(W, D) < 7) return
  const seed = { ...c, g: c.g, seed: k.room.seed }
  c.g.push().move(W / 2, 0, D / 2)
  if (W < D) c.g.rotY(Math.PI / 2)
  seed.g.loose(diceFor('violin', seed.seed), (g, r) => {
    const a = 1.15
    const b = .46
    const Y = .9
    g.set(CERAMIC, [.72, .76, .72], L4).slab(-.72, .1, -.33, .72, .8, .33, .02)
    g.set(STEEL, [.2, .2, .2], S).slab(-.68, 0, -.28, .68, .1, .28, 0)
    g.set(CERAMIC, [.6, .64, .6], L4)
    for (const s of [-1, 1]) {
      for (const x of [-.48, 0, .48]) {
        g.slab(x - .225, .15, s * .33 - .012, x + .225, .75, s * .33 + .012, .005)
      }
    }
    g.set(STEEL, CHROME, S)
    for (const s of [-1, 1]) {
      for (const x of [-.3, .18, .66]) {
        g.slab(x - .008, .4, s * .355 - .006, x + .008, .54, s * .355 + .006, .002)
      }
    }
    // the raised middle; the gutter runs round it
    g.set(CERAMIC, [.46, .49, .49], { rust: .1, grow: .08, ex: 4 }).slab(-a, Y - .06, -b, a, Y - .02, b, .006)
    for (const s of [-1, 1]) {
      g.slab(-a, Y - .02, s * (b - .02) - .02, a, Y + .012, s * (b - .02) + .02, .005).slab(s * (a - .02) - .02,
        Y - .02, -b, s * (a - .02) + .02, Y + .012, b, .005)
    }
    g.slab(-a + .1, Y - .02, -b + .1, a - .1, Y, b - .1, .004)
    const put = (n, x, z, t) => {
      g.push().move(x, Y, z).rotY(t)
      TOOLS[n](g, r, 0)
      g.pop()
    }
    put('microscope', .72, -.1, r.r(-.3, .3))
    put('dishes', .3, -.2, r.r(-.3, .3))
    put('rack', -.72, -.2, r.r(-.2, .2))
    // the page
    g.push().move(.2, Y + .001, .17).rotY(r.r(-.2, .2)).rotX(-Math.PI / 2)
    g.set(PAPER, [1, .97, .88], { rust: 0, grow: .04, ex: BLANK }).quad([-.15, -.105, 0], [.15, -.105, 0], [.15, .105,
      .002], [-.15, .105, .002], [0, 0, 1])
    g.set(CERAMIC, [.1, .1, .11], C2)
    const P = Array.from({ length: 19 }, (_, i) => {
      const q = i / 18 * TAU
      return [-.07 + Math.cos(q) * .024 * (1 + .1 * Math.sin(q * 3)), .045 + Math.sin(q) * .034]
    })
    const l = (A, w) => {
      for (let i = 0; i + 1 < A.length; i++) line(g, ...A[i], ...A[i + 1], .0032, w)
    }
    l(P, .0009)
    for (let j = 0; j < 7; j++) {
      const x = -.088 + j * .006
      const e = r.r(-.03, .03)
      l(
        curve([[x, .014, 0], [x + (j - 3) * .006, -.02, 0], [x + (j - 3) * .011 + e * .4, -.05, 0], [
          x + (j - 3) * .008 + e,
          -.085,
          0
        ]], 9).map(p => [p[0], p[1]]),
        .0007
      )
    }
    for (let i = 0; i < 6; i++) {
      l([[.0, .06 - i * .02], [r.r(.08, .13), .06 - i * .02]], .0008)
    }
    for (const y of [.05, -.03]) l([[-.045, y], [-.005, y + .01]], .0004)
    g.pop()
    g.push().move(.4, Y + .006, .26).rotY(.5)
    g.set(TIMBER, [1.2, .7, .15], N).cyl([-.07, 0, 0], [.06, 0, 0], .0035, .0035, 6)
    g.set(TIMBER, PALE, N).cyl([.06, 0, 0], [.075, 0, 0], .0035, .0006, 6)
    g.pop()
    // a tray of instruments, a jar with nothing in it, its lid beside it
    g.push().move(-.42, Y, .16).rotY(r.r(-.12, .12))
    g.set(STEEL, CHROME, S).slab(-.17, 0, -.1, .17, .006, .1, .002)
    for (const s of [-1, 1]) {
      g.slab(-.17, .004, s * .1 - .003, .17, .02, s * .1 + .003, 0).slab(s * .17 - .003, .004, -.1, s * .17 + .003, .02,
        .1, 0)
    }
    for (let i = 0; i < 5; i++) {
      if (!r.chance(.85)) continue
      const x = -.12 + i * .06
      g.push().move(x, .01, 0).rotY(r.r(-.06, .06))
      g.set(STEEL, CHROME, S).tube([[0, 0, .075], [0, .002, -.02], [i % 2 ? .008 : 0, 0, -.07]], t => .004 * (1.25 - t),
        6)
      if (i === 2) g.tube([[.006, 0, .075], [.012, .002, 0], [.002, 0, -.07]], .0025, 5)
      g.pop()
    }
    g.pop()
    g.push().move(-.18, Y, -.2)
    g.set(GLOW, [.05, .07, .065], { rust: 0, grow: 0 })
    for (const q of [[[.075, 0], [.075, .2]], [[.075, .2], [.06, .225]], [[.06, .225], [.063, .24]]]) {
      spin(g, 26, q)
    }
    g.set(GLOW, [.3, .36, .34], { rust: 0, grow: 0, ex: 1 })
    for (const m of [0, Math.PI]) {
      for (const [e, w] of [[-.7, .05], [-.45, .02], [.9, .03]]) {
        g.sheet(2, 1, (u, v) => {
          const q = m + e + u * w * 2
          return [Math.sin(q) * .0756, .012 + v * .182, Math.cos(q) * .0756]
        })
      }
    }
    g.set(GLOW, [.2, .24, .23], { rust: 0, grow: 0, ex: 1 })
    spin(g, 26, [[.0635, .236], [.0635, .24]])
    g.pop()
    g.push().move(-.0, Y, -.26)
    g.set(CERAMIC, [.12, .13, .13], L4)
    spin(g, 24, [[.068, 0], [.068, .018]])
    spin(g, 24, [[.068, .018], [.0004, .02]])
    g.pop()
  })
  c.g.hit(0, .45, 0, 2.3, .92, .92)
  c.surf([-.75, .91, .2])
  c.use('look', [.2, .95, .25], { what: 'sketched', label: 'A drawing' })
  c.g.pop()
  if (c.lampState(.7)) lamp(k, W / 2, Math.min(H - .35, 2.3), D / 2, [.75, .85, .8], 6)
}
