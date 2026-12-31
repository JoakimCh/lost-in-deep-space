// The guard's side of the brig: the board of keys, the book everybody was written into, and the shelf with what they
// had in their pockets.
import { M, BLANK, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { text } from './signs.js'
import { folded } from './bedding.js'
import { shoe } from './home.js'
import { body } from './shops.js'

const { STEEL, CERAMIC, TIMBER, PAPER, FABRIC } = M
const C = { rust: .28, grow: .1, ex: 4 }
const K = { rust: 0, grow: .03, ex: 2 }
const N = { rust: .3, grow: .03 }
const NO = { rust: 0, grow: .04 }
const SHEET = { rust: 0, grow: .03, ex: BLANK }
const TAU = Math.PI * 2
const CHROME = [1.45, 1.45, 1.42]
const BRASS = [1.4, 1.05, .5]

function key(g, r, x, y, z) { // on a ring with a brass disc: hangs from (x, y)
  g.push().move(x, y, z).rotZ(r.r(-.09, .09))
  g.set(STEEL, CHROME, N).tube(
    Array.from({ length: 11 }, (_, i) => [Math.sin(i * TAU / 10) * .014, -.012 + Math.cos(i * TAU / 10) * .014, 0]),
    .0014,
    4
  )
  g.push().move(.003, -.026, .002).rotZ(r.r(-.12, .16))
  g.tube(Array.from({ length: 9 }, (_, i) => [Math.sin(i * TAU / 8) * .011, -.01 + Math.cos(i * TAU / 8) * .011, 0]),
    .0025, 5).cyl([0, -.02, 0], [0, -.074, 0], .0032, .0032, 7).slab(.001, -.073, -.0016, .016, -.066, .0016, 0).slab(
      .001,
      -.062,
      -.0016,
      .012,
      -.055,
      .0016,
      0
    )
  g.pop()
  g.push().move(-.005, -.026, .006).rotZ(r.r(-.3, 0))
  g.set(STEEL, BRASS, N).cyl([0, -.016, 0], [0, -.016, .0018], .016, .016, 14)
  g.pop()
  g.pop()
}

Object.assign(PROPS, alone({
  warden(c) {
    const { g, r } = c
    const t = r.pick([[.42, .47, .42], [.5, .48, .4], [.38, .43, .48]])
    const w = [.95, .72, .5]
    const T = { rust: 0, grow: .06 }
    g.solid = false
    { // the board: a shallow steel box, its door standing open
      const X = -.62
      const W = .36
      const Y0 = 1.28
      const Y1 = 1.98
      g.set(CERAMIC, t.map(v => v * .7), C).slab(X - W, Y0, .012, X + W, Y1, .026, 0)
      g.set(CERAMIC, t, C).slab(X - W, Y0, .012, X + W, Y0 + .012, .1, .003).slab(X - W, Y1 - .012, .012, X + W, Y1, .1,
        .003).slab(X - W, Y0, .012, X - W + .012, Y1, .1, .003).slab(X + W - .012, Y0, .012, X + W, Y1, .1, .003)
      for (let i = 0; i < 24; i++) {
        const x = X - .275 + (i % 6) * .11
        const y = Y1 - .075 - Math.floor(i / 6) * .158
        text(g, String(i + 1), x, y + .034, .0268, .024, [.8, .77, .66], { ink: 1, pad: .25 })
        g.set(STEEL, CHROME, N).tube([[x, y, .026], [x, y - .003, .046], [x, y + .008, .05]], .0022, 5)
        if (r.chance(.62)) key(g, r, x, y - .002, .044)
      }
      g.push().move(X - W, 0, .1).rotY(-r.r(1.75, 2.3))
      g.set(CERAMIC, t, C).slab(0, Y0, 0, W * 2, Y1, .014, .004)
      g.set(CERAMIC, t.map(v => v * .8), C).slab(.05, Y0 + .05, -.002, W * 2 - .05, Y1 - .05, 0, 0)
      g.set(STEEL, BRASS, N).cyl([W * 2 - .05, 1.63, .014], [W * 2 - .05, 1.63, .02], .014, .013, 12)
      g.pop()
    }
    { // a desk to stand at, with a sloping lid and the book
      const X = -.62
      const W = .4
      g.set(TIMBER, w, T)
      for (const s of [-1, 1]) {
        for (const z of [.06, .44]) {
          g.slab(X + s * (W - .03) - .025, 0, z - .025, X + s * (W - .03) + .025, .95, z + .025, .004)
        }
      }
      g.slab(X - W + .03, .22, .05, X + W - .03, .245, .45, .003).slab(X - W, .92, .02, X + W, 1.0, .05, .004)
      g.quad([X - W, .93, .5], [X + W, .93, .5], [X + W, 1.06, .02], [X - W, 1.06, .02], null, [0, 0, 0, .8, .5, .8, .5,
        0])
      g.quad([X - W, .8, .5], [X + W, .8, .5], [X + W, .93, .5], [X - W, .93, .5], [0, 0, 1], [0, 0, 0, .8, .13, .8,
        .13, 0])
      for (const s of [-1, 1]) {
        const x = X + s * W
        const a = [x, .8, .5]
        const b = [x, .8, .02]
        const q = [x, 1.06, .02]
        const d = [x, .93, .5]
        g.quad(...(s > 0 ? [a, b, q, d] : [b, a, d, q]), [s, 0, 0])
      }
      g.slab(X - W, .925, .495, X + W, .955, .515, .003)
      const slope = Math.atan2(.13, .48)
      g.push().move(X, .997, .262).rotX(slope)
      g.set(CERAMIC, [.16, .08, .06], C).slab(-.24, 0, -.17, .24, .006, .17, .002)
      const m = g.n
      g.set(PAPER, [1, .95, .82], SHEET).sheet(18, 2, (u, v) => {
        const x = (u - .5) * .46
        const a = Math.abs(x) / .23
        return [x, .008 + .024 * Math.sqrt(Math.max(0, Math.min(1, a * 5))) * (1 - a * .45), .16 - v * .32]
      })
      // number, name, how long
      g.set(CERAMIC, [.1, .11, .2], K)
      for (const s of [-1, 1]) {
        for (let i = 0; i < (s < 0 ? 15 : 9); i++) {
          for (const [a, l] of [[.035, r.r(.03, .05)], [.095, r.r(.05, .085)], [.19, .02]]) {
            const x0 = s < 0 ? -.225 + a : a - .005
            const z = -.13 + i * .0185
            const Y = x => {
              const q = Math.abs(x) / .23
              return .0095 + .024 * Math.sqrt(Math.min(1, q * 5)) * (1 - q * .45)
            }
            g.quad([x0, Y(x0), z + .0012], [x0 + l, Y(x0 + l), z + .0012], [x0 + l, Y(x0 + l), z - .0012], [x0, Y(x0),
              z - .0012], [0, 1, 0])
          }
        }
      }
      g.set(CERAMIC, [.08, .08, .1], K).cyl([.07, .034, .02], [.17, .032, -.07], .0045, .004, 8)
      g.set(FABRIC, [.7, .66, .55], NO).tube(
        curve([[.17, .032, -.07], [.27, .012, -.05], [.33, .006, -.14], [.36, .006, -.22]], 10),
        .0016,
        4
      )
      g.pop()
    }
    { // pigeonholes: one to a cell
      const X = .55
      const W = .6
      const Y0 = .12
      const Y1 = 1.92
      const D = .36
      const cols = 3
      const rows = 5
      const cw = W * 2 / cols
      const rh = (Y1 - Y0) / rows
      g.set(CERAMIC, t.map(v => v * .6), C).slab(X - W, Y0, .012, X + W, Y1, .024, 0)
      g.set(CERAMIC, t, C)
      for (let i = 0; i <= cols; i++) {
        g.slab(X - W + i * cw - .009, 0, .012, X - W + i * cw + .009, Y1 + .009, D, .003)
      }
      for (let j = 0; j <= rows; j++) {
        g.slab(X - W, Y0 + j * rh - .009, .012, X + W, Y0 + j * rh + .009, D - .002, .003)
      }
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = X - W + (i + .5) * cw
          const y = Y0 + j * rh + .009
          const k = r.f()
          text(g, String((rows - 1 - j) * cols + i + 1), x - cw / 2 + .055, Y0 + (j + 1) * rh, D - .0012, .016, [.8,
            .77, .66], { ink: 1, pad: .3 })
          if (k < .3) continue
          const cl = r.pick([[.35, .3, .26], [.3, .36, .4], [.46, .4, .3], [.5, .25, .18]])
          const cloth = k > .8 || k < .55 && r.chance(.7)
          if (cloth) folded(g, r, x - .03, y, .17, .27, .24, cl)
          if (k > .55) {
            const s = r.pick([[.2, .15, .1], [.12, .12, .13], [.34, .22, .13]])
            for (const q of [-.05, .05]) {
              shoe(g, x + (k > .8 ? -.03 : .08) + q, y + (k > .8 ? .105 : 0), .18, s, r.r(-.08, .08))
            }
          }
          // a paper bag with a label
          if (k > .4 && k < .55) {
            g.push().move(x + .1, y, .28).rotY(r.r(-.3, .3))
            g.set(PAPER, [.86, .7, .48], SHEET)
            body(g, 0, 0, 0, [[0, .05, .03, 0], [.05, .055, .034, 0], [.11, .05, .018, 0], [.13, .052, .003, 0], [.131,
              0, 0, 0]], 14)
            g.set(PAPER, [1, .96, .86], SHEET).slab(-.02, .035, .034, .02, .06, .0365, 0)
            g.pop()
          }
        }
      }
    }
    c.front?.(.1, .56, 2, .75)
    g.solid = true
    g.hit(-.62, .5, .26, .8, 1.02, .5)
    g.hit(-.62, 1.63, .06, .74, .72, .11)
    g.hit(.55, .96, .18, 1.22, 1.93, .36)
    c.surf([.55, .14, .24])
    c.surf([-.62, .26, .25])
    c.use('look', [-.62, 1.1, .4], { what: 'warden', label: 'The book' })
    c.use('look', [.55, 1.2, .36], { what: 'pockets', label: 'Pigeonholes' })
  }
}))
