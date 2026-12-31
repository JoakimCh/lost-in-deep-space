// The control desk: two cheeks cut in one piece, room for the knees between two cupboards, a padded edge, and the
// screens set into a face that leans back under a hood.
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, PAPER, RUBBER, LAMP } = M
const SAY = ['TRIM', 'PUMP', 'VENT', 'LOCK', 'FEED', 'AUX', 'BUS', 'HEAT', 'FLOW', 'MAIN', 'RELAY', 'BILGE', 'LAMPS',
  'AIR']
const DARK = [.45, .45, .45]

// [height, depth] of the cheeks, from the deck up and over
const EDGE = [[0, .5], [.6, .55], [.69, .715], [.765, .715], [.955, .39], [1.72, .325], [1.79, .45], [1.95, .435], [
  1.985,
  .4
], [1.985, .02]]

export function desk(c, { screen, lights, keys, gaugeFlat, dangling }) {
  const { g, r } = c
  const W = 2.9
  const h = W / 2
  const e = .035
  const o = diceFor('desk', c.seed, ...g.spot())
  const P = { rust: .4, grow: .16, ex: 4 }
  const S = { rust: .5, grow: .1 }
  const t = c.tint2.map(v => v * .8 + .06)
  const pale = o.pick([[.6, .58, .5], [.5, .53, .5], [.44, .47, .5]])
  g.own(o)
  const over = (pts, x0, x1) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, p] = pts[i - 1]
      const [b, q] = pts[i]
      g.quad([x0, a, p], [x1, a, p], [x1, b, q], [x0, b, q], null)
    }
  }
  g.set(CERAMIC, t, P)
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -h : h - e
    const x1 = x0 + e
    over(EDGE, x0, x1)
    for (let i = 1; i < EDGE.length - 1; i++) {
      const [a, p] = EDGE[i - 1]
      const [b, q] = EDGE[i]
      g.quad([x1, a, p], [x1, a, .02], [x1, b, .02], [x1, b, q], [1, 0, 0])
      g.quad([x0, a, .02], [x0, a, p], [x0, b, q], [x0, b, .02], [-1, 0, 0])
    }
  }
  const a = -h + e
  const b = h - e
  g.set(CERAMIC, pale, P)
  over([[.9, .4], [.93, .372], [1.72, .31]], a, b)
  g.set(CERAMIC, t, P)
  over([[1.72, .31], [1.78, .436], [1.94, .425], [1.975, .39], [1.975, .02]], a, b)
  // under the desk: a cupboard at each end, a kick plate and a rail for the feet
  g.set(CERAMIC, t.map(v => v * .55), P)
  over([[0, .14], [.8, .14]], a, b)
  g.quad([a, .71, .14], [b, .71, .14], [b, .695, .69], [a, .695, .69], [0, -1, 0])
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? a : b - .46
    const x1 = x0 + .46
    const x = x0 + .23
    g.set(CERAMIC, t, P).slab(x0, .08, .14, x1, .7, .5, .006)
    g.set(CERAMIC, [.12, .12, .12], P).slab(x0, 0, .14, x1, .08, .45, .004)
    g.set(CERAMIC, t.map(v => v * .92), P).slab(x0 + .02, .1, .5, x1 - .02, .675, .514, .005)
    g.set(CERAMIC, [.05, .05, .05], P)
    for (let i = 0; i < 6; i++) {
      g.slab(x - .13, .16 + i * .034, .513, x + .13, .174 + i * .034, .5155, .001)
    }
    g.set(STEEL, [.9, .9, .88], S).cyl([x - s * .15, .56, .512], [x - s * .15, .56, .53], .017, .015, 12).slab(
      x - s * .15 - .004,
      .535,
      .529,
      x - s * .15 + .004,
      .585,
      .537,
      .002
    )
  }
  g.set(STEEL, [.8, .8, .8], S).tube([[a + .45, .15, .4], [b - .45, .15, .4]], .017, 8)
  for (const x of [-.45, .45]) g.tube([[x, 0, .3], [x, .13, .36], [x, .15, .4]], .011, 6)
  // the sloping top, with its plates let into it
  g.push().move(0, .74, .62).rotX(.38)
  g.set(CERAMIC, pale, P).slab(a, 0, -.6, b, .05, .07, .006)
  g.set(RUBBER, [.35, .33, .3], { rust: 0, grow: .08 }).tube([[a, .03, .085], [b, .03, .085]], .031, 10)
  for (let i = 0; i < 7; i++) {
    const x = -h + .25 + i * .4
    const k = r.i(0, 4)
    g.set(CERAMIC, [.13, .135, .14], P).slab(x - .185, .05, -.36, x + .185, .054, .025, .001)
    g.set(CERAMIC, [.3, .31, .31], P).slab(x - .178, .05, -.353, x + .178, .058, .018, .002)
    g.set(STEEL, [1, 1, .95], S)
    for (const u of [-.163, .163]) {
      for (const v of [-.338, .003]) g.cyl([x + u, .058, v], [x + u, .0605, v], .007, .006, 7)
    }
    if (k < 2) {
      for (let j = 0; j < 12; j++) {
        const bx = x - .12 + (j % 4) * .08
        const bz = -.25 + (j / 4 | 0) * .1
        const on = r.chance(.25)
        const col = on
          ? r.pick([[1, .5, .1], [.3, 1, .3], [1, .15, .1]])
          : r.pick([[.5, .5, .45], [.45, .12, .1], [.6, .5, .2]])
        g.set(CERAMIC, [.06, .06, .06], { rust: 0, grow: .05, ex: 4 }).box(bx, .06, bz, .062, .01, .062, .002)
        g.set(on ? LAMP : CERAMIC, col, { rust: 0, grow: .08, ex: on ? r.pick([1, r.i(2, 250)]) : 0 }).box(bx, .07, bz,
          .05, .024, .05, .008)
      }
    } else if (k === 2) {
      gaugeFlat(c, x - .085, .058, -.22)
      gaugeFlat(c, x + .085, .058, -.22)
      for (const u of [-.085, .085]) {
        const q = o.r(0, 6)
        g.set(CERAMIC, [.05, .05, .05], { rust: 0, grow: .05, ex: 4 }).cyl([x + u, .058, -.075], [x + u, .085, -.075],
          .03, .025, 16)
        g.set(CERAMIC, [.8, .78, .7], { rust: 0, ex: 4 }).slab(x + u + Math.cos(q) * .015 - .003, .085,
          -.075 + Math.sin(q) * .015 - .003, x + u + Math.cos(q) * .015 + .003, .087, -.075 + Math.sin(q) * .015 + .003,
          .001)
      }
    } // sliders in their slots
    else if (k === 3) {
      for (let j = 0; j < 4; j++) {
        const X = x - .12 + j * .08
        const v = -.15 + r.r(-.07, .07)
        g.set(CERAMIC, [.03, .03, .03], { rust: 0, grow: .05, ex: 4 }).slab(X - .006, .058, -.26, X + .006, .0595, -.04,
          .001)
        g.set(STEEL, DARK, S).cyl([X, .055, v], [X, .085, v], .005, .005, 6)
        g.set(CERAMIC, j === 3 ? [.5, .08, .05] : [.55, .53, .47], { rust: 0, grow: .06, ex: 4 }).slab(X - .021, .08,
          v - .014, X + .021, .1, v + .014, .006)
      }
    } else {
      keys(c, x, .055, -.14, .31, .27, 5)
    }
  }
  g.pop()
  // the screens, set into the face
  // what each plate is for
  g.push().move(0, 1.32, .345).rotX(-.079)
  for (let i = 0; i < 4; i++) {
    const x = -h + .42 + i * .69
    g.set(CERAMIC, [.1, .1, .1], P).slab(x - .315, -.29, -.03, x + .315, .285, .004, .003)
    screen(c, x, .005, .012, .5, .4, r.chance(.4), 0)
    text(g, String(i + 1), x - .28, .325, .004, .04, [.05, .055, .06])
  }
  for (let i = 0; i < 7; i++) {
    text(g, o.pick(SAY) + ' ' + o.i(1, 9), -h + .25 + i * .4, -.343, .004, .03, [.05, .055, .06], { width: .3 })
  }
  g.pop()
  g.push().move(0, 1.86, .432).rotX(-.07)
  lights(c, -1.3, -.03, .001, 26, 2, .104, .05)
  g.pop()
  // somebody's note
  if (o.chance(.55)) {
    const x = o.r(-1.2, 1.1)
    g.push().move(x, 1.7, .33).rotX(-.079).rotZ(o.r(-.12, .12))
    g.set(PAPER, [1, .9, .5], { rust: 0, grow: .1, ex: o.i(0, 7) % 2 }).quad([-.045, -.05, .001], [.045, -.05, .012], [
      .045,
      .05,
      .001
    ], [-.045, .05, .001], null)
    g.pop()
  }
  dangling(c, [o.pick([-.7, .7]), .69, .3], .5, 3)
  g.back()
  g.hit(0, .45, .36, W, .9, .72)
  g.hit(0, 1.45, .22, W, 1.1, .44)
}
