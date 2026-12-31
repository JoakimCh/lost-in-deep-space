// What is behind the small doors. The first wall of a closet is a throw of the dice: mops, linen, tins, and one time in
// three something somebody kept there.
// Also the better half of the washrooms. Wall pieces: origin at the wall, z out into the room.
import { M, curve } from './geo.js'
import { PROPS } from './props.js'
import { towel } from './bedding.js'
import { CUPBOARD } from './cupboard.js'

const { PANEL, STEEL, FABRIC, LAMP, CERAMIC, PAPER, TIMBER, DIRT } = M
const NO = { rust: 0, grow: 0 }
const O = { rust: .3, grow: .2 }
const WOOD = [1.2, .9, .6]
const DARK = [.7, .7, .72]
const TIN = [1.2, 1.2, 1.2]
const COPPER = [1.9, .95, .5]
const LINEN = [[1, .97, .88], [.8, .86, .86], [.92, .82, .62], [.62, .72, .68], [.85, .7, .66]]

const rack = (g, ys, d = .45, a = 1.05) => {
  g.set(TIMBER, WOOD, O)
  for (const y of ys) {
    g.slab(-a, y, .03, a, y + .025, d, .004)
    g.hit(0, y, d / 2, a * 2, .05, d)
  }
  for (const x of [-a, a]) g.slab(x - .02, 0, .03, x + .02, ys.at(-1) + .35, d, .004)
}

const SECRET = { ...CUPBOARD, mops(c) { // the tools of a war that was lost by inches
  const { g, r } = c
  g.set(TIMBER, WOOD, O).slab(-1.05, 1.62, .01, 1.05, 1.72, .035, .006)
  g.solid = false
  for (let i = 0; i < 6; i++) {
    const x = -.9 + i * .36
    const k = r.i(0, 3)
    const a = r.r(-.05, .05)
    const b = r.r(.12, .24)
    if (r.f() < .14) continue
    g.set(TIMBER, [1.5, 1.15, .75], NO).cyl([x, 1.68, .06], [x + a, .28, b], .013, .013, 7)
    if (k === 0) {
      g.set(FABRIC, [.8, .78, .7], NO)
      for (let j = 0; j < 11; j++) {
        const t = j * .571
        g.tube(
          curve([[x + a, .3, b], [x + a + Math.cos(t) * .07, .2, b + Math.sin(t) * .06], [x + a + Math.cos(t) * .1, .02,
            b + Math.sin(t) * .09]], 5),
          .013,
          4
        )
      }
    } else if (k < 3) {
      g.set(TIMBER, WOOD, NO).slab(x + a - .15, .22, b - .03, x + a + .15, .27, b + .03, .006)
      g.set(FABRIC, r.pick([[.75, .55, .25], [.2, .3, .25], [.7, .2, .15]]), NO)
      for (let j = 0; j < 9; j++) {
        g.slab(x + a - .145 + j * .032, .05, b - .025, x + a - .12 + j * .032, .22, b + .025, .004)
      }
    } else { g.set(STEEL, TIN, O).slab(x + a - .12, .02, b - .05, x + a + .12, .3, b + .01, .008) }
  }
  g.solid = true
  for (const [x, z, t] of [[-.5, .62, [.7, .85, .95]], [.55, .55, [.95, .8, .3]]]) {
    g.set(PANEL, t, O).lathe(x, 0, z, [[0, .01], [.13, 0], [.17, .27], [.18, .27], [.165, .275], [.125, .02], [0, .02]],
      20)
    g.set(STEEL, TIN, NO).tube(
      curve([[x - .17, .27, z], [x - .1, .4, z + .08], [x + .1, .4, z + .08], [x + .17, .27, z]], 10),
      .005,
      5
    )
    g.hit(x, .14, z, .32, .28, .32)
  }
  c.surf([.05, .02, .7])
  return ['mops', 'Mops and brooms', [0, 1.2, .2]]
}, linen(c) { // still folded
  const { g, r } = c
  rack(g, [.3, .78, 1.26, 1.74])
  g.solid = false
  for (const y of [.325, .805, 1.285, 1.765]) {
    for (let i = 0; i < 4; i++) {
      const x = -.78 + i * .52
      const n = r.i(0, 6)
      const t = r.pick(LINEN)
      for (let j = 0; j < n; j++) {
        g.push().move(x + r.r(-.015, .015), y + j * .057, .24).rotY(r.r(-.04, .04))
        towel(g, r, 0, 0, 0, .42, .34, t)
        g.pop()
      }
    }
  }
  g.solid = true
  c.surf([.52, .33, .3])
  return ['linen', 'Folded linen', [0, 1.2, .3]]
}, tins(c) { // paint, one of every colour the ship was ever meant to be
  const { g, r } = c
  rack(g, [.3, .75, 1.2, 1.65])
  g.solid = false
  const P = [[.85, .3, .15], [.2, .42, .4], [.95, .8, .35], [.9, .86, .74], [.3, .4, .55], [.45, .5, .3], [.7, .35, .4]]
  for (const y of [.325, .775, 1.225, 1.675]) {
    for (let i = 0; i < 7; i++) {
      if (r.f() < .24) continue
      const x = -.88 + i * .29
      const t = r.pick(P)
      const z = .24 + r.r(-.05, .05)
      g.set(STEEL, TIN, O).cyl([x, y, z], [x, y + .2, z], .095, .095, 18)
      g.set(CERAMIC, [1, .97, .88], { ...NO, ex: 2 }).cyl([x, y + .04, z], [x, y + .16, z], .0965, .0965, 18, false)
      g.set(CERAMIC, t, NO).cyl([x, y + .2, z], [x, y + .206, z], .08, .08, 18).slab(x - .035, y + .07, z + .094,
        x + .035, y + .13, z + .099, .001)
    }
  }
  g.solid = true
  c.surf([0, .02, .7])
  return ['tins', 'Tins of paint', [0, 1.1, .3]]
}, fort(c) { // a blanket, a broom, a lantern: the best place on the ship, once
  const { g, r } = c
  const t = r.pick([[.6, .28, .16], [.3, .42, .5], [.5, .5, .28]])
  g.set(TIMBER, WOOD, NO).cyl([-.95, 1.3, .35], [.95, 1.34, .4], .014, .014, 7)
  for (const x of [-.95, .95]) {
    g.set(STEEL, DARK, O).cyl([x, 0, .37], [x, 1.32, .37], .016, .016, 7)
  }
  g.solid = false
  g.set(FABRIC, t, NO)
  const n = 14
  const P = (i, s) => {
    const x = -.92 + i / n * 1.84
    const w = Math.sin(i * 1.7) * .03
    return [[x, 1.33, .37], [x + w, .62, .37 + s * .42 + w], [x + w * 2, .02,
      .37 + s * (.66 + Math.cos(i * 2.1) * .04)]]
  }
  for (const s of [1, -1]) {
    for (let i = 0; i < n; i++) {
      if (s > 0 && i > 8 && i < 13) continue
      const a = P(i, s * (s < 0 ? .48 : 1))
      const b = P(i + 1, s * (s < 0 ? .48 : 1))
      for (const j of [0, 1]) {
        const q = s > 0 ? [a[j + 1], b[j + 1], b[j], a[j]] : [b[j + 1], a[j + 1], a[j], b[j]]
        g.quad(...q)
        g.quad(q[3], q[2], q[1], q[0])
      }
    }
  }
  g.set(FABRIC, [.9, .84, .7], NO).slab(-.8, 0, .12, .85, .06, .95, .025)
  g.set(FABRIC, [.8, .3, .25], NO).blob(-.45, .12, .5, .22, .08, .17, 12, .06)
  g.set(STEEL, [1.6, 1.2, .6], NO).cyl([.38, .06, .55], [.38, .09, .55], .06, .06, 14).cyl([.38, .25, .55], [.38, .28,
    .55], .05, .06, 14)
  g.set(LAMP, [1, .62, .28], { ex: 1 }).cyl([.38, .09, .55], [.38, .25, .55], .042, .042, 12)
  c.lamp([.4, .42, .8], [1.5, .85, .4], 1, 4)
  for (let i = 0; i < 4; i++) {
    g.set(PAPER, [1, .93, .8], { ...NO, ex: i % 3 }).push().move(.05 + r.r(-.12, .12), .065 + i * .002,
      .75 + r.r(-.08, .08)).rotY(r.r(0, 6)).slab(-.1, 0, -.14, .1, .002, .14, 0).pop()
  }
  for (let i = 0; i < 5; i++) {
    g.set(CERAMIC, r.pick([[.2, .5, .8], [.9, .3, .2], [.3, .7, .4]]), { ...NO, ex: 2 }).blob(.62 + r.r(-.08, .08),
      .075, .72 + r.r(-.08, .08), .013, .013, .013, 9, 0)
  }
  g.solid = true
  c.surf([.1, .08, .6])
  return ['fort', 'A tent made of blankets', [.35, .6, .7]]
}, still(c) { // potatoes in, courage out
  const { g, r } = c
  g.set(TIMBER, WOOD, O).slab(-1, .5, .03, 1, .54, .62, .008)
  for (const x of [-.94, .94]) {
    for (const z of [.08, .56]) g.slab(x - .03, 0, z - .03, x + .03, .5, z + .03, .005)
  }
  g.hit(0, .27, .32, 2, .54, .6)
  g.solid = false
  g.set(STEEL, COPPER, { rust: .2, grow: 0 }).lathe(-.55, .62, .32, [[0, 0], [.16, 0], [.23, .08], [.24, .22], [.17,
    .36], [.07, .44], [.045, .56], [0, .56]], 28).tube(
      curve([[-.55, 1.16, .32], [-.5, 1.34, .32], [-.25, 1.36, .32], [.1, 1.22, .32], [.3, 1.12, .32]], 18),
      t => .032 - t * .018,
      9
    )
  g.set(STEEL, DARK, O).cyl([-.55, .54, .32], [-.55, .62, .32], .1, .13, 14)
  g.set(STEEL, COPPER, NO).tube(
    Array.from({ length: 80 }, (_, i) => [.42 + Math.cos(i * .4) * .1, 1.12 - i * .0052, .32 + Math.sin(i * .4) * .1]),
    .011,
    6
  ).tube(curve([[.52, .71, .32], [.62, .69, .36], [.72, .68, .4]], 6), .011, 6)
  g.set(CERAMIC, [.66, .74, .72], NO)
  for (const s of [0, 1, 2, 3]) {
    g.cyl([.42 + Math.cos(s * 1.571) * .15, .54, .32 + Math.sin(s * 1.571) * .15], [.42 + Math.cos(s * 1.571) * .15,
      1.16, .32 + Math.sin(s * 1.571) * .15], .006, .006, 5)
  }
  for (let i = 0; i < 5; i++) {
    const x = .72 + (i % 2) * .13
    const z = .14 + i * .1
    g.set(CERAMIC, [.78, .84, .82], NO).lathe(i ? x : .74, .54, i ? z : .42, [[0, 0], [.045, 0], [.05, .02], [.05, .1],
      [.034, .125], [.036, .145], [0, .146]], 12)
  }
  g.set(PAPER, [1, .93, .76], { ...NO, ex: 1 }).slab(-.2, 1.5, .004, .06, 1.85, .008, 0)
  g.set(FABRIC, [.7, .58, .4], O).blob(-.6, .16, .4, .26, .2, .2, 12, .12)
  g.solid = true
  c.surf([.2, .55, .5])
  return ['still', 'A copper still', [-.3, .95, .5]]
}, cranes(c) { // one paper bird for each of something
  const { g, r } = c
  g.solid = false
  const bird = (x, y, z, s, a) => {
    const t = r.pick([[1, .95, .85], [1, .95, .85], [.95, .75, .6], [.7, .82, .85], [.95, .88, .55]])
    g.push().move(x, y, z).rotY(a)
    g.set(CERAMIC, t, { ...NO, ex: 2 })
    for (const q of [1, -1]) {
      const A = [0, 0, -.03 * s]
      const B = [0, 0, .035 * s]
      const C = [q * .1 * s, .07 * s, .01 * s]
      const w = q > 0 ? [A, B, C, C] : [B, A, C, C]
      g.quad(...w, [q * -.5, .86, 0], [0, 0, 1, 0, 1, 1, 1, 1])
      g.quad(w[1], w[0], C, C, [q * .5, -.86, 0], [0, 0, 1, 0, 1, 1, 1, 1])
    }
    g.cyl([0, 0, .03 * s], [0, .075 * s, .085 * s], .007 * s, .002 * s, 4, false).cyl([0, 0, -.025 * s], [0, .06 * s,
      -.09 * s], .008 * s, .001 * s, 4, false).cyl([0, .075 * s, .085 * s], [0, .06 * s, .115 * s], .003 * s, .001 * s,
        4, false)
    g.pop()
  }
  for (let i = 0; i < 17; i++) {
    const x = r.r(-1.35, 1.35)
    const z = r.r(.18, 1.75)
    const y0 = r.r(1.35, 2.1)
    const n = Math.max(1, Math.round((c.H - y0) / .3))
    g.set(STEEL, [1, 1, 1], NO).cyl([x, y0, z], [x, c.H, z], .0009, .0009, 3, false)
    for (let j = 0; j < n; j++) {
      bird(x, y0 + j * .3 + r.r(-.04, .04), z, r.r(.85, 1.15), r.r(0, 6.28))
    }
  }
  g.set(TIMBER, WOOD, O).slab(-.35, .3, .1, .35, .34, .5, .008)
  for (const x of [-.3, .3]) g.slab(x - .02, 0, .14, x + .02, .3, .46, .004)
  g.set(CERAMIC, [.95, .9, .78], { ...NO, ex: 2 }).slab(-.2, .34, .2, 0, .4, .4, .001)
  g.set(LAMP, [1, .7, .38], { ex: 1 }).cyl([.18, .34, .3], [.18, .44, .3], .035, .035, 12)
  c.lamp([.1, .8, .8], [1.5, 1, .6], 1, 5)
  g.solid = true
  g.hit(0, .17, .3, .7, .34, .4)
  c.surf([.02, .345, .42])
  return ['cranes', 'Paper birds', [0, 1.6, .8]]
}, mushrooms(c) { // logs in a row, wetted every day by someone
  const { g, r } = c
  rack(g, [.35, .95, 1.55], .5)
  g.solid = false
  for (const y of [.375, .975, 1.575]) {
    for (let i = 0; i < 2; i++) {
      const x = -.52 + i * 1.04
      const w = .44
      g.set(TIMBER, [.75, .55, .38], O).slab(x - w, y, .08, x + w, y + .13, .46, .008)
      g.set(DIRT, [.6, .5, .42], { rust: 0, grow: .3 }).slab(x - w + .02, y + .03, .1, x + w - .02, y + .125, .44, .01)
      for (let j = 0; j < 3; j++) {
        c.plant([x - .28 + j * .28, y + .12, .27 + r.r(-.06, .06)], r.r(.2, .32), 'shroom')
      }
    }
  }
  c.lamp([0, 1.3, .8], [.3, .75, .6], 1, 3.4)
  g.solid = true
  c.hold?.('spores', 0, 1.05, .28, 2, 2, .5)
  c.use('algae', [0, 1.05, .45])
  return ['mushrooms', 'Trays of mushrooms', [0, 1.5, .4]]
} }

const ODDS = ['mops', 'darkroom', 'mops', 'linen', 'lost', 'tins', 'arrival', 'mops', 'mushrooms', 'fort', 'still',
  'cranes', 'darkroom', 'linen', 'fort', 'tins', 'lost', 'mushrooms', 'arrival']

Object.assign(PROPS, {
  secret(c) {
    const [what, label, p] = SECRET[ODDS[c.who[0] % ODDS.length]](c)
    c.use('look', p, { what, label, f: [0, 0, -1] })
  },
  tub(c) { // a long bath with feet
    const { g, r } = c
    const n = 36
    const green = r.f() < .22
    const wet = r.f() < .6
    const o = { rust: .25, grow: .3, ex: 2 }
    const R = (i, a, b, y) => {
      const t = i / n * 6.28319
      return [Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** .8 * a,
        y + (Math.cos(t) > .5 ? (Math.cos(t) - .5) * .12 : 0), .52 + Math.sin(t) * b]
    }
    const W = (L, s) => {
      for (let j = 0; j < L.length - 1; j++) {
        for (let i = 0; i < n; i++) {
          const q = [R(i, ...L[j]), R(i + 1, ...L[j]), R(i + 1, ...L[j + 1]), R(i, ...L[j + 1])]
          s ? g.quad(...q) : g.quad(q[1], q[0], q[3], q[2])
        }
      }
    }
    g.set(CERAMIC, r.pick([[1.05, 1.04, .98], [.8, .95, .92], [1.05, .9, .85]]), o)
    W([[.55, .22, .16], [.74, .33, .26], [.82, .38, .45], [.86, .41, .58]], false)
    W([[.79, .345, .585], [.74, .31, .42], [.6, .24, .24], [.05, .03, .21]], false)
    g.solid = false
    g.tube(Array.from({ length: n + 1 }, (_, i) => R(i, .83, .38, .59)), .028, 7)
    g.set(STEEL, [2, 1.5, .62], O)
    for (const x of [-.5, .5]) {
      for (const z of [.32, .72]) {
        g.tube(
          curve([[x, .2, z], [x * 1.12, .13, z + (z > .5 ? .05 : -.05)], [x * 1.1, .02, z + (z > .5 ? .04 : -.04)]], 6),
          .022,
          7
        ).blob(x * 1.1, .025, z + (z > .5 ? .05 : -.05), .035, .025, .04, 9, 0)
      }
    }
    g.set(STEEL, [1.5, 1.5, 1.5], O).tube(curve([[-.78, .1, .2], [-.78, .8, .16], [-.7, .86, .3], [-.66, .78, .4]], 12),
      .014, 7)
    for (const s of [-.08, .08]) {
      g.cyl([-.78, .72, .18 + s], [-.78, .72, .18 + s * 1.9], .02, .02, 8)
    }
    if (green) {
      g.set(DIRT, [.7, .6, .5], { rust: 0, grow: 1 }).lathe(0, .4, .52, [[.33, 0], [.33, .02], [0, .06]], 22)
      for (let i = 0; i < 7; i++) {
        c.plant([-.55 + i * .19, .42, .52 + r.r(-.16, .16)], r.r(.3, .6))
      }
    } else {
      g.set(CERAMIC, wet ? [.12, .2, .17] : [.9, .88, .8], { ...NO, ex: 2 }).slab(-.62, wet ? .4 : .232, .32, .62,
        wet ? .404 : .234, .72, 0)
      g.set(FABRIC, r.pick(LINEN), NO).slab(.3, .6, .86, .7, .625, .97, .008).slab(.3, .3, .945, .7, .62, .965, .006)
    }
    g.solid = true
    g.hit(0, .31, .52, 1.74, .62, .84)
    if (r.f() < .4) c.surf([.95, .02, .5])
    c.use('look', [0, .6, .55], { what: green ? 'tubgreen' : wet ? 'tubwet' : 'tub', label: 'A bath', f: [0, 0, -1] })
  },
  vanity(c) { // three basins under one long glass with bulbs round it
    const { g, r } = c
    g.set(CERAMIC, [.95, .96, .9], { ...O, ex: 2 }).slab(-1.25, .78, .02, 1.25, .84, .52, .015)
    g.set(PANEL, c.tint2, O).slab(-1.25, .72, .46, 1.25, .78, .52, .006)
    for (const x of [-1.15, 0, 1.15]) {
      g.set(STEEL, TIN, O).cyl([x, 0, .42], [x, .74, .42], .02, .02, 8)
    }
    g.hit(0, .42, .27, 2.5, .84, .5)
    g.solid = false
    g.push().move(0, 0, .1)
    g.set(CERAMIC, [.16, .19, .19], { rust: 0, grow: 0, ex: 6 }).slab(-1.2, 1.15, .012, 1.2, 1.92, .02, 0)
    c.use('look', [0, 1.6, .05], { what: 'mirror', label: 'The mirror', f: [0, 0, 1], hw: 1.2 })
    g.set(STEEL, TIN, O).slab(-1.23, 1.92, .01, 1.23, 1.99, .05, .006).slab(-1.23, 1.1, .01, 1.23, 1.15, .06, .006)
    let lit = 0
    for (let i = 0; i < 8; i++) {
      const s = c.lampState(.75)
      const x = -1.05 + i * .3
      if (s) lit = s
      g.set(LAMP, s ? [1, .84, .6] : [.16, .15, .14], { ex: s }).blob(x, 1.955, .085, .032, .032, .032, 10, 0)
    }
    g.pop()
    if (lit) c.lamp([0, 1.9, .75], [.5, .4, .27], lit, 5)
    for (const x of [-.8, 0, .8]) {
      g.set(CERAMIC, [1.1, 1.1, 1.06], { ...O, ex: 2 }).lathe(x, .835, .27, [[.21, 0], [.215, .03], [.195, .035], [.17,
        .012], [.05, .006], [0, .006]], 24)
      g.set(STEEL, [1.6, 1.6, 1.6], O).tube(curve([[x, .84, .06], [x, 1, .06], [x, 1.02, .12], [x, .96, .19]], 9), .012,
        7)
      for (const s of [-1, 1]) {
        g.cyl([x + s * .075, .84, .06], [x + s * .075, .89, .06], .016, .02, 9)
      }
      g.set(CERAMIC, r.pick([[.85, .5, .4], [.35, .55, .6], [.95, .9, .7]]), NO).lathe(x + .27, .84, .12, [[0, 0], [
        .032,
        0
      ], [.036, .09], [.032, .09], [.028, .01], [0, .01]], 12)
      for (let j = r.i(0, 3); j--;) {
        g.set(CERAMIC, r.pick([[.9, .25, .2], [.2, .5, .7], [.95, .85, .4]]), NO).cyl([x + .27, .85, .12], [
          x + .27 + r.r(-.05, .05),
          1,
          .12 + r.r(-.03, .05)
        ], .004, .004, 5)
      }
    }
    g.set(PAPER, [1, .97, .85], { ...NO, ex: 1 }).slab(.42, 1.4, .121, .56, 1.58, .123, 0)
    g.solid = true
    c.surf([-.4, .845, .3])
    c.use('look', [.5, 1.5, .05], { what: 'glass', label: 'The mirror', f: [0, 0, -1] })
  }
})
