// The living room nobody listed: an electric fire behind a proper mantelpiece, the chairs drawn up to it, and a radio
// on the chest of drawers.
import { M, curve, plank } from './geo.js'
import { cushion } from './cushion.js'
import { CLOCKS } from './clocks.js'
import { openbook } from './reading.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, GLOW, LAMP } = M
const TAU = Math.PI * 2
const N = { rust: 0, grow: .05 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const L4 = { rust: .1, grow: .12, ex: 4 }
const S = { rust: .15, grow: .03 }
const LIT = { rust: 0, grow: 0, ex: 1 }
const BRASS = [1.4, 1.0, .5]
const IRON = [.14, .14, .15]
const O = { rust: 0, grow: .08 }

export function fireplace(c) {
  c.g.loose(diceFor('fireplace', c.seed), (g, r) => { // back at z = 0
    const wood = r.pick([[1.15, .72, .42], [.75, .44, .27], [1.3, .95, .62]])
    const glaze = r.pick([[.12, .34, .26], [.42, .12, .08], [.14, .26, .42]])
    const on = c.lampState(.92) ? 1 : 0
    const Z = .34
    const X = .37
    const Y = .64
    // the wooden front: two posts, a frieze, the shelf
    g.set(TIMBER, wood, N)
    for (const s of [-1, 1]) {
      g.slab(s * .69 - .12, 0, 0, s * .69 + .12, 1.02, Z, .006).slab(s * .69 - .135, 0, 0, s * .69 + .135, .14, Z + .02,
        .008).slab(s * .69 - .075, .22, Z - .01, s * .69 + .075, .8, Z + .012, .008).slab(s * .69 - .135, .84, 0,
          s * .69 + .135, .87, Z + .025, .008)
    }
    g.slab(-.58, .84, 0, .58, 1.02, Z - .02, .003).slab(-.42, .885, Z - .03, .42, .98, Z - .006, .008).slab(-.86, 1.02,
      0, .86, 1.05, Z + .05, .01).slab(-.93, 1.05, 0, .93, 1.09, Z + .1, .012)
    // glazed tiles round the opening, on dark mortar
    const T = .096
    const z = Z - .055
    g.set(CERAMIC, [.1, .09, .08], L4).slab(-.58, 0, .02, -X, .845, z, 0).slab(X, 0, .02, .58, .845, z, 0).slab(-X, Y,
      .02, X, .845, z, 0)
    for (let j = 0; j < 9; j++) {
      for (let i = 0; i < 12; i++) {
        const x = -.576 + i * T
        const y = .002 + j * .0935
        if (x + T > -X + .001 && x < X - .001 && y + .02 < Y) continue
        g.set(CERAMIC, glaze.map(v => v * r.r(.75, 1.25)), C2).quad([x + .003, y + .003, z + .002], [x + T - .003,
          y + .003, z + .002], [x + T - .003, y + .0905, z + .002], [x + .003, y + .0905, z + .002], [0, 0, 1])
      }
    }
    // inside: brick, sooted by a painter
    const side = (a, b, d, e, n) => {
      const f = g.n
      g.set(CERAMIC, [1, 1, 1], L4).quad(a, b, d, e, n, [0, 0, 1, 0, 1, 1, 0, 1])
      g.paint(f, (u, v) => [.2, .08, .05].map(q => q * (1 - v * .8)))
    }
    const B = .03
    for (let j = 0; j < 9; j++) {
      for (let i = -1; i < 4; i++) {
        const w = .2
        const x0 = Math.max(-X, -X + (i + (j & 1) * .5) * w + .004)
        const x1 = Math.min(X, -X + (i + 1 + (j & 1) * .5) * w - .004)
        const y0 = j * .072 + .003
        const y1 = Math.min(Y, y0 + .064)
        if (x1 - x0 < .02) continue
        const k = r.r(.7, 1.2) * (1 - j * .09)
        g.set(CERAMIC, [.24 * k, .1 * k, .06 * k], L4).quad([x0, y0, B + .002], [x1, y0, B + .002], [x1, y1, B + .002],
          [x0, y1, B + .002], [0, 0, 1])
      }
    }
    g.set(CERAMIC, [.05, .045, .04], L4).quad([-X, 0, B], [X, 0, B], [X, Y, B], [-X, Y, B], [0, 0, 1])
    side([-X, 0, z], [-X, 0, B], [-X, Y, B], [-X, Y, z], [1, 0, 0])
    side([X, 0, B], [X, 0, z], [X, Y, z], [X, Y, B], [-1, 0, 0])
    g.set(CERAMIC, [.03, .03, .03], L4).quad([-X, Y, B], [X, Y, B], [X, Y, z], [-X, Y, z], [0, -1, 0])
    g.set(CERAMIC, [.23, .24, .25], L4).slab(-.86, 0, .02, .86, .035, .8, .008) // the hearthstone
    // the fire: a glowing bed under logs that were cast, not grown
    g.set(STEEL, IRON, S)
    for (let i = 0; i < 9; i++) {
      const x = -.28 + i * .07
      g.tube(curve([[x, .12, .07], [x, .11, .2], [x, .13, .27], [x, .22, .285]], 7), .006, 6)
    }
    g.cyl([-.3, .15, .28], [.3, .15, .28], .007, .007, 7).cyl([-.3, .21, .286], [.3, .21, .286], .008, .008, 7)
    for (const s of [-1, 1]) {
      g.cyl([s * .3, .035, .27], [s * .3, .3, .285], .011, .008, 9).blob(s * .3, .315, .285, .017, .02, .017, 10, 0)
        .cyl([s * .3, .035, .08], [s * .3, .13, .08], .009, .009, 7)
    }
    {
      const n = g.n
      g.set(on ? GLOW : CERAMIC, [1, 1, 1], on ? LIT : L4).sheet(26, 10,
        (u,
          v) => [-.3 + u * .6, .13 + .035 * Math.sin(u * 3.14) + .012 * Math.sin(u * 41) * Math.sin(v * 23),
          .26 - v * .2])
      g.paint(n, (u, v) => {
        const k = .5 + .5 * Math.sin(u * 37 + 2) * Math.sin(v * 19 + 1)
        return on ? [.16 + .5 * k * k, .025 + .15 * k * k * k, .008] : [.1 + .05 * k, .08, .07]
      })
    }
    const log = (a, b, q) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const l = Math.hypot(...d)
      const yaw = Math.atan2(-d[2], d[0])
      const tilt = Math.asin(d[1] / l)
      const p = r.r(0, 6)
      g.push().move(...a).rotY(yaw).rotZ(tilt)
      const n = g.n
      g.set(CERAMIC, [1, 1, 1], L4).sheet(18, 10, (u, v) => {
        const w = -u * TAU
        const k = q * (1 + .07 * Math.sin(w * 3 + p) + .05 * Math.sin(w * 5 + v * 6 + p))
        return [v * l, Math.sin(w) * k, Math.cos(w) * k]
      })
      g.paint(n, (u, v) => {
        const under = Math.max(0, -Math.sin(-u * TAU))
        const k = .7 + .3 * Math.sin(u * 60) * Math.sin(v * 9 + p)
        return on ? [.075 * k + .22 * under, .042 * k + .03 * under, .026 * k] : [.09 * k, .055 * k, .035 * k]
      })
      for (const s of [0, 1]) {
        g.set(CERAMIC, [.24, .15, .08], L4).cyl([s * l + (s ? 0 : -.001), 0, 0], [s * l + (s ? .001 : 0), 0, 0],
          q * .97, q * .97, 16)
      }
      g.pop()
    }
    log([-.27, .2, .15], [.24, .2, .2], .045)
    log([-.2, .21, .23], [.27, .215, .11], .038)
    log([-.1, .285, .12], [.17, .29, .23], .042)
    if (on) c.lamp([0, .34, .5], [.95, .33, .09], 60, 6)
    // brass rail round the stone, irons for a fire that needs none, and the flex that gives it away
    g.set(STEEL, BRASS, S).tube(
      curve([[-.8, .16, .3], [-.8, .16, .7], [-.74, .16, .76], [.74, .16, .76], [.8, .16, .7], [.8, .16, .3]], 25),
      .011,
      8
    )
    for (const [x, q] of [[-.8, .34], [.8, .34], [-.77, .73], [.77, .73], [0, .76]]) {
      g.lathe(x, .035, q, [[.022, 0], [.012, .015], [.008, .06], [.012, .1], [.008, .125]], 12)
    }
    {
      const x = r.chance(.5) ? 1.06 : -1.06
      g.lathe(x, 0, .2, [[0, 0], [.09, 0], [.085, .015], [.02, .03], [.01, .05], [.01, .6], [.02, .62], [0, .65]], 18)
        .cyl([x - .07, .55, .2], [x + .07, .55, .2], .006, .006, 7)
      g.set(STEEL, IRON, S)
      g.cyl([x - .065, .1, .21], [x - .065, .57, .21], .006, .006, 7).cyl([x + .065, .16, .21], [x + .065, .57, .21],
        .006, .006, 7).slab(x + .03, .06, .205, x + .1, .17, .215, .004)
      g.set(STEEL, BRASS, S)
      for (const s of [-1, 1]) g.blob(x + s * .065, .59, .21, .012, .026, .012, 10, 0)
      g.hit(x, .32, .2, .2, .64, .18)
      const q = -Math.sign(x)
      g.set(CERAMIC, [.12, .09, .07], C2).tube(
        curve([[q * .36, .045, .1], [q * .6, .042, .82], [q * .95, .008, .5], [q * 1.02, .006, .12], [q * 1.05, .1,
          .035], [q * 1.05, .24, .03]], 21),
        .0045,
        6
      )
      g.set(CERAMIC, [.85, .82, .72], C2).slab(q * 1.05 - .045, .22, 0, q * 1.05 + .045, .31, .012, .004).slab(
        q * 1.05 - .02,
        .235,
        .012,
        q * 1.05 + .02,
        .28,
        .04,
        .006
      )
    }
    // on the shelf: a clock, two candlesticks, somebody in a frame. Over it a painting (a mirror here cost a
    // millisecond and showed next to nothing)
    {
      const h = r.i(1, 12)
      const m = r.i(0, 59)
      g.set(TIMBER, wood.map(v => v * .7), N).slab(-.17, 1.09, .13, .17, 1.12, .27, .006).slab(-.125, 1.12, .15, .125,
        1.24, .25, .01).cyl([0, 1.235, .15], [0, 1.235, .25], .125, .125, 30)
      g.push().move(0, 0, .249)
      CLOCKS.small[4]({ ...c, g }, r, 0, 1.23, h, m)
      g.pop()
    }
    for (const s of [-1, 1]) {
      g.set(STEEL, BRASS, S).lathe(s * .4, 1.09, .2, [[0, 0], [.05, 0], [.048, .01], [.014, .025], [.009, .06], [.016,
        .08], [.009, .1], [.009, .15], [.022, .165], [.022, .172], [0, .172]], 18)
      g.set(CERAMIC, [1.05, .98, .78], C2).cyl([s * .4, 1.25, .2], [s * .4, 1.25 + r.r(.05, .16), .2], .011, .0105, 12)
    }
    {
      const x = r.chance(.5) ? .66 : -.66
      g.push().move(x, 1.09, .2).rotY(-x * .4).rotX(-.17)
      g.set(STEEL, BRASS, S).slab(-.075, 0, -.006, .075, .2, .006, .003)
      g.set(CERAMIC, [.72, .66, .54], C2).slab(-.062, .013, .006, .062, .187, .008, 0)
      g.set(CERAMIC, [.2, .16, .13], C2)
      for (const [q, w, h] of [[-.022, .02, .1], [.02, .022, .115], [.002, .013, .06]]) {
        g.slab(q - w, .02, .0082, q + w, .02 + h * .72, .009, 0).cyl([q, .02 + h * .86, .0082], [q, .02 + h * .86,
          .0092], w * .62, w * .62, 14)
      }
      g.pop()
      g.set(CERAMIC, glaze.map(v => v * 1.7), C2).lathe(-x, 1.09, .19, [[0, 0], [.03, 0], [.05, .05], [.045, .1], [.018,
        .15], [.024, .17], [.02, .17], [0, .02]], 20)
    }
    if (c.H > 2.7) {
      const y0 = 1.42
      const y1 = 2.12
      const w = .62
      g.set(TIMBER, wood.map(v => v * .8), N).slab(-w - .06, y0 - .06, 0, w + .06, y0, .04, .01).slab(-w - .06, y1, 0,
        w + .06, y1 + .06, .04, .01).slab(-w - .06, y0, 0, -w, y1, .04, .01).slab(w, y0, 0, w + .06, y1, .04, .01)
      {
        const n = g.n
        const p = r.r(0, 6)
        const sun = r.r(-.6, .6)
        const hz = .46
        g.set(CERAMIC, [1, 1, 1], { rust: 0, grow: .04, ex: 4 }).sheet(44, 30,
          (u, v) => [-w + u * w * 2, y0 + v * (y1 - y0), .02])
        g.paint(n, (u, v) => {
          const x = u * 2 - 1
          const d = Math.hypot((x - sun) * 1.6, (v - .66) * 1.3)
          const dab = .06 * Math.sin(u * 61 + v * 23 + p) * Math.sin(v * 71 - u * 17)
          const glow = Math.exp(-d * d * 9)
          if (v > hz) {
            const h = (v - hz) / (1 - hz)
            const cl = Math.max(0, Math.sin(v * 26 + Math.sin(u * 5 + p) * 1.6)) * .16
            return [.5 - .28 * h + .4 * glow + cl + dab, .42 - .14 * h + .24 * glow + cl * .9 + dab,
              .36 + .04 * h + .06 * glow + cl * .8 + dab]
          }
          const e = v / hz
          const wv = .5 + .5 * Math.sin(v * 95 / (.5 + e) + Math.sin(u * 9 + p) * 2.2)
          const way = Math.exp(-(((x - sun) / (.12 + .3 * (1 - e))) ** 2))
          return [.05 + .08 * e + .1 * wv * (1 - e) + .42 * way * wv,
            .13 + .09 * e + .12 * wv * (1 - e) + .26 * way * wv, .17 + .09 * e + .1 * wv * (1 - e) + .08 * way * wv]
        })
        // the sea, by somebody who had only heard about it
        const bx = -sun * .55 * w
        const by = y0 + (y1 - y0) * .4
        const tri = (...q) => g.quad(q[0], q[1], q[2], q[2], [0, 0, 1])
        g.set(CERAMIC, [.09, .06, .05], C2).quad([bx - .06, by, .022], [bx + .055, by, .022], [bx + .075, by + .022,
          .022], [bx - .075, by + .02, .022], [0, 0, 1])
        g.set(CERAMIC, [.72, .56, .4], C2)
        tri([bx + .004, by + .03, .022], [bx + .062, by + .032, .022], [bx + .004, by + .16, .022])
        g.set(CERAMIC, [.6, .46, .34], C2)
        tri([bx - .05, by + .03, .022], [bx - .004, by + .03, .022], [bx - .004, by + .135, .022])
      }
      g.hit(0, (y0 + y1) / 2, .02, w * 2 + .12, y1 - y0 + .12, .04)
    }
    g.hit(0, .55, .2, 1.8, 1.09, .4)
    c.surf([.27, 1.095, .3])
    if (c.H > 2.7) c.use('look', [0, 1.77, .06], { what: 'seapiece', label: 'A painting' })
    c.use('look', [0, .5, .35], { what: on ? 'fire' : 'fireout', label: 'The fire' })
  }, c)
}

// four drawers that open, and the radio
export function dresser(c) {
  c.g.loose(diceFor('fireplace drawers', c.seed), (g, r) => {
    const t = r.pick([[1.2, .76, .48], [.8, .48, .3], [1.35, 1, .66]])
    const w = .5
    const d = .46
    const h = .84
    g.set(TIMBER, t, N).slab(-w, .12, .015, -w + .025, h, d, .003).slab(w - .025, .12, .015, w, h, d, .003).slab(-w,
      .12, .015, w, .145, d, .003).slab(-w, .12, .015, w, h, .03, 0).slab(-w - .025, h, .01, w + .025, h + .025,
        d + .035, .008)
    for (const x of [-1, 1]) {
      for (const z of [.06, d - .05]) {
        g.lathe(x * (w - .06), 0, z, [[.014, 0], [.026, .03], [.018, .06], [.03, .1], [.03, .12]], 12)
      }
    }
    const row = (x0, x1, y0, y1) => {
      const x = (x0 + x1) / 2
      const a = (x1 - x0) / 2 - .003
      const o = r.chance(.14) ? r.r(.05, .16) : 0
      const z = d + o
      const tint = plank(r, t, .88, 1.08)
      const id = c.part([x, (y0 + y1) / 2, z], 'slide', () => {
        g.push().move(x, y0, z)
        g.set(TIMBER, tint, N).slab(-a, .003, -.004, a, y1 - y0 - .003, .016, .004).slab(-a + .01, .012, -.4, a - .01,
          .02, 0, 0).slab(-a + .01, .012, -.4, -a + .02, y1 - y0 - .03, 0, 0).slab(a - .02, .012, -.4, a - .01,
            y1 - y0 - .03, 0, 0).slab(-a + .01, .012, -.4, a - .01, y1 - y0 - .03, -.392, 0)
        g.set(STEEL, BRASS, S)
        for (const s of a > .3 ? [-.24, .24] : [0]) {
          g.push().move(s, (y1 - y0) / 2, .016).rotX(Math.PI / 2).lathe(0, 0, 0, [[.008, 0], [.008, .012], [.019, .02],
            [.016, .031], [0, .033]], 14).pop()
        }
        g.pop()
      }, { mv: [0, 0, .27], name: 'drawer' })
      c.stash([x, y0 + .04, z - .12], id)
    }
    row(-w + .025, 0, .66, h)
    row(0, w - .025, .66, h)
    row(-w + .025, w - .025, .41, .66)
    row(-w + .025, w - .025, .145, .41)
    const y = h + .025
    g.set(TIMBER, t.map(v => v * .75), N).slab(-.36, y + .012, .1, .2, y + .33, .34, .04)
    g.set(CERAMIC, [.07, .06, .05], C2)
    for (const x of [-.3, .14]) g.cyl([x, y, .22], [x, y + .013, .22], .02, .02, 10)
    g.set(FABRIC, [.8, .68, .46], N).slab(-.325, y + .05, .338, -.07, y + .295, .344, .004)
    g.set(TIMBER, t.map(v => v * .75), N)
    for (let i = 1; i < 5; i++) {
      g.slab(-.325 + i * .051 - .004, y + .05, .342, -.325 + i * .051 + .004, y + .295, .35, .002)
    }
    g.set(GLOW, [.8, .46, .14], LIT).slab(-.045, y + .2, .338, .17, y + .285, .343, 0)
    g.set(CERAMIC, [.12, .07, .04], C2)
    for (let i = 0; i < 9; i++) {
      g.slab(-.03 + i * .022, y + .225, .3432, -.0285 + i * .022, y + (i % 3 ? .245 : .26), .3436, 0)
    }
    g.set(CERAMIC, [.7, .08, .04], C2).slab(.085, y + .203, .3434, .088, y + .282, .3442, 0)
    for (const x of [0, .125]) {
      g.set(CERAMIC, [.85, .78, .6], C2).push().move(x, y + .11, .34).rotX(Math.PI / 2).lathe(0, 0, 0, [[.036, 0], [
        .034,
        .02
      ], [.028, .026], [0, .026]], 20).pop()
    }
    {
      const q = r.pick([[.75, .3, .2], [.3, .5, .55], [.88, .82, .68]])
      g.set(CERAMIC, q, C2).lathe(.36, y, .2, [[0, 0], [.035, 0], [.055, .06], [.04, .13], [.022, .17], [.03, .2], [
        .026,
        .2
      ], [.018, .17], [0, .03]], 20)
      g.set(TIMBER, [.4, .28, .16], N)
      for (let i = 0; i < 5; i++) {
        const a = r.r(0, 6)
        const k = r.r(.05, .12)
        const l = r.r(.18, .32)
        g.tube(
          curve([[.36, y + .1, .2], [.36 + Math.cos(a) * k * .4, y + .2 + l * .5, .2 + Math.sin(a) * k * .3], [
            .36 + Math.cos(a) * k,
            y + .2 + l,
            .2 + Math.sin(a) * k * .5
          ]], 6),
          .0022,
          5
        )
        g.set(FABRIC, [.75, .62, .4], N).blob(.36 + Math.cos(a) * k, y + .205 + l, .2 + Math.sin(a) * k * .5, .01, .026,
          .01, 8, 0)
        g.set(TIMBER, [.4, .28, .16], N)
      }
    }
    g.hit(0, .44, d / 2, 1.05, .88, d + .03)
    g.hit(-.08, 1.03, .22, .58, .34, .26)
    c.use('radio', [-.08, 1.05, .36])
    c.surf([.42, y + .003, .38])
  }, c)
}

// Drawn in the frame of the fireside: its middle at the origin, the fire towards +z. sofa and book lamp come from
// outside
export function fireside(c, sofa) {
  c.g.loose(diceFor('fireplace things', c.seed), (g, r) => {
    // a fringe
    const wood = r.pick([[1.2, .8, .5], [.8, .5, .32]])
    const warm = [1, .66, .34]
    g.set(FABRIC, [.5, .12, .08], N).slab(-1.5, 0, -1.1, 1.5, .014, 1.1, .004)
    g.set(FABRIC, [.75, .5, .2], N).slab(-1.32, .012, -.92, 1.32, .017, .92, .002)
    g.set(FABRIC, [.45, .1, .08], N).slab(-1.18, .015, -.78, 1.18, .02, .78, .002)
    g.set(FABRIC, [.8, .68, .45], N)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 40; i++) {
        const z = -1.08 + i * .0554
        g.quad([s * 1.5, .008, z], [s * 1.5, .008, z + .018], [s * (1.56 + .012 * Math.sin(i * 2.3)), .004, z + .016], [
          s * (1.56 + .012 * Math.sin(i * 2.3)),
          .004,
          z + .002
        ], [0, 1, 0])
      }
    }
    g.push().move(-.35, 0, -1.8)
    g.solid = true
    sofa()
    g.solid = false
    g.pop()
    // the low table: rounded ends, a shelf for magazines
    {
      const x = -.35
      const z = -.1
      const top = (y0, y1, a, b, t) => {
        g.set(TIMBER, t, N)
        const P = u => {
          const q = u * TAU
          const k = 4
          const s = (Math.abs(Math.cos(q)) ** k + Math.abs(Math.sin(q)) ** k) ** (-1 / k)
          return [Math.cos(q) * s, Math.sin(q) * s]
        }
        g.sheet(48, 3, (u, v) => {
          const [p, q] = P(u)
          return [x + p * a * v, y1, z + q * b * v]
        }).sheet(48, 2, (u, v) => {
          const [p, q] = P(u)
          return [x + p * a * (1 - v * .02), y0 + (y1 - y0) * (1 - v), z + q * b * (1 - v * .02)]
        })
      }
      top(.395, .425, .6, .33, wood)
      top(.17, .185, .5, .24, wood.map(v => v * .85))
      g.set(TIMBER, wood.map(v => v * .9), N)
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
          g.cyl([x + a * .5, 0, z + b * .25], [x + a * .45, .4, z + b * .2], .014, .022, 12)
        }
      }
      for (let i = 0; i < 3; i++) {
        g.push().move(x + .18 + i * .012, .186 + i * .008, z).rotY(r.r(-.25, .25))
        g.set(CERAMIC, r.pick([[.7, .2, .14], [.2, .4, .5], [.85, .7, .35], [.8, .78, .7]]), C2).slab(-.1, 0, -.14, .1,
          .007, .14, .001)
        g.pop()
      }
      g.set(CERAMIC, [.85, .35, .2], C2).lathe(x - .33, .425, z + .06, [[0, .004], [.034, .003], [.04, .09], [.037,
        .092], [.034, .014], [0, .012]], 18)
      g.push().move(x + .08, .426, z + .02).rotY(Math.PI + r.r(-.3, .3))
      openbook(g, r)
      g.pop()
      g.hit(x, .21, z, 1.16, .43, .62)
      c.surf([x + .42, .43, z - .1])
    }
    // standing lamp
    {
      const x = 1.18
      const z = -1.15
      g.set(STEEL, BRASS, S).lathe(x, 0, z, [[0, 0], [.15, 0], [.15, .012], [.05, .03], [.014, .05], [.012, 1.46], [0,
        1.46]], 24)
      g.set(LAMP, [1, .72, .4], { ex: 1 }).lathe(x, 1.42, z, [[.23, 0], [.15, .28]], 28)
      c.lamp([x, 1.45, z], warm, 1, 8)
      g.hit(x, .85, z, .16, 1.7, .16)
    }
    // a chair of one's own, turned half to the fire
    const cloth = r.pick([[.26, .36, .27], [.5, .2, .14], [.3, .32, .44], [.62, .46, .24]])
    const dark = cloth.map(v => v * .55)
    const at = (x, y, z, f) => {
      g.push().move(x, y, z)
      f()
      g.pop()
    }
    g.push().move(1.28, 0, -.2).rotY(-.62)
    g.set(TIMBER, wood.map(v => v * .7), N)
    for (const x of [-.27, .27]) {
      for (const z of [-.24, .27]) g.cyl([x * 1.04, 0, z * 1.05], [x, .16, z], .014, .024, 12)
    }
    g.set(FABRIC, cloth.map(v => v * .85), O).slab(-.35, .15, -.31, .35, .32, .32, .03)
    g.set(FABRIC, cloth, O)
    at(0, .31, .03, () => cushion(g, r, .52, .16, .58, { sag: .05, crown: .03, piping: dark }))
    g.set(FABRIC, cloth, O)
    for (const s of [-1, 1]) {
      at(s * .335, .15, .02, () => cushion(g, r, .15, .43, .66, { R: .065, sag: .01, crown: 0, nu: 10, nv: 14 }))
      at(s * .35, .5, -.17, () => {
        g.rotZ(s * .05).rotY(-s * .2)
        cushion(g, r, .1, .56, .27, { R: .045, sag: 0, crown: 0, nu: 10, nv: 12 })
      })
    }
    // and its back
    at(0, .72, -.33, () => {
      g.rotX(Math.PI / 2 - .17)
      cushion(g, r, .62, .17, .82, { sag: .025, crown: .045, piping: dark, nv: 16 })
    })
    g.set(FABRIC, cloth.map(v => v * .8), O)
    at(0, .72, -.24, () => {
      g.rotX(-Math.PI / 2 - .17)
      cushion(g, r, .6, .13, .8, { R: .03, sag: 0, crown: 0 })
    })
    g.hit(0, .3, 0, .78, .6, .68)
    g.hit(0, .75, -.3, .7, .9, .16)
    c.use('seat', [0, .5, .05], { what: 'fireside', f: g.pt([0, 0, 1]).map((v, i) => v - g.pt([0, 0, 0])[i]) })
    g.pop()
    // the basket beside it, and what was to become a scarf
    g.push().move(1.62, 0, .42)
    g.set(TIMBER, [1.15, .82, .46], N)
    for (let i = 0; i < 6; i++) {
      const y = .012 + i * .026
      const q = .125 + i * .007
      g.tube(
        Array.from({ length: 25 },
          (_, k) => [Math.cos(k * TAU / 24) * q, y + .004 * Math.sin(k * Math.PI + i * 3), Math.sin(k * TAU / 24) * q]),
        .013,
        6
      )
    }
    g.cyl([0, 0, 0], [0, .012, 0], .125, .125, 20)
    const wool = [r.pick([[.7, .16, .1], [.2, .38, .55]]), r.pick([[.9, .78, .5], [.35, .5, .3]]), [.85, .82, .74]]
    ;[[-.05, .1, .03], [.055, .1, .045], [.01, .115, -.06]].forEach((p, i) => {
      g.set(FABRIC, wool[i], O).blob(...p, .058, .055, .058, 16, .02)
      g.set(FABRIC, wool[i].map(v => v * .7), O)
      for (let k = 0; k < 4; k++) {
        const a = r.r(0, 3)
        const b = r.r(-.6, .6)
        g.tube(Array.from({ length: 13 }, (_, j) => {
          const t = j * TAU / 12
          const u = [Math.cos(t), Math.sin(t) * Math.cos(b), Math.sin(t) * Math.sin(b)]
          return [p[0] + (u[0] * Math.cos(a) - u[2] * Math.sin(a)) * .0585, p[1] + u[1] * .0555,
            p[2] + (u[0] * Math.sin(a) + u[2] * Math.cos(a)) * .0585]
        }), .0018, 4)
      }
    })
    g.set(CERAMIC, [.85, .8, .68], C2)
    for (const s of [-1, 1]) {
      g.cyl([s * .03, .1, 0], [s * .12, .33, -.05], .0028, .0028, 6).blob(s * .12, .335, -.05, .007, .007, .007, 8, 0)
    }
    {
      const n = g.n
      g.set(FABRIC, wool[0], O).sheet(8, 16, (u, v) => {
        const t = v * 1.5
        return [.06 + t * .12 + .01 * Math.sin(v * 9),
          t < .55 ? .15 + .05 * Math.sin(t / .55 * Math.PI) : Math.max(.006, .15 - (t - .55) * .34),
          .06 - u * .13 + .006 * Math.sin(v * 14)]
      })
      g.weave(n, .8, 1.6)
    }
    g.pop()
    g.hit(1.62, .1, .42, .32, .2, .32)
    c.use('look', [1.62, .25, .42], { what: 'knitting', label: 'Knitting' })
  }, c)
}
