// Lockers: thin steel doors with louvres and a number, and behind them what somebody hung up at the end of a watch.
import { M, BLANK, curve } from './geo.js'
import { PROPS } from './props.js'
import { bones } from './lair.js'
import { alone } from './modern.js'
import { garment, shoe } from './home.js'
import { boot } from './left.js'
import { spin } from './shared.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, PAPER, FABRIC } = M
const { sin, cos, min, max, PI, round } = Math
const L4 = { rust: .34, grow: .13, ex: 4 }
const K = { rust: 0, grow: .04, ex: 2 }
const S = { rust: .4, grow: .04 }
const CHROME = [1.35, 1.35, 1.32]
const CLOTH = [[.62, .36, .24], [.36, .48, .56], [.6, .52, .3], [.3, .36, .32], [.7, .66, .56], [.42, .2, .18]]

Object.assign(PROPS, alone({
  lockers(c) { // six in a row
    const { g, r } = c
    const t = c.tint2.map(v => v * .8)
    const in1 = t.map(v => v * .42)
    const N0 = r.i(1, 90)
    const X = -1.35
    const W = .45
    let rat = 0
    g.solid = false
    // a sloping top, so nobody leaves things there
    g.set(CERAMIC, [.06, .06, .06], K).slab(X + .02, 0, .06, -X - .02, .08, .47, 0)
    g.set(CERAMIC, t, L4).slab(X, .07, .04, -X, .085, .5, .002).slab(X, .085, .03, -X, 2, .044, 0)
    {
      const z = [.03, .505]
      const y = [2.16, 2.0]
      g.quad([X, y[1], z[1]], [-X, y[1], z[1]], [-X, y[0], z[0]], [X, y[0], z[0]], null)
      g.both(s => {
        const A = [s * -X, y[1], z[1]]
        const B = [s * -X, y[0], z[0]]
        const C = [s * -X, y[1], z[0]]
        g.quad(...(s > 0 ? [A, C, B, B] : [C, A, B, B]), [s, 0, 0])
      })
    }
    g.slab(X, 1.985, .04, -X, 2, .5, 0)
    g.times(7, i => g.slab(X + i * W - (i ? .008 : 0), .085, .04, X + i * W + (i < 6 ? .008 : 0), 1.985, .5, .002))
    g.times(6, i => {
      const x = X + i * W + .02
      const w = .41
      const open = r.chance(.3)
      const a = r.r(.5, 2)
      const take = r.chance(.6)
      const q = diceFor('locker', c.seed, ...g.spot([x, 0, 0]))
      const jam = !open && q.chance(.12)
      const was = g.rng
      const picture = q.f()
      const P = q.i(8, 15)
      g.rng = q
      const id = c.part([x, .085, .5], 'door', () => {
        g.push().move(x, .09, .5)
        if (open) g.rotY(-a)
        const H = 1.89
        // one sheet, its edges folded back
        g.set(CERAMIC, t, L4).slab(0, 0, .004, w, H, .012, .002)
        for (const [a0, b0, a1, b1] of [[0, 0, w, .012], [0, H - .012, w, H], [0, 0, .012, H], [w - .012, 0, w, H]]) {
          g.slab(a0, b0, -.014, a1, b1, .005, 0)
        }
        // pressed louvres
        for (const y0 of [.16, 1.5]) {
          g.times(5, k => {
            const y = y0 + k * .042
            g.set(CERAMIC, [.02, .02, .02], K).quad([.1, y, .0125], [.31, y, .0125], [.31, y + .014, .0125], [.1,
              y + .014, .0125], [0, 0, 1])
            g.set(CERAMIC, t, L4).quad([.095, y + .004, .024], [.315, y + .004, .024], [.31, y + .026, .012], [.1,
              y + .026, .012], null).quad([.1, y + .02, .0122], [.31, y + .02, .0122], [.315, y + .004, .0238], [.095,
                y + .004, .0238], null)
          })
        }
        g.set(STEEL, CHROME, S).slab(.335, .92, .012, .385, 1.06, .016, .002).slab(.35, .945, .016, .37, 1.0, .036,
          .004)
        for (const y of [.2, .95, 1.7]) {
          g.cyl([.002, y - .03, .012], [.002, y + .03, .012], .006, .006, 7)
        }
        g.at(.2, 1.78, .0125, () => {
          g.set(CERAMIC, [.85, .83, .74], K).slab(-.036, -.022, 0, .036, .022, .002, 0)
          text(g, String(N0 + i), 0, 0, .0026, .03, [.85, .83, .74], { ink: 1, pad: 0, grow: .05 })
        })
        if (jam) {
          g.set(STEEL, [.75, .55, .38], { rust: 1 }).slab(.342, 1.045, .02, .378, 1.08, .036, .004).tube(
            curve([[.349, 1.078, .028], [.349, 1.11, .028], [.371, 1.11, .028], [.371, 1.078, .028]], 8),
            .0035,
            5
          )
        }
        if (picture < .45) {
          g.set(PAPER, [1, .92, .78], { rust: 0, grow: .03, ex: P })
          g.at(w / 2, 1.27, .0035, PI, () => g.rotZ((picture - .22) * .3).slab(-.085, -.12, 0, .085, .12, .0008, 0))
        } else if (picture < .7) {
          g.set(PAPER, [1, .95, .8], { rust: 0, grow: .03, ex: BLANK }).slab(.1, 1.2, .0025, .24, 1.38, .0036, 0)
          g.set(CERAMIC, [.1, .1, .16], K)
          g.times(7, k => g.slab(.115, 1.355 - k * .021, .002, .15 + ((k * 37) % 8) * .01, 1.358 - k * .021, .0025, 0))
        }
        g.pop()
      }, { to: open ? a : -1.75, open, jam, at: [x + .22, 1.05, .52], name: 'locker' })
      // inside: a shelf, a rail, and whatever was there when the door was last shut
      g.set(CERAMIC, in1, L4).slab(x - .01, 1.63, .05, x + w, 1.638, .47, 0)
      g.set(STEEL, CHROME, S).cyl([x - .01, 1.585, .28], [x + w, 1.585, .28], .006, .006, 6)
      const n = q.weighted({ 0: 2, 1: 4, 2: 3 })
      const sw = q.r(0, .1)
      g.times(n, k =>
        g.at(x + .13 + sw + k * .11, 1.585, .28, () => {
          g.basis([.95, 0, 0], [0, .92, 0], [0, 0, .74])
          garment(g, q, 0, 0, 0, q.pick(CLOTH).map(v => v * q.r(.9, 1.15)), q.r(.72, .95))
        }))
      // a kit bag, laced up
      const f = q.f()
      const y = .087
      if (f < .42) {
        const s = q.pick(CLOTH)
        g.both(e => shoe(g, x + .2 + e * .065, y, .3 + q.r(-.02, .02), s, q.r(-.12, .12)))
      } else if (f < .62) { g.at(0, y, 0, () => g.both(e => boot(g, x + .2 + e * .075, .25, .34, [.5, .52, .3], .95))) }
      else if (f < .78) {
        g.at(x + .2, y, .27, () => {
          g.set(FABRIC, q.pick(CLOTH), K)
          g.sheet(26, 12, (u, v) => {
            const A = u * 6.2832
            const k = sin(min(1, v * 1.12) * PI * .5 + .02) * (1 - max(0, v - .62) * 2.3)
            return [sin(A) * .15 * (.75 + k * .25 - v * .55 * v), v * .36 + .008 * sin(A * 7) * v,
              cos(A) * .13 * (.75 + k * .25 - v * .55 * v)]
          })
          g.tube(curve([[-.05, .33, .02], [-.09, .24, .12], [.03, .1, .15], [.06, .02, .13]], 10), .006, 5)
        })
      }
      // a cap
      const h = q.f()
      if (h < .3) {
        g.at(x + .2, 1.638, .27, () => {
          g.set(FABRIC, q.pick(CLOTH), K)
          spin(g, 22, [[.098, 0], [.1, .05]])
          spin(g, 22, [[.1, .05], [.06, .085]])
          spin(g, 22, [[.06, .085], [.001, .09]])
          g.sheet(14, 3, (u, v) => {
            const A = (u - .5) * 2.1
            const R = .096 + v * .055
            return [sin(A) * R, .008 - v * .014 * cos(A), cos(A) * R]
          }).sheet(14, 3, (u, v) => {
            const A = (.5 - u) * 2.1
            const R = .096 + v * .055
            return [sin(A) * R, .006 - v * .014 * cos(A), cos(A) * R]
          })
        })
      } else if (h < .62) {
        g.times(3, k => {
          const R = q.r(.026, .042)
          const H = q.r(.08, .2)
          g.at(x + .08 + k * .12, 1.638, .3 + q.r(-.06, .06), () => {
            g.set(CERAMIC, q.pick([[.7, .2, .14], [.25, .4, .45], [.82, .76, .6], [.3, .34, .22]]), K)
            spin(g, 16, [[R, 0], [R, H]])
            g.set(CERAMIC, [.12, .12, .12], K)
            spin(g, 14, [[R, H], [R * .8, H + .012]])
            spin(g, 14, [[R * .8, H + .012], [.001, H + .012]])
          })
        })
      } else if (h > .93 && !rat) {
        rat = 1
        bones(g.push().move(x + .2, 1.64, .28), q, false)
        g.pop()
      }
      g.rng = was
      if (open) { if (take) c.surf([x + .2, .12, .3]) }
      else {
        c.stash([x + .2, .32, .3], id, jam)
      }
    })
    g.solid = true
    g.hit(0, 1, .25, 2.7, 2, .5)
  }
}))
