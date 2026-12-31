// The sickbay's couch: a pumped column on castors, a frame in two parts with the back raised, rails that fold, a drip
// stand and the lamp over it. Head end at the wall (small z).
import { M, V, curve } from './geo.js'
import { cushion } from './cushion.js'
import { pillow, blanket } from './bedding.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, RUBBER, PAPER, FABRIC, LAMP } = M
const TAU = Math.PI * 2
const S = { rust: .25, grow: .08 }
const W = { rust: .35, grow: .14, ex: 4 }
const WHITE = [.78, .76, .7]
const CHROME = [1.35, 1.35, 1.3]
const HEM = [[.8, .78, .7], [.5, .66, .62], [.56, .62, .7]]

const castor = (g, x, z, a) => {
  g.push().move(x, 0, z).rotY(a)
  g.set(RUBBER, [1.2, 1.2, 1.2]).cyl([-.012, .042, -.03], [.012, .042, -.03], .042, .042, 14)
  g.set(STEEL, CHROME, S).cyl([-.016, .042, -.03], [.016, .042, -.03], .016, .016, 8)
  for (const s of [-1, 1]) {
    g.quad([s * .019, .03, -.045], [s * .019, .03, -.01], [s * .019, .1, .012], [s * .019, .1, -.03], [s, 0, 0]).quad([
      s * .019,
      .1,
      -.03
    ], [s * .019, .1, .012], [s * .019, .03, -.01], [s * .019, .03, -.045], [-s, 0, 0])
  }
  g.cyl([0, .095, 0], [0, .12, 0], .024, .024, 10)
  g.pop()
}

// a sheet with a temperature curve, facing +z, (x, y) its middle
export function chart(g, r, x, y, z, w, h, name) {
  g.set(PAPER, [1, .97, .88], { rust: 0, grow: .03, ex: 99 }).slab(x - w / 2, y - h / 2, z, x + w / 2, y + h / 2,
    z + .001, 0)
  text(g, name, x - w * .22, y + h * .41, z + .0014, h * .1, [1, .97, .88], { ink: 1, pad: 0 })
  const Z = z + .0018
  const bar = (a, b, c, d, t) => {
    g.set(CERAMIC, t, { rust: 0, grow: 0, ex: 2 }).quad([a, c, Z], [b, c, Z], [b, d, Z], [a, d, Z], [0, 0, 1])
  }
  const L = x - w * .42
  const R = x + w * .42
  const B = y - h * .12
  const T = y + h * .32
  for (let i = 0; i < 6; i++) {
    bar(L, R, B + (T - B) * i / 5, B + (T - B) * i / 5 + h * .003, [.45, .62, .68])
  }
  for (let i = 0; i < 9; i++) {
    bar(L + (R - L) * i / 8, L + (R - L) * i / 8 + h * .003, B, T, [.45, .62, .68])
  }
  const n = 16
  const top = r.r(3, 7)
  const at = i => B + (T - B) * (.24 + .62 * Math.exp(-(((i - top) / 2.6) ** 2)) + (i & 1 ? .05 : -.03))
  const P = Array.from({ length: n + 1 }, (_, i) => [L + (R - L) * i / n, at(i)])
  const k = h * .008
  g.set(CERAMIC, [.62, .1, .07], { rust: 0, grow: 0, ex: 2 })
  for (let i = 0; i < n; i++) {
    const [a, b] = P[i]
    const [c, d] = P[i + 1]
    g.quad([a, b - k, Z + .0003], [c, d - k, Z + .0003], [c, d + k, Z + .0003], [a, b + k, Z + .0003], [0, 0, 1])
  }
  // and what was written under it
  for (let i = 0; i < 5; i++) {
    bar(L, L + (R - L) * r.r(.45, 1), y - h * (.2 + i * .055), y - h * (.19 + i * .055), [.2, .22, .3])
  }
}

// five feet, a pole with two hooks, and what is left in the bag
export function drip(c, r, x, z, to, bag = true) {
  const { g } = c
  const h = 1.95
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + .3
    const p = [x + Math.cos(a) * .24, z + Math.sin(a) * .24]
    g.set(STEEL, CHROME, S).tube([[x, .15, z], [x + Math.cos(a) * .12, .125, z + Math.sin(a) * .12], [p[0], .09, p[1]]],
      .012, 6)
    castor(g, p[0], p[1], r.r(0, 6))
  }
  g.set(STEEL, CHROME, S).cyl([x, .12, z], [x, 1.1, z], .014, .014, 10).cyl([x, 1.1, z], [x, h, z], .009, .009, 8)
  g.set(RUBBER, [1.3, 1.3, 1.3]).cyl([x, 1.06, z], [x, 1.13, z], .023, .023, 12)
  g.set(STEEL, CHROME, S)
  for (const s of [-1, 1]) {
    g.tube(
      curve([[x, h - .01, z], [x + s * .08, h + .03, z], [x + s * .13, h + .01, z], [x + s * .135, h - .03, z], [
        x + s * .115,
        h - .03,
        z
      ]], 10),
      .005,
      6
    )
  }
  if (!bag) return
  const X = x + .125
  const y = h - .06
  const sag = r.r(.25, .8)
  const B = s => (u, v) => {
    const a = (u - .5) * 2
    const f = Math.sqrt(Math.max(0, 1 - a * a)) * Math.sin(Math.min(1, v * 1.08 + .04) * Math.PI) ** .5
    return [X + s * a * .055 * (1 - .15 * Math.max(0, v - .85) / .15), y - v * .2, z + s * f * (.006 + .016 * v)]
  }
  for (const s of [1, -1]) {
    const n0 = g.n
    g.set(CERAMIC, [.5, .5, .4], { rust: 0, grow: 0, ex: 2 }).sheet(12, 12, B(s))
    g.paint(n0, (u, v) => v > sag ? [.42, .4, .2] : [.62, .64, .58])
  }
  g.set(PAPER, [.9, .9, .82], { rust: 0, grow: 0, ex: 99 }).quad([X - .03, y - .12, z + .0255], [X + .03, y - .12,
    z + .0255], [X + .03, y - .06, z + .022], [X - .03, y - .06, z + .022], [0, 0, 1])
  g.set(CERAMIC, [.6, .62, .58], { rust: 0, grow: 0, ex: 2 }).cyl([X, y - .2, z], [X, y - .235, z], .004, .004, 6).cyl([
    X,
    y - .235,
    z
  ], [X, y - .3, z], .01, .009, 10)
  g.set(CERAMIC, [.5, .5, .42], { rust: 0, grow: 0, ex: 2 }).tube(
    curve([[X, y - .3, z], [X + .01, .95, z + .02], [X + .06, .62, z + .05], [(X + to[0]) / 2, .56, (z + to[2]) / 2], [
      to[0],
      to[1] + .06,
      to[2]
    ], to], 26),
    .0028,
    5
  )
}

export function couch(c) {
  const { g } = c
  const r = diceFor('ward bed', c.seed, ...g.spot([0, 0, 1.1]))
  const Z = 1.1
  const Y = .545
  const hinge = -.24
  const lift = r.pick([.12, .45, .62, .8])
  const pad = r.pick([[.2, .36, .33], [.15, .23, .3], [.3, .12, .08], [.34, .31, .24]])
  g.own(r)
  g.push().move(0, 0, Z)
  // the foot: a white cover over the pump, and the bellows it rises on
  g.set(CERAMIC, WHITE, W)
  const foot = (y0, y1, a, b, k) => {
    const n0 = g.n
    g.sheet(32, 5, (u, v) => {
      const t = -u * TAU
      const e = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))) ** .82
      const q = v < .75 ? 1 - v / .75 * k : (1 - k) * (1 - (v - .75) / .25)
      const y = v < .75 ? y0 + (y1 - y0) * v / .75 : y1
      return [Math.cos(t) / e * a * q, y, Math.sin(t) / e * b * q]
    })
    for (let i = n0; i < g.n; i++) g.uv[i * 2] *= 2
  }
  foot(.1, .2, .3, .62, .06)
  foot(.2, .27, .2, .32, .1)
  g.set(RUBBER, [1.5, 1.5, 1.5])
  {
    const P = []
    for (let i = 0; i <= 14; i++) P.push([i % 2 ? .125 : .15, .265 + i * .0165])
    g.push().move(0, 0, 0)
    g.lathe(0, 0, 0, P, 24)
    g.pop()
  }
  // up and down, by foot
  for (const x of [-.25, .25]) {
    for (const z of [-.54, .54]) castor(g, x, z, r.r(0, 6))
  }
  for (const s of [-1, 1]) {
    g.set(STEEL, CHROME, S).tube([[.24, .15, .12 * s], [.4, .115, .12 * s]], .009, 6)
    g.set(RUBBER, [1.3, 1.3, 1.3]).slab(.36, .1, .12 * s - .045, .45, .125, .12 * s + .045, .008)
  }
  // the frame
  g.set(CERAMIC, WHITE, W).slab(-.22, .485, -.3, .22, .515, .34, .01)
  g.set(STEEL, CHROME, S)
  for (const x of [-.32, .32]) g.slab(x - .014, .5, hinge, x + .014, .545, .92, .004)
  for (const z of [hinge + .03, .3, .9]) {
    g.slab(-.32, .505, z - .012, .32, .53, z + .012, .003)
  }
  g.cyl([-.35, .535, hinge], [.35, .535, hinge], .013, .013, 8)
  g.set(CERAMIC, pad.map(v => v * 1.15), { rust: 0, grow: .1, ex: 4 }).push().move(0, Y, (hinge + .93) / 2)
  const seat = cushion(g, r, .7, .075, .93 - hinge - .02, { sag: .012, crown: .006, nu: 12, nv: 16, split: .3,
    piping: pad })
  g.pop()
  g.push().move(0, .535, hinge).rotX(lift)
  g.set(STEEL, CHROME, S)
  for (const x of [-.32, .32]) g.slab(x - .014, -.035, -.68, x + .014, .008, 0, .004)
  g.slab(-.32, -.03, -.66, .32, -.006, -.636, .003)
  g.set(CERAMIC, WHITE, W).slab(-.33, -.004, -.69, .33, .01, -.01, .004)
  g.set(CERAMIC, pad.map(v => v * 1.15), { rust: 0, grow: .1, ex: 4 }).push().move(0, .01, -.35)
  cushion(g, r, .7, .075, .68, { sag: .014, crown: .006, nu: 12, nv: 10, split: .2, piping: pad })
  g.pop()
  g.set(FABRIC, [.92, .9, .82], { grow: .15 })
  pillow(g, r, 0, .088, -.46, r.r(-.12, .12), .5, .32, .1)
  g.pop()
  // what holds the back up
  {
    const a = [.0, .3, hinge + .1]
    const q = [0, .535 + Math.sin(lift) * .42 - .03, hinge - Math.cos(lift) * .42]
    g.set(STEEL, [.5, .5, .5], S).cyl([0, .49, -.06], [(0 + q[0]) / 2, (.49 + q[1]) / 2, (-.06 + q[2]) / 2], .017, .017,
      10)
    g.set(STEEL, CHROME, S).cyl([0, .49, -.06], q, .009, .009, 8)
  }
  // over the foot end, a blanket; a drawn sheet of paper where nobody has lain since
  g.push().rotY(-Math.PI / 2)
  if (r.chance(.65)) {
    blanket(g, r, () => Y + .08, r.r(.1, .32), .9, -.36, .36, { drop: r.r(.14, .26), heap: r.chance(.45) ? .8 : 0,
      colour: r.pick(HEM) })
  }
  g.pop()
  // rails at the sides, one folded down
  {
    const down = r.i(0, 2)
    for (const s of [-1, 1]) {
      const d = down === (s + 1) / 2
      const y = d ? -.3 : 0
      const x = s * .385
      g.set(STEEL, CHROME, S)
      const a = -.12
      const b = .5
      const lo = .58 + y
      const hi = .84 + y
      const k = .05
      g.tube(
        curve([[x, lo, a], [x, hi - k, a], [x, hi, a + k], [x, hi, (a + b) / 2], [x, hi, b - k], [x, hi - k, b], [x, lo,
          b]], 22),
        .011,
        7
      ).cyl([x, lo + .11, a], [x, lo + .11, b], .007, .007, 6)
      for (const z of [a, b]) {
        g.slab(Math.min(x, s * .33), .505, z - .014, Math.max(x, s * .33), .53, z + .014, .003).slab(x - .012,
          Math.min(.505, lo - .02), z - .016, x + .012, Math.max(.53, lo + .02), z + .016, .004)
      }
    }
  }
  // whose bed it was, at the foot
  g.set(STEEL, CHROME, S).slab(-.12, .3, .93, .12, .61, .937, .003).slab(-.03, .585, .934, .03, .62, .952, .004)
  chart(g, r, 0, .4525, .9375, .21, .275, 'CHART')
  drip(c, r, -.72, -.72, [-.2, .66, .1], r.chance(.75))
  g.pop()
  // the lamp: a joint in the ceiling, two arms and a bowl that is turned towards the bed
  const J = [.72, c.H - .16, .55]
  const K = [.62, 2.28, .72]
  const P = [.12, 2.12, 1.12]
  const n = V.norm([-.12, -1, .02])
  g.set(CERAMIC, WHITE, W).lathe(.72, 0, .55,
    [[.1, c.H], [.1, c.H - .03], [.045, c.H - .07], [.045, c.H - .16], [0, c.H - .17]].reverse(), 20).cyl(J, K, .026,
      .022, 12).cyl(K, P, .02, .018, 12)
  g.set(STEEL, [.55, .55, .55], S)
  for (const q of [K, P]) g.blob(...q, .036, .036, .036, 12, 0)
  g.push().move(P[0], P[1] - .06, P[2]).rotZ(.12)
  g.set(STEEL, [.55, .55, .55], S).cyl([0, 0, 0], [0, .06, 0], .012, .012, 8)
  g.set(CERAMIC, WHITE, W).lathe(0, 0, 0, [[.235, -.1], [.25, -.105], [.255, -.09], [.215, -.03], [.12, .005], [0,
    .012]], 30)
  g.set(CERAMIC, [.95, .94, .88], { rust: .1, grow: 0, ex: 4 }).lathe(0, 0, 0, [[0, -.02], [.11, -.026], [.2, -.05], [
    .235,
    -.1
  ]], 30)
  g.set(STEEL, CHROME, S).tube(
    curve([[-.235, -.08, .04], [-.3, -.1, .04], [-.31, -.11, 0], [-.3, -.1, -.04], [-.235, -.08, -.04]], 12),
    .009,
    6
  )
  const on = c.lampState()
  g.set(LAMP, on ? [1, .95, .8] : [.1, .1, .1], { ex: on }).cyl([0, -.055, 0], [0, -.05, 0], .1, .09, 22)
  g.set(STEEL, [.6, .6, .6], S).cyl([0, -.075, 0], [0, -.056, 0], .05, .035, 14)
  g.pop()
  if (on) c.lamp([P[0], P[1] - .25, P[2]], [1, .95, .85], on, 6)
  g.back()
  g.hit(0, .4, Z, .85, .8, 1.9)
  g.hit(-.72, 1, Z - .72, .3, 2, .3)
}
