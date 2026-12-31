// Where the pipes of a whole section come together: risers with flanged valves, a header, a board of gauges, and the
// vessel in the middle.
// And the column of lit water next door, with what has grown round it.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const LIT1 = { rust: 0, grow: 0, ex: 1 }
const { STEEL, CERAMIC, FLESH, GLOW } = M
const TAU = Math.PI * 2
const OLD = { rust: .55, grow: .12 }
const OK = { rust: .3, grow: .1 }
const P4 = { rust: .35, grow: .12, ex: 4 }
const IRON = [.42, .4, .38]
const BRASS = [1.9, 1.3, .55]
const COPPER = [1.5, .72, .4]
const COLS = [[.62, .16, .09], [.2, .4, .5], [.7, .52, .12], [.3, .44, .28], [.62, .61, .55]]

const quiet = (c, r, fn) => {
  const { g } = c
  g.own(r)
  fn()
  g.back()
}

const bolts = (g, x, y, z, R, n, h) => {
  for (let i = 0; i < n; i++) {
    const a = (i + .5) * TAU / n
    g.cyl([x + Math.cos(a) * R, y - h, z + Math.sin(a) * R], [x + Math.cos(a) * R, y + h, z + Math.sin(a) * R], .009,
      .009, 6)
  }
}

const flange = (g, x, y, z, R) => {
  g.set(STEEL, IRON, OLD).lathe(x, y, z, [[R, -.024], [R * 1.75, -.022], [R * 1.75, -.003], [R * 1.68, 0], [R * 1.75,
    .003], [R * 1.75, .022], [R, .024]], 20)
  g.set(STEEL, [.9, .85, .8], OLD)
  bolts(g, x, y, z, R * 1.42, g.low ? 4 : 6, .034)
}

// a gate valve in an upright pipe: swollen body, bonnet, yoke and wheel towards the room
function gate(c, valve, x, y, z, R, W) {
  const { g } = c
  g.set(CERAMIC, [.16, .2, .19], P4).lathe(x, y, z, [[R, -.15], [R * 1.12, -.1], [R * 1.5, -.05], [R * 1.6, 0], [
    R * 1.5,
    .05
  ], [R * 1.12, .1], [R, .15]], 18)
  flange(g, x, y - .16, z, R)
  flange(g, x, y + .16, z, R)
  g.push().move(x, y, z).rotX(Math.PI / 2)
  const b = R * 1.3
  g.set(CERAMIC, [.16, .2, .19], P4).lathe(0, 0, 0, [[R, 0], [R * .95, b], [R * 1.35, b + .004], [R * 1.35, b + .03], [
    R * .55,
    b + .04
  ], [R * .3, b + .1], [0, b + .1]], 16)
  g.set(STEEL, BRASS, OK).cyl([0, b + .09, 0], [0, b + .165, 0], .011, .011, 8).cyl([0, b + .1, 0], [0, b + .115, 0],
    .02, .017, 6)
  g.pop()
  valve(c, x, y, z + b + .15, W)
  return z + b + .15
}

const clamp = (g, x, y, z, R) =>
  g.set(STEEL, IRON, OLD).slab(x - R * 1.5, y - .02, .02, x + R * 1.5, y + .02, z, .004).lathe(x, y, z, [[R, -.018], [
    R * 1.12,
    -.018
  ], [R * 1.12, .018], [R, .018]], 14)

const rail = (g, y) => g.set(STEEL, [.6, .58, .55], OLD).slab(-1.38, y - .025, 0, 1.38, y + .025, .045, .004)

// which way it flowed
const band = (g, r, x, y, z, R, up) => {
  g.set(CERAMIC, [.82, .8, .72], P4).lathe(x, y, z, [[R, -.09], [R + .002, -.088], [R + .002, .088], [R, .09]], 16)
  g.set(CERAMIC, [.05, .05, .05], P4)
  const n = 5
  const s = up ? 1 : -1
  const Q = (u, h) => {
    const a = u / R
    return [x + Math.sin(a) * (R + .004), y + s * h, z + Math.cos(a) * (R + .004)]
  }
  const w = R * .5
  for (let i = 0; i < n; i++) {
    const a = -w + i / n * 2 * w
    const b = a + 2 * w / n
    const H = u => .065 - Math.abs(u) / w * .06
    const L = u => Math.abs(u) < w * .42 ? -.06 : .002
    const q = [Q(a, L((a + b) / 2)), Q(b, L((a + b) / 2)), Q(b, H(b)), Q(a, H(a))]
    g.quad(...(up ? q : q.reverse()), null)
  }
}

const tag = (g, r, x, y, z) => {
  g.set(STEEL, BRASS, OK).cyl([x, y, z], [x + .012, y - .06, z + .004], .0015, .0015, 4, false)
  g.push().move(x + .014, y - .09, z + .004).rotZ(r.r(-.15, .15))
  g.cyl([0, 0, -.001], [0, 0, .0015], .032, .032, 16)
  g.pop()
}

const WALLS = {
  risers(c, r, H, { pipe, valve }) {
    const { g } = c
    rail(g, .42)
    rail(g, 2.25)
    for (let i = 0; i < 5; i++) {
      const x = -1.12 + i * .56 + r.r(-.02, .02)
      const R = r.pick([.05, .065, .085])
      const z = .2
      const t = COLS[r.i(0, 4)]
      pipe(c, [[x, 0, z], [x, H, z]], R, t, CERAMIC)
      clamp(g, x, .42, z, R)
      clamp(g, x, 2.25, z, R)
      g.set(STEEL, IRON, OLD).lathe(x, 0, z, [[R * 1.9, 0], [R * 1.9, .012], [R * 1.2, .03], [R, .05]], 16)
      if (r.chance(.85)) {
        const y = i % 2 ? 1.42 : 1.02
        const zz = gate(c, valve, x, y, z, R, .09 + R * .8)
        if (r.chance(.6)) tag(g, r, x - .05, y - .1 - R, zz)
      }
      band(g, r, x, 1.86, z, R, r.chance(.5))
    }
  },
  header(c, r, H, { pipe, valve, gauge }) {
    const { g } = c
    const t = COLS[r.i(0, 4)]
    const y = 2.2
    const z = .24
    g.push().move(0, y, z).rotZ(Math.PI / 2)
    g.set(CERAMIC, t, P4).lathe(0, 0, 0, [[0, -1.32], [.07, -1.31], [.12, -1.27], [.14, -1.2], [.14, 1.2], [.12, 1.27],
      [.07, 1.31], [0, 1.32]], 26)
    for (const q of [-1.19, 1.19, 0]) {
      g.lathe(0, q, 0, [[.14, -.012], [.146, 0], [.14, .012]], 26)
    }
    g.pop()
    for (const x of [-.95, .95]) {
      g.set(STEEL, IRON, OLD).slab(x - .03, y - .2, 0, x + .03, y - .136, .38, .005).slab(x - .03, y - .5, 0, x + .03,
        y - .16, .03, .004)
    }
    const up = (r.chance(.5) ? 1 : -1) * .3
    pipe(c, [[up, y + .1, z], [up, H, z]], .085, t, CERAMIC)
    flange(g, up, y + .24, z, .085)
    for (let i = 0; i < 4; i++) {
      const x = -1.08 + i * .72
      const R = r.pick([.05, .06, .07])
      pipe(c, [[x, 0, z], [x, y - .1, z]], R, t, CERAMIC)
      g.set(CERAMIC, t, P4).lathe(x, y - .2, z, [[R, 0], [R * 1.1, .05], [R * 1.5, .1]], 16)
      g.set(STEEL, IRON, OLD).lathe(x, 0, z, [[R * 1.9, 0], [R * 1.9, .012], [R * 1.2, .03], [R, .05]], 16)
      const zz = gate(c, valve, x, 1.12, z, R, .15)
      if (r.chance(.6)) tag(g, r, x - .05, .98, zz)
      band(g, r, x, 1.6, z, R, false)
    }
    for (const x of [-.6, .75]) {
      g.set(STEEL, BRASS, OK).cyl([x, y, z + .13], [x, y, z + .2], .014, .014, 8)
      gauge(c, x, y, z + .24)
    }
  },
  board(c, r, H, { pipe, valve, gauge }) {
    const { g } = c
    const t = r.pick([[.3, .4, .36], [.62, .6, .5], [.24, .33, .42]])
    g.set(CERAMIC, t, P4).slab(-.85, 1.1, .08, .85, 2.05, .13, .012)
    g.set(STEEL, IRON, OLD)
    for (const x of [-.7, .7]) g.slab(x - .03, 1.15, 0, x + .03, 2, .08, .003)
    g.set(CERAMIC, t.map(v => v * .72), P4).slab(-.87, 1.085, .075, .87, 1.115, .14, .004).slab(-.87, 2.035, .075, .87,
      2.065, .14, .004)
    pipe(c, [[-1.36, .5, .22], [1.36, .5, .22]], .1, COLS[r.i(0, 4)], CERAMIC)
    for (const x of [-1.05, 0, 1.05]) {
      g.set(STEEL, IRON, OLD).slab(x - .035, 0, .17, x + .035, .42, .27, .005).slab(x - .1, 0, .12, x + .1, .015, .32,
        .003)
    }
    for (const s of [-1, 1]) {
      g.push().move(s * 1.37, .5, .22).rotZ(Math.PI / 2)
      g.set(STEEL, IRON, OLD).lathe(0, 0, 0, [[0, -.02], [.17, -.02], [.17, .02], [0, .02]], 20)
      g.pop()
    }
    for (let i = 0; i < 4; i++) {
      const x = -.6 + i * .4
      for (const [y, d] of [[1.78, -.05], [1.38, .05]]) {
        gauge(c, x, y, .19)
        g.set(CERAMIC, [.8, .78, .7], { rust: 0, grow: 0, ex: 4 }).slab(x - .06, y - .125, .13, x + .06, y - .098, .133,
          .001)
        g.set(STEEL, COPPER, OK).tube(
          curve([[x, y - .05, .15], [x + d * .9, y - .12, .15], [x + d * 1.9, y - .2, .15], [x + d * 1.9, 1.06, .16], [
            x + d * 1.4,
            .9,
            .2
          ], [x + d * 1.4, .6, .22]], 12),
          .006,
          6
        )
      }
      const zz = .22
      g.set(STEEL, BRASS, OK).cyl([x, .59, zz], [x, .7, zz], .018, .018, 8).cyl([x, .7, zz - .02], [x, .7, zz + .08],
        .015, .012, 8)
      valve(c, x, .7, zz + .13, .045)
    }
  }
}

export function manifold(...a) {
  return made('iron', manifold_, a)
}

function manifold_(c, H, n, kit) { // one stretch of wall
  const r = diceFor('manifold wall', c.seed, n)
  const k = ['header', 'risers', 'board'][(n + (c.seed >>> 3)) % 3]
  quiet(c, r, () => WALLS[k](c, r, H, kit))
  c.g.hit(0, 1.2, .2, 2.76, 2.4, .42)
}

export function vessel(...a) {
  return made('iron', vessel_, a)
}

// it stands on three legs in the middle and once held something under pressure
function vessel_(c, H, { pipe, valve, gauge }) {
  const { g } = c
  const r = diceFor('manifold pump', c.seed)
  const t = r.pick([[.66, .63, .52], [.24, .4, .4], [.6, .34, .14], [.36, .42, .3]])
  const R = .56
  const y0 = .42
  const y1 = 1.95
  quiet(c, r, () => {
    g.rotY(r.i(0, 3) * Math.PI / 2 + r.r(-.3, .3))
    const head = (y, s) =>
      [[R, 0], [R * .985, .07], [R * .92, .13], [R * .75, .19], [R * .45, .235], [0, .25]].map((
        [a, b]
      ) => [a, y + s * b])
    g.set(CERAMIC, t, P4).lathe(0, 0, 0, [...head(y0, -1).reverse(), ...head(y1, 1)], 40)
    for (const y of [y0, (y0 + y1) / 2 + .12, y1]) {
      g.lathe(0, y, 0, [[R - .002, -.016], [R + .006, -.006], [R + .006, .006], [R - .002, .016]], 40)
    }
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + .5
      g.push().rotY(a)
      g.set(CERAMIC, t.map(v => v * .7), P4).slab(-.05, 0, R - .06, .05, .75, R + .012, .006).slab(-.09, 0, R - .12,
        .09, .018, R + .07, .004)
      g.slab(-.09, .56, R - .02, .09, .78, R + .018, .008)
      g.pop()
    }
    // the manhole
    g.push().move(0, 1.12, R - .04).rotX(Math.PI / 2)
    g.set(CERAMIC, t.map(v => v * .85), P4).lathe(0, 0, 0, [[.21, 0], [.21, .1], [.27, .102], [.27, .126], [.265, .13],
      [.27, .134], [.27, .16], [.2, .17], [.12, .185], [0, .19]], 30)
    g.set(STEEL, [.8, .76, .7], OLD)
    bolts(g, 0, .13, 0, .24, g.low ? 8 : 14, .045)
    g.pop()
    g.set(STEEL, IRON, OLD).tube(
      curve([[.33, .8, .44], [.35, .87, .52], [.35, 1.35, R + .06], [.2, 1.52, R + .1], [0, 1.53, R + .12], [0, 1.44,
        R + .12]], 12),
      .014,
      7
    ).tube([[-.07, 1.1, R + .15], [-.07, 1.1, R + .19], [.07, 1.1, R + .19], [.07, 1.1, R + .15]], .009, 6)
    // how full it still is
    g.push().rotY(1.25)
    g.set(STEEL, BRASS, OK)
    for (const y of [.75, 1.65]) {
      g.cyl([0, y, R - .02], [0, y, R + .1], .016, .016, 9).lathe(0, y - .03, R + .1, [[.0, 0], [.024, 0], [.024, .06],
        [0, .06]], 12)
    }
    const lv = r.r(.95, 1.35)
    g.set(CERAMIC, [.75, .8, .78], { rust: 0, grow: 0, ex: 2 }).cyl([0, lv, R + .1], [0, 1.62, R + .1], .011, .011, 10,
      false)
    g.set(CERAMIC, [.35, .5, .08], { rust: 0, grow: 0, ex: 2 }).cyl([0, .78, R + .1], [0, lv, R + .1], .011, .011, 10,
      false)
    g.set(STEEL, BRASS, OK)
    for (const x of [-.026, .026]) {
      g.cyl([x, .77, R + .1], [x, 1.63, R + .1], .004, .004, 5, false)
    }
    g.pop()
    g.push().rotY(-1.1)
    g.set(CERAMIC, [.78, .75, .64], P4).slab(-.17, 1.35, R - .035, .17, 1.58, R + .012, .003)
    text(g, ' ', 0, 1.465, R + .013, .16, [.78, .75, .64], { ink: 1, width: .3 })
    text(g, 'V ' + r.i(11, 48), 0, 1.465, R + .014, .11, [.78, .75, .64], { ink: 1 })
    g.set(STEEL, BRASS, OK).cyl([0, 1.05, R - .02], [0, 1.05, R + .1], .016, .016, 8)
    gauge(c, 0, 1.05, R + .14)
    g.pop()
    // and the valve that lets go before the steel does
    pipe(c, [[0, y1 + .22, 0], [0, H, 0]], .1, t, CERAMIC)
    flange(g, 0, y1 + .36, 0, .1)
    g.set(STEEL, BRASS, OK).lathe(.3, y1 + .12, 0, [[.03, 0], [.03, .1], [.05, .105], [.05, .13], [.032, .15], [.028,
      .28], [.012, .3], [.012, .34], [0, .345]], 14).cyl([.3, y1 + .2, 0], [.4, y1 + .2, 0], .02, .02, 9)
    pipe(c, [[0, y0 - .2, 0], [0, .12, 0], [0, .12, -.72], [0, 0, -.72]], .045, COLS[r.i(0, 4)], CERAMIC)
    g.set(STEEL, IRON, OLD).cyl([0, .5, R - .08], [0, .5, R + .1], .026, .026, 10)
    valve(c, 0, .5, R + .17, .09)
  })
  g.hit(0, 1, 0, 1.15, 2, 1.15)
}

// ---- the lit column
export function column(...a) {
  return made('iron', column_, a)
}

function column_(k) {
  const { c, g, W, D, H } = k
  const r = diceFor('manifold', c.seed)
  const x = W / 2
  const z = D / 2
  const R = .62
  const y0 = .42
  const y1 = H - .36
  const C = 1.02
  const col = [.08, .42, .75]
  const bars = 12
  const at = i => i * TAU / bars
  g.push().move(x, 0, z)
  quiet(c, r, () => {
    for (const [s, y] of [[1, 0], [-1, H]]) {
      const L = p => p.map(([a, b]) => [a, y + s * b])
      const prof = L([[1.24, 0], [1.24, .065], [1.235, .07], [1.17, .072], [1.165, .077], [1.13, .39], [1.125, .398], [
        1.115,
        .402
      ], [.74, .415], [.73, .42], [.7, .458], [.69, .46], [.64, .46]])
      g.set(CERAMIC, [.2, .23, .24], P4).lathe(0, 0, 0, s > 0 ? prof : prof.reverse(), 48)
      g.set(STEEL, IRON, OLD)
      if (s > 0) bolts(g, 0, .42, 0, .82, g.low ? 8 : 18, .016)
    }
    const h = y1 - y0
    const ph = [r.r(0, 6), r.r(0, 6)]
    const shade = (f, a) => {
      const e = Math.exp(-f * 3.2) * 1.05 + .5 * Math.exp(-(1 - f) * 5) + .1
      const m = .82 + .18 * Math.sin(a * 3 + ph[0] + Math.sin(f * 6 + ph[1]) * 1.4) * Math.sin(f * 9 + a)
      return e * m
    }
    // only the far side of the glass is drawn, from within: what floats in the water stands in front of it
    let from = g.n
    g.set(GLOW, [1, 1, 1], LIT1).sheet(g.low ? 32 : 48, g.low ? 12 : 20,
      (u, v) => [Math.sin(-u * TAU) * R, y0 + h * v, Math.cos(-u * TAU) * R]).paint(from, (u, v) => {
        const e = shade(v, u * TAU)
        return col.map((q, i) => q * .5 * e + (i === 1 ? .1 * e * e : 0))
      })
    // sand, lit from the rim
    from = g.n
    g.set(GLOW, [1, 1, 1], LIT1).sheet(g.low ? 24 : 36, 5, (u, v) => {
      const a = u * TAU
      const q = R * (1 - v)
      return [Math.sin(a) * q, y0 + .05 + .02 * Math.sin(a * 3 + ph[0]) * v * (1 - v) * 4 + .015 * v, Math.cos(a) * q]
    }).paint(from, (u, v) => {
      const e = .5 + .5 * (1 - v) + .12 * Math.sin(u * 31) * Math.sin(v * 13)
      return [.09 * e, .34 * e, .48 * e]
    })
    // and the lamp in the lid
    from = g.n
    g.set(GLOW, [1, 1, 1], LIT1).sheet(24, 3, (u, v) => {
      const a = -u * TAU
      const q = R * (1 - v)
      return [Math.sin(a) * q, y1 - .02, Math.cos(a) * q]
    }).paint(from, (u, v) => {
      const e = .35 + .65 * v
      return [.2 * e, .5 * e, .66 * e]
    })
    for (let i = 0; i < 15; i++) {
      const a = r.r(0, TAU)
      const q = R * r.r(.1, .85)
      const z2 = r.r(.02, .07)
      const k = r.r(.6, 1.2)
      g.set(CERAMIC, [.2 * k, .22 * k, .24 * k], { rust: 0, grow: .1, ex: 4 }).blob(Math.sin(a) * q, y0 + .06,
        Math.cos(a) * q, z2 * 1.3, z2 * .8, z2, 10, .2)
    }
    const dim = (y, t) => {
      const e = shade((y - y0) / h, 0)
      return t.map((q, i) => q * (.35 + .65 * e) + col[i] * .05)
    }
    // weed, all the way up towards the other lamp
    for (let i = 0; i < 11; i++) {
      const a = r.r(0, TAU)
      const q = R * Math.sqrt(r.r(.02, .6))
      const L = h * r.r(.3, .9)
      const bend = r.r(0, 6)
      const lean = r.r(.03, .09)
      const P = []
      for (let j = 0; j <= 14; j++) {
        const f = j / 14
        P.push([Math.sin(a) * q + Math.sin(f * 5 + bend) * lean * f, y0 + L * f,
          Math.cos(a) * q + Math.cos(f * 4 + bend) * lean * f])
      }
      g.set(GLOW, dim(y0 + L * .4, [.004, .022, .03]), LIT1).tube(P, f => .007 * (1 - f) + .002, 5)
      for (let j = 1; j < 14; j++) {
        const p = P[j]
        const b = j * 2.4 + bend
        const l = r.r(.07, .15) * (1.15 - j / 16)
        for (const t of [0, .06]) {
          g.leaf(p, [Math.cos(b + t * 50), 1.5, Math.sin(b + t * 50)], l, .022, .7, 4, .4)
        }
      }
    }
    // something pale that was already in there. It goes round with the water
    c.turning([0, y0, 0], () => {
      const y = y0 + h * r.r(.52, .66)
      const J = [.2, 0]
      const t = [.26, .5, .6]
      g.push().move(J[0], y, J[1]).rotZ(.2)
      const n0 = g.n
      g.set(GLOW, [1, 1, 1], LIT1).sheet(28, 8, (u, v) => {
        const e = v * 1.5
        const q = .148 * Math.cos(e) * (1 + .03 * Math.cos(u * TAU * 12) * (1 - v))
        return [Math.sin(u * TAU) * q, .115 * Math.sin(e) - .012 * (1 - v), Math.cos(u * TAU) * q]
      }).paint(n0, (u, v) => {
        const e = .34 + .22 * v * v + .12 * Math.max(0, Math.cos(u * TAU * 12)) * (1 - v) + (v < .07 ? .2 : 0)
        return [.62 * e, .95 * e, 1.1 * e]
      })
      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12
        const w = r.r(.3, .7)
        const b = r.r(0, 6)
        g.set(GLOW, t.map(v => v * .62), LIT1).tube(Array.from({ length: 9 }, (_, j) => {
          const f = j / 8
          const q = .138 * (1 - f * .45)
          return [Math.cos(a) * q + Math.sin(f * 7 + b) * .025 * f, -f * w,
            Math.sin(a) * q + Math.cos(f * 6 + b) * .025 * f]
        }), f => .0032 * (1 - f) + .001, 4)
      }
      for (let i = 0; i < 4; i++) {
        const b = i * 1.57
        g.set(GLOW, t.map(v => v * .85), LIT1).tube(Array.from({ length: 8 }, (_, j) => {
          const f = j / 7
          return [Math.cos(b) * .03 + Math.sin(f * 9 + b) * .02, .02 - f * .3,
            Math.sin(b) * .03 + Math.cos(f * 9 + b) * .02]
        }), f => .012 * (1 - f) + .002, 5)
      }
      g.pop()
      for (let i = 0; i < 46; i++) {
        const a = r.r(0, TAU)
        const q = R * Math.sqrt(r.r(0, .85))
        const y2 = y0 + h * r.r(.03, .97)
        const z2 = r.r(.0015, .005)
        g.set(GLOW, dim(y2, [.14, .38, .5]), LIT1).blob(Math.sin(a) * q, y2, Math.cos(a) * q, z2, z2, z2, 5, 0)
      }
    }, 'y', .09)
    // bubbles that stopped against the glass
    for (let i = 0; i < 26; i++) {
      const a = r.r(0, TAU)
      const y = r.r(y0 + .1, y1 - .1)
      const q = r.r(.003, .009)
      g.set(GLOW, [.12, .36, .5], LIT1).push().rotY(a).move(0, y, R - q * .4).blob(0, 0, 0, q, q, q * .6, 7, 0).pop()
    }
    // what shows that there is glass
    for (const [a, b] of [[.4, .012], [.47, .004], [1.9, .008], [3.3, .012], [3.38, .004], [4.9, .008]]) {
      const A = [Math.sin(a) * (R + .001), 0, Math.cos(a) * (R + .001)]
      const B = [Math.sin(a + b * 1.6) * (R + .001), 0, Math.cos(a + b * 1.6) * (R + .001)]
      g.set(GLOW, [.06, .2, .3], LIT1).quad([A[0], y0 + .08, A[2]], [B[0], y0 + .08, B[2]], [B[0], y1 - .08, B[2]], [
        A[0],
        y1 - .08,
        A[2]
      ])
    }
    const grip = (a, y, q) => [Math.sin(a) * q, y, Math.cos(a) * q]
    const skin = (t, o = {}) => g.set(FLESH, t, { rust: 0, grow: 0, ...o })
    for (let i = 0; i < 9; i++) {
      const a = r.r(0, TAU)
      const t = r.r(.35, 1.1) * (r.chance(.5) ? 1 : -1)
      const top = r.r(.55, 1)
      const fat = r.r(.016, .04)
      const P = []
      for (let j = 0; j <= 26; j++) {
        const f = j / 26
        const y = y0 - .07 + f * (y1 - y0) * top
        const b = a + f * t * 2 + .12 * Math.sin(f * 11 + i)
        const rr = fat * (1 - f) ** .6 + .004
        P.push(grip(b, y, R + rr * .8 + .05 * Math.max(0, Math.sin(f * 9 + i * 2)) * (1 - f)))
      }
      skin([.32, .37, .46]).tube(P, f => fat * (1 - f) ** .6 + .003, 8)
      // one that has reached the cage and taken hold
      for (const j of [7, 11, 15, 19, 22]) {
        if (r.chance(.25)) continue
        const p = P[j]
        const b = Math.atan2(p[0], p[2])
        const s = r.chance(.5) ? 1 : -1
        const L = r.r(.12, .34)
        if (r.chance(.4)) {
          const i2 = Math.round((b + s * .1) / TAU * bars)
          const e = at(i2)
          const q = [p]
          for (let v = 1; v <= 30; v++) {
            const f = v / 30
            const w = Math.max(0, f - .4) / .6
            if (f < .4) {
              const m = f / .4
              const A = b + (e - b) * m
              const Q = R + (C - .035 - R) * m
              q.push(grip(A, p[1] + .16 * f, Q))
            } else {
              const u = w * 11
              const A = grip(e, 0, C)
              q.push([A[0] + Math.sin(e + Math.PI + u) * .029, p[1] + .064 + w * .2,
                A[2] + Math.cos(e + Math.PI + u) * .029])
            }
          }
          skin([.4, .42, .5]).tube(q, f => .011 * (1 - f) + .003, 6)
        } else {
          const q = []
          for (let v = 0; v <= 8; v++) {
            const f = v / 8
            q.push(grip(b + s * L * f * 1.1, p[1] + L * f * (1.1 - f * .6), R + .008 + .03 * Math.sin(f * 3.1)))
          }
          skin([.4, .42, .5]).tube(q, f => .01 * (1 - f) + .002, 6)
        }
      }
    }
    // the pale ones
    for (let i = 0; i < 7; i++) {
      const a = i * .9 + r.r(-.2, .2)
      const y = r.r(.75, H - .85)
      const q = r.r(.06, .115)
      g.push().rotY(a).move(0, y, R).rotX(Math.PI / 2 + r.r(-.35, .15))
      skin([.62, .6, .62]).lathe(0, 0, 0, [[q * .75, 0], [q * .5, .02], [q * .32, q * .7], [q * .45, q * 1.1], [q,
        q * 1.5], [q * 1.08, q * 1.56], [q * .96, q * 1.52], [q * .5, q * 1.2], [0, q * 1.05]], 18)
      skin([.8, .62, .6])
      for (let j = 0; j < 9; j++) {
        const b = j * TAU / 9
        const e = q * .72
        g.tube([[Math.cos(b) * e * .5, q * 1.12, Math.sin(b) * e * .5], [Math.cos(b) * e * .8, q * 1.6,
          Math.sin(b) * e * .8], [Math.cos(b) * e * 1.05, q * 1.95, Math.sin(b) * e * 1.05]], f =>
          .006 * (1 - f) + .002, 5)
      }
      g.pop()
    }
    g.set(STEEL, [.62, .62, .6], OLD)
    for (let i = 0; i < bars; i++) {
      const p = grip(at(i), 0, C)
      g.cyl([p[0], .4, p[2]], [p[0], H - .4, p[2]], .015, .015, 8, false).lathe(p[0], .41, p[2], [[.032, 0], [.032,
        .012], [.016, .03]], 10)
    }
    for (const y of [1.02, H - .8]) {
      g.tube(Array.from({ length: 49 }, (_, i) => grip(i * TAU / 48, y, C)), .014, 6)
    }
    g.push().rotY(at(.5))
    g.set(CERAMIC, [.2, .23, .24], P4).slab(-.24, .1, 1.1, .24, .31, 1.235, .01)
    g.pop()
    g.push().rotY(at(.5))
    g.set(STEEL, BRASS, OK).slab(-.2, .13, 1.234, .2, .28, 1.24, .002)
    text(g, ' ', 0, .205, 1.241, .12, [.5, .36, .15], { ink: 1, width: .36 })
    text(g, 'DO NOT TAP', 0, .205, 1.242, .05, [.5, .36, .15], { ink: 1 })
    g.pop()
    // a small star in it, at the height of a hand
    g.push().rotY(at(.5))
    g.set(CERAMIC, [.75, .88, .95], { rust: 0, grow: 0, ex: 2 })
    for (let i = 0; i < 9; i++) {
      const a = i * .7 + r.r(-.2, .2)
      const L = r.r(.03, .085)
      const s = Math.sin(a)
      const q = Math.cos(a)
      const P = (e, w) => {
        const u = (e * s + w * q) / R
        return [Math.sin(u) * (R + .002), 1.45 + e * q - w * s, Math.cos(u) * (R + .002)]
      }
      g.quad(P(0, .0013), P(L, .0003), P(L, -.0003), P(0, -.0013), null)
    }
    g.pop()
  })
  g.pop()
  g.hit(x, H / 2, z, 2.1, H, 2.1)
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + .785
    c.lamp([x + Math.cos(a) * 1.5, H / 2, z + Math.sin(a) * 1.5], col, 1, 7)
  }
  for (const a of [0, 1.5708, 3.1416, 4.7124]) {
    c.use('look', [x + Math.cos(a) * 1.05, 1.4, z + Math.sin(a) * 1.05], { what: 'tank', label: 'Look closer' })
  }
}
