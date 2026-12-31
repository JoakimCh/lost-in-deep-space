// The lookouts, at the hull, looking out into space: coin viewers, benches bent to a back, planters behind them, and
// the enamel board that says what there is to see.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, RUBBER, DIRT } = M
const IRON = [.28, .29, .3]
const BRASS = [1.6, 1.2, .7]
const S = { rust: .45, grow: .1 }
const L4 = { rust: .25, grow: .12, ex: 4 }
const NO = { rust: 0, grow: .05 }
const TAU = Math.PI * 2

export function viewer(c, nod) { // stands at the origin and looks along +z; the eye is at 1.24
  c.g.loose(diceFor('telescope', c.seed, ...c.g.spot()), (g, r) => {
    const col = [[.3, .42, .4], [.5, .12, .08], [.2, .28, .42]][c.seed % 3]
    g.set(STEEL, IRON, S).lathe(0, 0, 0, [[.21, 0], [.21, .022], [.17, .035], [.1, .06], [.065, .12], [.052, .2], [.047,
      .9], [.06, .93], [.06, .96], [.045, .98], [.045, 1.03], [0, 1.03]], 18)
    g.set(STEEL, BRASS, S)
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + .785
      g.cyl([Math.cos(a) * .17, .03, Math.sin(a) * .17], [Math.cos(a) * .17, .044, Math.sin(a) * .17], .014, .013, 6)
    }
    g.set(STEEL, IRON, S).tube([[-.175, 1.24, 0], [-.175, 1.12, 0], [-.12, 1.045, 0], [.12, 1.045, 0], [.175, 1.12, 0],
      [.175, 1.24, 0]], .016, 8)
    g.push().move(0, 1.24, 0).rotX(nod)
    for (const s of [-1, 1]) {
      g.set(STEEL, BRASS, S).cyl([s * .15, 0, 0], [s * .2, 0, 0], .03, .026, 14)
    }
    const Z = [-.17, -.165, -.12, -.02, .1, .2, .235, .235]
    const X = [.1, .122, .142, .152, .15, .138, .13, .118]
    const Y = [.055, .075, .098, .112, .1, .078, .07, .058]
    const se = v => Math.sign(v) * Math.abs(v) ** .62
    g.set(CERAMIC, col, L4).sheet(28, g.low ? 12 : 7, (u, v) => {
      const k = Math.min(6.999, v * 7)
      const i = k | 0
      const f = k - i
      const m = A => A[i] + (A[i + 1] - A[i]) * f
      const a = u * TAU
      return [se(Math.cos(a)) * m(X), se(Math.sin(a)) * m(Y), m(Z)]
    }, 1)
    g.set(CERAMIC, [.03, .03, .035], NO).slab(-.112, -.05, .222, .112, .05, .226, 0).slab(-.098, -.052, -.168, .098,
      .052, -.164, 0)
    for (const q of [-.056, .056]) {
      g.set(STEEL, BRASS, S).cyl([q, .005, .15], [q, .005, .236], .045, .047, 18)
      g.set(CERAMIC, [.02, .035, .06], { rust: 0, grow: 0, ex: 2 }).cyl([q, .005, .232], [q, .005, .2375], .039, .036,
        18)
      g.set(STEEL, BRASS, S).cyl([q * .62, .012, -.16], [q * .62, .012, -.205], .024, .023, 14)
      g.set(RUBBER, [.25, .25, .25], NO).cyl([q * .62, .012, -.2], [q * .62, .012, -.232], .024, .031, 14)
      g.set(CERAMIC, [.01, .015, .02], { rust: 0, grow: 0, ex: 2 }).cyl([q * .62, .012, -.23], [q * .62, .012, -.2325],
        .022, .022, 12)
    }
    g.set(STEEL, BRASS, S).slab(.045, -.085, -.176, .1, -.03, -.166, .002)
    g.set(CERAMIC, [.02, .02, .02], NO).slab(.07, -.077, -.178, .075, -.045, -.1755, 0)
    for (const s of [-1, 1]) {
      g.set(STEEL, IRON, S).tube(curve([[s * .13, -.03, -.12], [s * .19, -.05, -.17], [s * .2, -.05, -.26]], 7), .009,
        7).set(RUBBER, [.25, .25, .25], NO).cyl([s * .199, -.05, -.21], [s * .2, -.05, -.29], .015, .015, 10)
    }
    g.pop()
  })
  c.g.hit(0, .7, 0, .3, 1.4, .4)
}

// the line he sits on, from the front edge up to the shoulders: z, y
const BACK = [[.27, .4], [.285, .43], [.22, .452], [.1, .445], [-.04, .43], [-.16, .427], [-.24, .455], [-.29, .54], [
  -.33,
  .66
], [-.37, .79], [-.4, .9]]

export function bench(c, L, what = 'view') { // looks along +z
  c.g.loose(diceFor('telescope bench', c.seed, ...c.g.spot([0, .4, 0])), (g, r) => {
    const wood = [1.35, 1.02, .7]
    for (let i = 1; i < BACK.length - 1; i++) {
      if (i > 7 && r.chance(.06)) continue
      const [z0, y0] = BACK[i]
      const [z1, y1] = BACK[i + 1]
      const l = Math.hypot(z1 - z0, y1 - y0)
      g.push().move(0, (y0 + y1) / 2, (z0 + z1) / 2).rotX(Math.atan2(-(y1 - y0), z1 - z0))
      const t = r.r(.85, 1.1)
      g.set(TIMBER, wood.map(v => v * t), { rust: .1, grow: .12 }).box(0, 0, 0, L, .024, l - .014, .005)
      g.pop()
    }
    g.set(STEEL, IRON, S)
    const n = Math.max(2, Math.round(L / 1.1))
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + .18 + i * (L - .36) / (n - 1)
      g.tube(BACK.slice(1).map(([z, y]) => [x, y - .03, z - (y > .5 ? .022 : 0)]), .017, 7)
      g.tube(curve([[x, .41, .2], [x, .25, .16], [x, .1, .22], [x, .012, .29]], 9), .018, 7)
      g.tube(curve([[x, .4, -.18], [x, .22, -.16], [x, .1, -.24], [x, .012, -.33]], 9), .018, 7)
      g.tube([[x, .2, .16], [x, .2, -.17]], .011, 6)
      for (const z of [.29, -.33]) g.cyl([x, 0, z], [x, .014, z], .034, .03, 10)
      if (!i || i === n - 1) {
        g.tube(curve([[x, .42, .23], [x, .6, .24], [x, .655, .17], [x, .65, -.05], [x, .66, -.31]], 12), .015, 7)
      }
    }
  })
  const { g } = c
  g.hit(0, .24, 0, L, .47, .58)
  g.hit(0, .7, -.36, L, .45, .1)
  c.use('seat', [0, .6, 0], { what, f: [0, 0, 1] })
}

export function planter(c, L) { // a long trough, still full of something
  const n = Math.round(L / .34)
  c.g.loose(diceFor('telescope cup', c.seed, ...c.g.spot([0, .2, 0])), (g, r) => {
    g.set(CERAMIC, [.62, .6, .54], L4).slab(-L / 2, .05, -.2, L / 2, .5, -.17, .008).slab(-L / 2, .05, .17, L / 2, .5,
      .2, .008).slab(-L / 2, .05, -.17, -L / 2 + .03, .5, .17, .008).slab(L / 2 - .03, .05, -.17, L / 2, .5, .17, .008)
      .slab(-L / 2 - .012, .47, -.212, L / 2 + .012, .5, -.16, .006).slab(-L / 2 - .012, .47, .16, L / 2 + .012, .5,
        .212, .006)
    g.set(STEEL, IRON, S).slab(-L / 2 + .05, 0, -.15, L / 2 - .05, .05, .15, 0)
    g.set(DIRT, [.6, .5, .4], { grow: .5, rust: 0 }).sheet(n * 2, 3,
      (u, v) => [(u - .5) * (L - .06), .455 + .02 * Math.sin(u * 23) * Math.sin(v * 5), .17 - v * .34], 2)
  })
  const { g } = c
  const r = diceFor('telescope turn', c.seed, Math.round(g.pt([0, 0, 0])[0] * 20))
  g.hit(0, .25, 0, L, .5, .4)
  for (let i = 0; i < n; i++) {
    if (r.chance(.72)) {
      c.plant([-L / 2 + .2 + i * (L - .4) / Math.max(1, n - 1), .46, r.r(-.07, .07)], r.r(.28, .62))
    }
  }
}

// breast high, tipped towards whoever reads it. The names have been rubbed away by fingers
export function board(c) {
  c.g.loose(diceFor('telescope rail', c.seed, ...c.g.spot([0, .9, 0])), (g, r) => {
    g.set(STEEL, IRON, S)
    for (const x of [-.55, .55]) {
      g.slab(x - .03, 0, -.04, x + .03, .84, .04, .006).slab(x - .1, 0, -.12, x + .1, .02, .12, .004)
    }
    g.push().move(0, .9, 0).rotY(Math.PI).rotX(-Math.PI / 2 + .55)
    g.set(STEEL, IRON, S).slab(-.79, -.27, -.03, .79, .27, -.008, .006)
    g.set(CERAMIC, [.74, .74, .66], { rust: .1, grow: .1, ex: 4 }).slab(-.76, -.24, -.008, .76, .24, 0, .003)
    g.set(STEEL, BRASS, S)
    for (const x of [-.73, .73]) {
      for (const y of [-.21, .21]) g.cyl([x, y, 0], [x, y, .004], .009, .008, 8)
    }
    text(g, 'THE SKY FROM HERE', -.44, .175, .001, .05, [.1, .2, .24], { pad: .4 })
    const ink = [.1, .16, .18]
    const line = P => {
      for (let i = 0; i < P.length - 1; i++) {
        const [a, b] = P[i]
        const [d, e] = P[i + 1]
        const l = Math.hypot(d - a, e - b) || 1
        const x = -(e - b) / l * .0016
        const y = (d - a) / l * .0016
        g.quad([a - x, b - y, .0012], [d - x, e - y, .0012], [d + x, e + y, .0012], [a + x, b + y, .0012], [0, 0, 1])
      }
    }
    // the stars one could see when it was drawn, some of them joined by lines, four of them numbered
    g.set(CERAMIC, ink, NO)
    line(Array.from({ length: 33 }, (_, n) => [-.7 + n / 32 * 1.4, .11 - .05 * (n / 16 - 1) ** 2]))
    line([[-.72, -.12], [.72, -.12]])
    const at = []
    const dot = (x, y, s) =>
      g.quad([x - s, y, .0013], [x, y - s, .0013], [x + s, y, .0013], [x, y + s, .0013], [0, 0, 1])
    for (let n = 0; n < 60; n++) {
      const p = [r.r(-.68, .68), r.r(-.1, .055)]
      at.push(p)
      dot(...p, r.r(.0015, .0045))
    }
    for (let n = 0; n < 4; n++) {
      const x = -.54 + n * .36
      const L = at.filter(p => Math.abs(p[0] - x) < .15).sort((p, q) => p[0] - q[0]).slice(0, 5)
      line(L)
      if (L[0]) {
        text(g, String(n + 1), L[0][0], L[0][1] + .022, .0014, .022, [.42, .09, .05], { pad: .5 })
      }
      text(g, String(n + 1), -.68 + n * .36, -.17, .0014, .022, [.42, .09, .05], { pad: .5 })
    }
    g.pop()
  })
  c.g.hit(0, .48, 0, 1.4, .96, .4)
  c.use('look', [0, .95, 0], { what: 'skyboard', label: 'A board about the view' })
}

export function lantern(c, on) { // a street lamp, for a street indoors
  c.g.loose(diceFor('telescope foot', c.seed, ...c.g.spot()), g => {
    g.set(STEEL, [.5, .55, .52], S).lathe(0, 0, 0, [[.2, 0], [.2, .05], [.15, .09], [.13, .3], [.09, .36], [.075, .42],
      [.05, .5], [.04, 1.2], [.052, 1.22], [.052, 1.27], [.036, 1.3], [.03, 2.42], [.055, 2.45], [.055, 2.5], [.09,
      2.56], [.1, 2.6], [0, 2.6]], 18)
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8
      g.cyl([Math.cos(a) * .128, .1, Math.sin(a) * .128], [Math.cos(a) * .108, .3, Math.sin(a) * .108], .012, .01, 5)
    }
    g.tube([[-.24, 2.3, 0], [.24, 2.3, 0]], .011, 6)
    for (const s of [-1, 1]) g.blob(s * .25, 2.3, 0, .02, .02, .02, 8, 0)
    g.set(M.LAMP, on ? [1, .8, .52] : [.16, .155, .14], { ex: on }).blob(0, 2.78, 0, .185, .195, .185, 20, 0)
    g.set(STEEL, [.5, .55, .52], S).lathe(0, 2.95, 0, [[.1, 0], [.09, .03], [.03, .06], [.012, .13], [0, .14]], 14)
  })
  c.g.hit(0, 1.2, 0, .32, 2.4, .32)
  if (on) c.lamp([0, 2.72, 0], [2.2, 1.7, 1.05], on, 7)
}
