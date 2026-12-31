// What people left standing along the corridors. The corridors were streets: benches, boots outside the door, a bed on
// wheels nobody fetched.
// Origin at the foot of the wall, z outwards; nothing is deeper than 45 cm, so there is always room to pass. Own random
// stream.
import { M, curve, plank } from './geo.js'
import { post } from './post.js'
import { shoe } from './home.js'
import { boot, bust, chairs, wheelchair } from './left.js'
import { mattress, pillow, blanket } from './bedding.js'
import { chanceOf } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FABRIC, CERAMIC, TIMBER, LEAF, PAPER } = M
const WOOD = [1.4, 1.15, .85]
const DARK = [.6, .6, .62]
const O = { rust: .25, grow: .3 }
const NO = { rust: 0, grow: .2 }
const CLOTH = [[.6, .28, .16], [.32, .4, .36], [.55, .45, .25], [.3, .34, .46], [.5, .22, .3]]
const GAY = [[.85, .2, .12], [1, .72, .15], [.2, .45, .6], [.3, .55, .3]]

const wheel = (g, x, y, z, R, w = .025, n) => {
  g.set(RUBBER, [1.2, 1.2, 1.2], NO).cyl([x, y, z - w], [x, y, z + w], R, R, n || (g.low ? 12 : 18))
  g.set(STEEL, [1.2, 1.2, 1.2], O).cyl([x, y, z - w - .002], [x, y, z + w + .002], R * .6, R * .6, 12)
}

const plant = (g, r, x, y, z, s) => {
  const t = [.42, .72, .28]
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    g.set(LEAF, t.map(v => v * r.r(.75, 1.15)), { rust: 0 }).leaf([x, y, z], [Math.cos(a), r.r(1, 3.2),
      Math.sin(a) + .3], s * r.r(.7, 1.1), s * .3, .9, 4, .5)
  }
}

const box = (g, r, x, y, z, w, h, d) => {
  g.set(TIMBER, plank(r, WOOD, .8, 1.1), O)
  const n = 3
  for (let i = 0; i < n; i++) {
    for (const k of [-1, 1]) {
      g.slab(x - w / 2, y + i * h / n + .004, z + k * d / 2 - .008, x + w / 2, y + (i + 1) * h / n - .012,
        z + k * d / 2 + .008, .003)
    }
  }
  for (const k of [-1, 1]) {
    g.slab(x + k * (w / 2 - .012) - .012, y, z - d / 2, x + k * (w / 2 - .012) + .012, y + h - .008, z + d / 2, .003)
  }
  g.slab(x - w / 2 + .01, y + .01, z - d / 2 + .01, x + w / 2 - .01, y + .03, z + d / 2 - .01, .002)
}

// A coat hanging from its loop: shoulders dropped, folds that deepen towards the hem, sleeves straight down
export function coat(g, t, l, w, ph) {
  const W = v =>
    v < .06
      ? .05 + v / .06 * .05
      : v < .17
      ? .1 + (w - .1) * Math.sin((v - .06) / .11 * 1.57)
      : w * (1 + (v - .17) * .22)
  const F = (u, v0) => {
    const v = 1 - v0
    const a = (u - .5) * 3.5
    const q = W(v)
    const fold = Math.sin(a * 5 + ph + v * 1.3) * .013 * v + Math.sin(a * 9 + ph * 2) * .006 * v
    return [Math.sin(a) * (q + fold), -.015 - v * l,
      Math.max(-.05, Math.cos(a) * (.045 + .028 * Math.min(1, v * 5) + fold) - .01)]
  }
  g.set(FABRIC, t, NO).sheet(22, 12, F, l)
  for (const s of [-1, 1]) {
    g.tube(
      curve([[s * (w - .035), -.115, .004], [s * (w + .012), -.2, .012], [s * (w + .03), -.42, .018], [s * (w + .022),
        -.66, .03]], 9),
      v => .036 + .008 * v,
      9
    )
  }
  g.set(FABRIC, t.map(v => v * .7), NO).tube([[-.05, -.03, -.02], [-.055, -.045, .03], [0, -.075, .052], [.055, -.045,
    .03], [.05, -.03, -.02]], .014, 7)
  g.set(CERAMIC, t.map(v => v * .35 + .04), NO)
  for (let i = 0; i < 4; i++) {
    const v = .24 + i * .15
    const p = F(.53, 1 - v)
    g.blob(p[0], p[1], p[2] + .003, .009, .009, .004, 8, 0)
  }
}

export const LEFT = {
  rods(c, g, r) { // cane rods in a tub, a net, a bucket. People came down here for the quiet
    const n = g.low ? 14 : 20
    g.set(TIMBER, [1.1, .8, .55], O)
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * 6.2832
      g.push().move(-.2 + Math.cos(a) * .165, .23, .22 + Math.sin(a) * .165).rotY(-a)
      g.box(0, 0, 0, .022, .46, .071, .003)
      g.pop()
    }
    g.set(STEEL, [1.5, 1.15, .7], O)
    for (const y of [.09, .36]) {
      g.cyl([-.2, y, .22], [-.2, y + .025, .22], .181, .181, n, false)
    }
    g.set(RUBBER, [.2, .2, .2], NO).cyl([-.2, .05, .22], [-.2, .06, .22], .155, .155, n)
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + .4
      const x = -.2 + Math.cos(a) * .09
      const z = .22 + Math.sin(a) * .08
      const X = -.2 + Math.cos(a) * r.r(.2, .32)
      const Z = .13 + Math.sin(a) * .09
      const h = r.r(1.75, 2.05)
      const at = t => [x + (X - x) * t, .07 + (h - .07) * t, z + (Z - z) * t]
      g.set(TIMBER, [1.7, 1.15, .6], NO).cyl(at(0), at(1), .009, .003, 8)
      g.set(TIMBER, [1.5, 1.15, .8], NO).cyl(at(.02), at(.17), .0145, .0135, 10)
      g.set(STEEL, [2, 1.45, .7], O).cyl(at(.2), at(.2).map((v, q) => v + [.035, 0, .012][q]), .032, .032, 14)
      g.set(FABRIC, [.5, .1, .08], NO)
      for (const t of [.4, .6, .8]) g.cyl(at(t), at(t + .006), .009, .009, 7)
    }
    g.set(TIMBER, WOOD, O).cyl([.12, .02, .2], [.2, 1.15, .07], .013, .012, 8)
    g.set(STEEL, [1.2, 1.2, 1.2], O).tube(
      Array.from({ length: 17 }, (_, i) => [.213 + Math.cos(i * .3927) * .15, 1.31 + Math.sin(i * .3927) * .17, .055]),
      .007,
      6
    )
    g.set(FABRIC, [.6, .62, .5], NO)
    for (let i = -3; i < 4; i++) {
      const q = i * .042
      const h = Math.sqrt(Math.max(0, .0225 - q * q)) * 1.13
      g.tube([[.213 + q, 1.31 + h, .055], [.213 + q * .7, 1.3, .13], [.213 + q, 1.31 - h, .055]], .002, 4).tube([[
        .213 - h * .88,
        1.31 + q * 1.1,
        .055
      ], [.213, 1.3 + q * .8, .13], [.213 + h * .88, 1.31 + q * 1.1, .055]], .002, 4)
    }
    g.set(PANEL, [.35, .5, .55], { rust: .5 }).lathe(.5, 0, .22, [[0, 0], [.1, 0], [.14, .27], [.147, .275], [.133,
      .27], [.095, .015], [0, .015]], n)
    g.set(STEEL, DARK, O).tube(curve([[.36, .26, .22], [.4, .36, .3], [.6, .36, .3], [.64, .26, .22]], 9), .005, 5)
    g.set(PAPER, [1.05, 1, .85], { ...NO, ex: 1 }).push().move(-.2, .24, .405).slab(-.06, -.05, 0, .06, .06, .002, 0)
      .pop()
    g.hit(0, .35, .22, .9, .7, .4)
    c.use('rods', [-.15, .95, .22], { f: [0, 0, -1] })
  },
  post(c, g, r) {
    if (c.posted || c.busy) return LEFT.pigeonholes(c, g, r)
    c.posted = 1
    post(c, g, r)
  },
  bench(c, g, r) {
    const a = r.r(.55, .8)
    g.set(TIMBER, WOOD, O)
    for (let i = 0; i < 3; i++) g.slab(-a, .42, .07 + i * .115, a, .45, .17 + i * .115, .006)
    g.set(STEEL, DARK, O)
    for (const x of [-a + .1, a - .1]) {
      g.slab(x - .02, 0, .08, x + .02, .42, .1, .004).slab(x - .02, 0, .36, x + .02, .42, .38, .004).slab(x - .02, .39,
        .08, x + .02, .42, .38, .004)
    }
    if (r.chance(.6)) {
      g.set(FABRIC, r.pick(CLOTH), NO).push().move(r.r(-.3, .3), .5, .2).rotX(-.25).box(0, 0, 0, .38, .1, .36, .045)
        .pop()
    }
    g.hit(0, .23, .22, a * 2, .46, .38)
    c.use('seat', [0, .58, .24], { what: 'bench', f: [0, 0, 1] })
  },
  shoes(c, g, r) {
    g.set(TIMBER, WOOD, O)
    for (const y of [.13, .36]) {
      for (const z of [.08, .16, .24, .32]) {
        g.slab(-.5, y, z - .02, .5, y + .018, z + .02, .003)
      }
    }
    for (const x of [-.5, .5]) g.slab(x - .014, 0, .05, x + .014, .5, .35, .005)
    for (const y of [.148, .378]) {
      for (let i = 0; i < 4; i++) {
        if (r.chance(.6)) {
          const s = r.chance(.25) ? .62 : 1
          const t = r.pick([[2.2, 1.2, .7], [.9, .85, .8], [3, .7, .5], [.8, 1.3, 2]])
          g.push().move(-.36 + i * .24, y, .17).rotY(r.r(-.1, .1))
          if (s === 1 && i % 3) {
            const q = r.pick([[.035, .03, .028], [.22, .11, .055], [.13, .07, .045], [.3, .29, .27]])
            shoe(g, -.052, 0, .02, q)
            shoe(g, .055, 0, .03, q)
          } else {
            boot(g, -.055 * s, 0, .13 * s, t, s)
            boot(g, .055 * s, .01, .13 * s, t, s)
          }
          g.pop()
        }
      }
    }
    g.hit(0, .28, .2, 1.04, .56, .32)
    if (r.chance(.5)) {
      c.use('look', [0, .45, .3], { what: 'shoes', label: 'Shoes outside a door' })
    }
  },
  boots(c, g, r) {
    for (let i = 0; i < 4; i++) {
      if (r.chance(.8)) {
        g.push().move(-.5 + i * .33, 0, .16).rotY(r.r(-.2, .2))
        if (r.chance(.2)) g.move(0, .05, 0).rotZ(1.45)
        const t = r.pick([[.7, 1.5, .8], [.8, .8, .8], [3, 2.3, .6]])
        boot(g, -.06, 0, .34, t)
        boot(g, .06, .01, .34, t)
        g.pop()
      }
    }
    g.set(TIMBER, WOOD, O)
    for (let i = 0; i < 3; i++) {
      const x = .72 + i * .14
      g.cyl([x, .02, .24], [x + .03, 1.35, .05], .014, .014, 7)
      g.set(STEEL, [.9, .85, .8], { rust: .6 })
      if (i === 0) {
        g.push().move(x - .001, .12, .235).rotX(-.14).slab(-.09, -.12, -.006, .09, .14, .006, .003).pop()
      } else {
        for (let q = 0; q < (i === 1 ? 4 : 9); q++) {
          g.cyl([x - .07 + q * (i === 1 ? .047 : .0175), .02, .25], [x - .07 + q * (i === 1 ? .047 : .0175),
            i === 1 ? .28 : .09, .22], .005, .005, 5)
        }
      }
      g.set(TIMBER, WOOD, O)
    }
  },
  trike(c, g, r) {
    const t = r.pick(GAY)
    g.push().move(r.r(-.3, .3), 0, .26).rotY(r.r(-.25, .25) + (r.chance(.5) ? 3.14 : 0))
    wheel(g, .27, .16, 0, .16, .016)
    for (const z of [-.12, .12]) wheel(g, -.24, .1, z, .1, .014)
    g.set(PANEL, t, { rust: .35, grow: .2 }).tube(curve([[.27, .16, .03], [.24, .36, .012], [.2, .44, 0]], 6), .013, 7)
      .tube(curve([[.23, .38, 0], [.05, .27, 0], [-.24, .12, 0]], 8), .016, 7).tube(
        curve([[.2, .43, 0], [.17, .5, -.06], [.12, .51, -.15]], 6),
        .01,
        6
      ).tube(curve([[.2, .43, 0], [.17, .5, .06], [.12, .51, .15]], 6), .01, 6).cyl([-.24, .1, -.12], [-.24, .1, .12],
        .01, .01, 6)
    g.set(RUBBER, [1, 1, 1], NO).blob(-.08, .32, 0, .1, .03, .075, 10, 0)
    g.set(FABRIC, [1.1, .9, .3], NO)
    for (const z of [-.15, .15]) {
      for (let i = 0; i < 3; i++) {
        g.tube([[.12, .51, z], [.08, .46 - i * .01, z * (1.05 + i * .06)], [.07, .4 - i * .02, z * (1.1 + i * .08)]],
          .0025, 4)
      }
    }
    g.hit(0, .2, 0, .6, .4, .28)
    c.use('look', [0, .45, 0], { what: 'trike', label: 'A tricycle' })
    g.pop()
  },
  umbrellas(c, g, r) {
    g.set(STEEL, [1.5, 1.2, .8], O)
    for (const y of [.02, .3, .56]) {
      g.tube(Array.from({ length: 17 }, (_, i) => [Math.cos(i * .3927) * .13, y, .2 + Math.sin(i * .3927) * .13]), .008,
        6)
    }
    for (let i = 0; i < 6; i++) {
      g.cyl([Math.cos(i * 1.047) * .13, 0, .2 + Math.sin(i * 1.047) * .13], [Math.cos(i * 1.047) * .13, .57,
        .2 + Math.sin(i * 1.047) * .13], .005, .005, 5)
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + .4
      const p = [Math.cos(a) * .05, .03, .2 + Math.sin(a) * .05]
      const q = [Math.cos(a) * .15, .74, .2 + Math.sin(a) * .11]
      g.set(FABRIC, i ? r.pick([[.12, .12, .14], ...CLOTH]) : [.95, .75, .2], NO).cyl(p, q, .012, .036, 9)
      g.set(TIMBER, WOOD, O).tube(
        curve([q, [q[0] * 1.15, .85, q[2]], [q[0] * 1.15 + .05, .88, q[2]], [q[0] * 1.15 + .07, .82, q[2]]], 8),
        .01,
        6
      )
    }
    g.hit(0, .3, .2, .3, .6, .3)
    c.use('look', [0, .75, .2], { what: 'umbrellas', label: 'Umbrellas' })
  },
  pigeonholes(c, g, r) {
    c.hold?.('books', 0, 1.28, .11, 1.24, .66, .22)
    const n = 6
    const m = 4
    const w = .2
    const h = .15
    g.set(TIMBER, WOOD, O).slab(-.62, .95, 0, .62, 1.61, .02, .004)
    for (let i = 0; i <= n; i++) {
      g.slab(-.61 + i * w - .006, .96, .01, -.61 + i * w + .006, 1.6, .22, .003)
    }
    for (let k = 0; k <= m; k++) {
      g.slab(-.62, .95 + k * .16, .01, .62, .962 + k * .16, .225, .003)
    }
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < m; k++) {
        if (r.chance(.4)) {
          const y = .964 + k * .16
          for (let q = r.i(1, 4); q--;) {
            g.set(PAPER, [1, r.r(.88, .97), r.r(.65, .85)], { ...NO, ex: 99 }).push().move(
              -.51 + i * w + r.r(-.02, .02),
              y + .004 + q * .006,
              .13
            ).rotY(r.r(-.12, .12)).box(0, 0, 0, .15, .004, .18, 0).pop()
          }
        }
      }
    }
    g.hit(0, 1.28, .11, 1.24, .66, .22)
    c.use('look', [0, 1.3, .2], { what: 'letters', label: 'Letter rack' })
  },
  planter(c, g, r) {
    const a = r.r(.4, .65)
    g.set(TIMBER, WOOD, O)
    for (let i = 0; i < 3; i++) {
      g.slab(-a, .03 + i * .13, .33, a, .15 + i * .13, .35, .004).slab(-a, .03 + i * .13, .05, a, .15 + i * .13, .07,
        .004)
    }
    for (const x of [-a, a - .02]) g.slab(x, .03, .06, x + .02, .41, .34, .004)
    g.set(M.DIRT, [.7, .6, .5], { grow: .9 }).slab(-a + .02, .05, .07, a - .02, .36, .33, .01)
    for (let x = -a + .14; x < a - .05; x += .22) {
      if (r.chance(.8)) plant(g, r, x, .36, .2, r.r(.25, .55))
    }
    if (chanceOf('street plot', c.seed, Math.round(a * 1e4)) < .6) {
      c.use('plot', [a - .16, .365, .24], { wild: chanceOf('street plant', c.seed) < .5 ? 'radish' : 'strawberry' })
    }
    g.hit(0, .21, .2, a * 2, .42, .31)
  },
  coats(c, g, r) {
    g.set(TIMBER, WOOD, O).slab(-.7, 1.62, 0, .7, 1.72, .022, .006)
    for (let i = 0; i < 6; i++) {
      const x = -.58 + i * .232
      g.set(STEEL, [1.6, 1.2, .7], O).tube(curve([[x, 1.66, .02], [x, 1.65, .07], [x, 1.69, .085]], 5), .006, 5)
      if (r.chance(.4)) {
        const t = r.pick([...CLOTH, [.16, .17, .2]])
        const l = r.r(.6, .95)
        const w = r.r(.13, .17)
        g.push().move(x, 1.66, .075).rotY(r.r(-.15, .15))
        coat(g, t, l, w, r.f() * 6)
        g.pop()
      }
    }
    if (r.chance(.4)) LEFT.umbrellas(c, g, r)
  },
  chairs(c, g, r) {
    const t = r.pick([[.62, .3, .1], [.2, .34, .36], [.55, .5, .4], [.42, .13, .1]])
    const n = r.i(2, 3)
    chairs(g, n, t)
    g.hit(0, .23, .23, n * .5, .46, .4)
    c.use('seat', [0, .58, .24], { what: 'bench', f: [0, 0, 1] })
  },
  gurney(c, g, r) {
    g.set(STEEL, [1.3, 1.3, 1.3], O)
    for (const z of [.06, .4]) g.cyl([-.85, .62, z], [.85, .62, z], .014, .014, 7)
    for (const x of [-.65, .65]) {
      for (const z of [.06, .4]) g.cyl([x, .09, z], [x, .62, z], .012, .012, 6)
      g.cyl([x, .3, .06], [x, .3, .4], .009, .009, 5)
      for (const z of [.06, .4]) wheel(g, x, .055, z, .055, .014, 10)
    }
    {
      const top = mattress(g, r, -.84, .84, .63, .08, .05, .41, .5)
      g.set(FABRIC, [.98, .96, .9], NO)
      pillow(g, r, -.62, .7, .23, 1.5708 + r.r(-.2, .2), .34, .27, .09)
      if (r.chance(.6)) {
        blanket(g, r, top, r.r(-.3, 0), .85, .055, .41, { drop: r.r(.15, .3), heap: r.chance(.5) ? .7 : 0,
          colour: r.pick([[.7, .72, .68], [.55, .68, .7]]) })
      }
    }
    g.hit(0, .38, .23, 1.72, .76, .42)
    c.surf([.5, .735, .23])
  },
  wheelchair(c, g, r) {
    g.push().move(r.r(-.3, .3), 0, .235).rotY(1.57 + (r.chance(.5) ? 3.14 : 0))
    wheelchair(g, r)
    g.hit(0, .4, 0, .5, .8, .62)
    g.pop()
    c.use('look', [0, .5, .25], { what: 'wheelchair', label: 'A wheelchair' })
  },
  bottles(c, g, r) {
    const n = r.i(2, 4)
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * .27
      const t = r.pick([[.25, .5, .3], [.2, .3, .5], [.6, .2, .12], [.75, .72, .62]])
      const h = r.r(1.15, 1.35)
      const i0 = g.ni
      g.set(PANEL, t, { rust: .4 }).lathe(x, 0, .19, [[0, 0], [.105, 0], [.11, .02], [.11, h - .12], [.07, h - .03], [
        .03,
        h
      ], [0, h]], g.low ? 12 : 18)
      g.set(STEEL, [1.6, 1.3, .8], O).cyl([x, h, .19], [x, h + .08, .19], .02, .016, 8).cyl([x - .035, h + .06, .19], [
        x + .035,
        h + .06,
        .19
      ], .012, .012, 6)
      c.hold?.('gas', x, h / 2 + .04, .19, .22, h + .08, .22, { r: [i0, g.ni],
        fuel: t[0] === .6 ? 1 : 0 }) /* the red ones burn */
    }
    g.set(STEEL, [1, 1, 1], { rust: .6 }).tube(
      curve([[-n * .15, .8, .02], [-n * .13, .78, .3], [0, .74, .315], [n * .13, .78, .3], [n * .15, .8, .02]], 16),
      .007,
      5
    )
    g.hit(0, .65, .19, n * .27, 1.3, .25)
  },
  trolley(c, g, r) {
    const t = r.pick([[.85, .87, .8], [.4, .5, .42], [.75, .5, .15]])
    g.set(PANEL, t, { rust: .4 })
    for (const y of [.18, .5, .82]) {
      g.slab(-.4, y, .04, .4, y + .02, .42, .006).slab(-.4, y + .02, .41, .4, y + .06, .42, .003)
    }
    g.set(STEEL, [1, 1, 1], O)
    for (const x of [-.39, .39]) {
      for (const z of [.05, .41]) {
        g.cyl([x, .1, z], [x, .88, z], .011, .011, 6)
        wheel(g, x, .05, z, .05, .012, 10)
      }
    }
    g.tube(curve([[.39, .88, .05], [.5, .95, .06], [.5, .95, .4], [.39, .88, .41]], 8), .011, 6)
    for (let i = 0; i < 6; i++) {
      const y = r.pick([.2, .52, .84])
      const x = -.3 + i * .12
      const h = r.r(.08, .2)
      r.chance(.5)
        ? g.set(CERAMIC, r.pick([[.5, .25, .12], [.8, .82, .75], [.2, .35, .3]]), NO).lathe(x, y, r.r(.14, .3), [[0, 0],
          [.035, 0], [.035, h * .6], [.014, h * .8], [.014, h], [0, h]], 10)
        : g.set(PANEL, r.pick(GAY).map(v => v * .7), O).slab(x - .045, y, .12, x + .045, y + h * .7, .3, .006)
    }
    g.hit(0, .45, .23, .84, .9, .4)
    c.surf([.1, .845, .3])
  },
  drum(c, g, r) {
    const R = r.r(.32, .42)
    const t = r.pick([[1, 1, 1], [5, 1, .7], [4, 3, .6]])
    g.push().move(r.r(-.2, .2), R, .04)
    g.set(TIMBER, WOOD, O).cyl([0, 0, 0], [0, 0, .035], R, R, g.low ? 18 : 28).cyl([0, 0, .33], [0, 0, .365], R, R,
      g.low ? 18 : 28)
    g.set(RUBBER, t, NO)
    for (let i = 0; i < 8; i++) {
      g.cyl([0, 0, .037 + i * .0365], [0, 0, .0725 + i * .0365], R * .74, R * .74, g.low ? 14 : 22)
    }
    g.tube(
      curve([[R * .7, 0, .2], [R * .85, -R * .6, .3], [R * 1.4, -R + .012, .34], [R * 2.1, -R + .012, .22], [R * 1.7,
        -R + .012, .1]], 16),
      .013,
      6
    )
    g.set(STEEL, DARK, O).cyl([0, 0, .36], [0, 0, .38], .05, .05, 12)
    g.hit(0, 0, .18, R * 1.8, R * 1.9, .37)
    g.pop()
  },
  crates(c, g, r) {
    let x = -.62
    for (let i = 0; i < 3; i++) {
      const w = r.r(.36, .48)
      const n = r.i(1, 3)
      for (let k = 0; k < n; k++) {
        g.push().move(x + w / 2 + r.r(-.02, .02), k * .28, .22).rotY(r.r(-.05, .05))
        box(g, r, 0, 0, 0, w, .27, .34)
        if (k === n - 1 && r.chance(.6)) {
          const t = r.pick([[.5, .32, .16], [.7, .2, .1], [.45, .5, .2], [.9, .6, .2]])
          g.set(CERAMIC, t, NO)
          for (let q = 0; q < 8; q++) {
            g.blob(-w * .3 + (q % 4) * w * .2, .2 + r.r(0, .03), -.08 + (q >> 2) * .15, .05, .045, .05, 7, .25)
          }
        }
        g.pop()
      }
      g.hit(x + w / 2, n * .14, .22, w, n * .28, .36)
      x += w + .03
    }
  },
  sacks(c, g, r) {
    for (const [x, y, z] of [[-.42, 0, .2], [.06, 0, .22], [.5, 0, .19], [-.18, .2, .19], [.28, .2, .2]]) {
      if (y === 0 || r.chance(.7)) {
        g.set(FABRIC, [.62, .5, .32].map(v => v * r.r(.85, 1.1)), { rust: 0, grow: .5 }).blob(x, y + .11, z, .27, .125,
          .18, 14, .12)
        c.hold?.('grain', x, y + .11, z, .5, .22, .34)
      }
    }
    g.hit(0, .16, .21, 1.35, .36, .38)
    if (r.chance(.3)) c.surf([.05, .34, .2])
  },
  churns(c, g, r) {
    for (let i = 0; i < 3; i++) {
      if (r.chance(.8)) {
        const x = -.34 + i * .34
        g.set(STEEL, [1.6, 1.65, 1.6], { rust: .3 }).lathe(x, 0, .2, [[0, 0], [.13, 0], [.135, .02], [.135, .36], [.085,
          .46], [.085, .52], [.11, .55], [.11, .58], [.03, .6], [0, .6]], g.low ? 14 : 20)
        for (const s of [-1, 1]) {
          g.tube(curve([[x + s * .13, .33, .2], [x + s * .19, .4, .2], [x + s * .1, .45, .2]], 6), .009, 5)
        }
      }
    }
    g.hit(0, .3, .2, .95, .6, .27)
  },
  bust(c, g, r) {
    g.set(TIMBER, [.85, .62, .48], O).slab(-.17, 0, .04, .17, .08, .38, .01).slab(-.13, .08, .08, .13, 1.0, .34, .008)
      .slab(-.16, 1.0, .05, .16, 1.04, .37, .008)
    g.push().move(0, 1.04, .2)
    bust(g)
    g.pop()
    g.set(STEEL, [1.9, 1.35, .7], { rust: .1, grow: .1 }).slab(-.05, .72, .335, .05, .78, .345, .002)
    g.hit(0, .75, .21, .34, 1.5, .34)
    c.use('look', [0, 1.25, .25], { what: 'bust', label: 'A bronze head' })
  },
  buckets(c, g, r) {
    g.set(PANEL, [.75, .1, .07], { rust: .4 }).slab(-.5, 1.18, 0, .5, 1.27, .03, .005)
    for (let i = 0; i < 3; i++) {
      const x = -.32 + i * .32
      if (r.chance(.15)) continue
      g.set(STEEL, DARK, O).tube(curve([[x, 1.22, .03], [x, 1.2, .16], [x, 1.23, .18]], 5), .008, 5)
      g.set(PANEL, [.8, .1, .07], { rust: .5 }).lathe(x, .86, .16, [[0, 0], [.085, 0], [.125, .22], [.132, .225], [.118,
        .22], [.08, .01], [0, .01]], 14)
      g.set(STEEL, [1, 1, 1], O).tube(
        curve([[x - .125, 1.08, .16], [x - .06, 1.2, .16], [x + .06, 1.2, .16], [x + .125, 1.08, .16]], 8),
        .004,
        4
      )
    }
  }
}

const BY = {
  habitat: { post: 1.1, bench: 2, shoes: 4, trike: 1, umbrellas: 1, pigeonholes: 1.2, planter: 2, coats: 2.5 },
  command: { post: 1.3, bust: 1.4, chairs: 2, planter: 1.5, coats: 1.5, umbrellas: .5, pigeonholes: 1 },
  medical: { post: 1, gurney: 3, wheelchair: 1.5, chairs: 3, trolley: 2, planter: .7 },
  science: { post: 1, bottles: 2, trolley: 3, coats: 1.5, chairs: 1, planter: .7 },
  farm: { post: .5, crates: 3, sacks: 2, boots: 3, churns: 2, planter: 1, bench: .7 },
  engineering: { post: .5, drum: 2, bottles: 2, buckets: 2, crates: 1, bench: .7 },
  cargo: { post: .7, crates: 4, drum: 1.4, sacks: 1, buckets: 1, trolley: .8 },
  social: { post: 1, bench: 3, chairs: 2, planter: 3, umbrellas: 1, coats: 2, bust: .4, trike: .5 }
}

// the names the plan has for the rooms along a corridor (src/plan/streets.js)
Object.assign(BY, { homes: BY.habitat, care: BY.medical, grow: BY.farm, plant: BY.engineering, store: BY.cargo })

export function street(c, r, district) {
  const { g } = c
  g.own(r, c)
  if (c.rods && !c.rodded) {
    c.rodded = 1
    LEFT.rods(c, g, r)
  } else {
    LEFT[r.weighted(BY[district] || BY.cargo)](c, g, r)
  }
  g.back()
}

// The floor between the walls: what was laid over the steel, along x if X.
export const underfoot = l =>
  !l
    ? null
    : { papered: [M.CARPET, l.paper.map(v => v * .7)], boards: [TIMBER, [1.25, 1.05, .85]],
      panelled: [M.CARPET, [.5, .2, .18]], slats: [M.CARPET, [.36, .36, .4]], moulded: [M.TILE, [.85, .87, .88]],
      tiled: [M.TILE, [1, .95, .85]], poured: [M.WALLPAPER, [.5, .48, .45], { ex: 11 }] }[l.kind]
