// Cabins that were somebody's. Three in five are furnished as a home instead of a bunk room, and one wall in them
// belongs to whatever the owner did
// when the shift was over. Wall pieces: origin at the wall, z out into the room.
import { garment, shoe } from './home.js'
import { mattress, pillow, blanket } from './bedding.js'
import { M, curve } from './geo.js'
import { PROPS, clutter, cable } from './props.js'
import { numberOf } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FABRIC, LAMP, CERAMIC, PAPER, TIMBER, LEAF, GLOW } = M
const NO = { rust: 0, grow: 0 }
const O = { rust: .2, grow: .2 }
const BRASS = [2, 1.5, .62]
const DARK = [.7, .7, .72]
const WOODS = [[.62, .36, .2], [1.2, .85, .52], [.42, .26, .18], [1.35, 1.1, .8]]
const QUILT = [[[.6, .22, .16], [.9, .78, .55], [.3, .38, .42]], [[.25, .4, .5], [.85, .85, .78], [.75, .5, .2]], [[.4,
  .46, .26], [.85, .65, .3], [.6, .28, .16]], [[.5, .28, .42], [.85, .75, .7], [.28, .3, .45]]]

const pot = (g, x, y, z, q, t = [.8, .38, .24]) =>
  g.set(CERAMIC, t, NO).lathe(x, y, z, [[0, 0], [q * .7, 0], [q, q * 1.5], [q * 1.06, q * 1.5], [q * 1.06, q * 1.75], [
    q * .9,
    q * 1.75
  ], [q * .85, q * 1.4], [0, q * 1.35]], 14)

const frame = (g, x, y, w, h, t, z = .012) => {
  g.set(TIMBER, t, NO)
  for (const s of [-1, 1]) {
    g.slab(x + s * w / 2 - .02, y - h / 2 - .02, 0, x + s * w / 2 + .02, y + h / 2 + .02, z + .012, .003).slab(
      x - w / 2,
      y + s * h / 2 - .02,
      0,
      x + w / 2,
      y + s * h / 2 + .02,
      z + .012,
      .003
    )
  }
}

const sea = (g, x, y, w, h, z, r) => {
  const t = r.pick([[[.55, .68, .75], [.16, .34, .42]], [[.95, .62, .35], [.2, .25, .4]], [[.75, .78, .72], [.35, .42,
    .4]]])
  const n = r.r(.45, .62)
  const o = { ...NO, ex: 2 }
  for (let i = 0; i < 6; i++) {
    const a = i / 6
    const b = (i + 1) / 6
    const c = t[i >= 3 ? 0 : 1]
    const k = i >= 3 ? 1.1 - (i - 3) * .13 : .75 + i * .2
    g.set(CERAMIC, c.map(v => v * k), o).slab(x - w / 2, y - h / 2 + h * a, z, x + w / 2, y - h / 2 + h * b, z + .003,
      0)
  }
  g.set(CERAMIC, [1.2, .95, .6], o).blob(x + r.r(-.3, .3) * w, y + h * r.r(.1, .3), z + .003, w * .06, w * .06, .003,
    10, 0)
}

const HOBBY = [
  function painter(c) { // the sea, again
    const { g, r } = c
    const w = WOODS[1]
    g.solid = false
    g.push().move(-.35, 0, .72).rotY(r.r(-.3, .3))
    g.set(TIMBER, w, O).cyl([-.34, 0, .12], [-.05, 1.75, -.06], .016, .013, 7).cyl([.34, 0, .12], [.05, 1.75, -.06],
      .016, .013, 7).cyl([0, 0, -.45], [0, 1.68, -.07], .016, .013, 7).slab(-.36, .78, .03, .36, .81, .12, .005)
    g.push().move(0, .815, .075).rotX(-.1)
    g.set(FABRIC, [1.1, 1.05, .95], NO).slab(-.37, 0, -.02, .37, .56, 0, .003)
    sea(g, 0, .28, .72, .54, .001, r)
    g.pop()
    g.pop()
    g.solid = true
    g.hit(-.35, .6, .65, .6, 1.2, .5)
    g.solid = false
    for (let i = 0; i < 4; i++) {
      const h = r.r(.4, .65)
      const W = r.r(.45, .7)
      const x = .55 + i * .12
      g.push().move(x, 0, .1 + i * .035).rotX(-.13)
      g.set(FABRIC, [1.05, 1, .9], NO).slab(-W / 2, 0, -.02, W / 2, h, 0, .003)
      sea(g, 0, h / 2, W - .02, h - .02, .001, r)
      g.pop()
    }
    frame(g, -.6, 1.72, .5, .36, w)
    sea(g, -.6, 1.72, .48, .34, .008, r)
    frame(g, .45, 1.6, .62, .44, w)
    sea(g, .45, 1.6, .6, .42, .008, r)
    g.set(TIMBER, w, O).slab(.2, .4, .55, .65, .43, .9, .006)
    for (const x of [.23, .62]) {
      for (const z of [.58, .87]) g.cyl([x, 0, z], [x, .4, z], .013, .013, 6)
    }
    for (let i = 0; i < 6; i++) {
      const t = r.pick([[.2, .4, .5], [.9, .55, .25], [1, .95, .85], [.12, .16, .28], [.6, .15, .1]])
      g.set(STEEL, [1.2, 1.2, 1.2], O).cyl([.28 + i * .06, .43, .65 + (i % 2) * .1], [.28 + i * .06, .48,
        .65 + (i % 2) * .1], .024, .024, 10).set(CERAMIC, t, { ...NO, ex: 2 }).cyl([.28 + i * .06, .48,
          .65 + (i % 2) * .1], [.28 + i * .06, .4815, .65 + (i % 2) * .1], .021, .021, 10)
    }
    g.solid = true
    g.hit(.42, .22, .72, .45, .44, .35)
    return [-.35, 1.1, .75]
  },
  function moths(c) { // wings under glass, every one of them with a date
    const { g, r } = c
    g.solid = false
    for (const [x, W, H, nx, ny] of [[-.55, .9, .7, 4, 3], [.55, .8, .56, 3, 2]]) {
      const y = 1.55
      frame(g, x, y, W, H, WOODS[0], .03)
      g.set(CERAMIC, [1, .96, .84], { ...NO, ex: 2 }).slab(x - W / 2, y - H / 2, .004, x + W / 2, y + H / 2, .01, 0)
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < ny; j++) {
          const u = x + (i - (nx - 1) / 2) * W / nx
          const v = y + (j - (ny - 1) / 2) * H / ny + .01
          const s = r.r(.055, .085)
          const t = r.pick([[.75, .5, .25], [.35, .45, .6], [.6, .55, .45], [.8, .7, .3], [.3, .2, .15], [.65, .3,
            .25]])
          const gone = r.f() < .08
          if (!gone) {
            const W4 = (q, pts, m) => {
              g.set(CERAMIC, t.map(e => e * m), { ...NO, ex: 2 })
              const p = pts.map(([a, b]) => [u + q * a * s, v + b * s, .02 + a * s * .12])
              g.quad(...(q > 0 ? p : p.reverse()), [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
            }
            for (const q of [-1, 1]) {
              W4(q, [[.03, -.05], [.62, .12], [.98, .78], [.05, .2]], 1)
              W4(q, [[.03, -.2], [.55, -.75], [.8, -.12], [.03, .05]], .78)
              W4(q, [[.6, .36], [.7, .38], [.74, .48], [.62, .46]], 1.7)
            }
            g.set(FABRIC, [.2, .15, .1], NO).blob(u, v, .02, .005, s * .32, .005, 7, 0)
          }
          g.set(PAPER, [1, .95, .8], { ...NO, ex: 1 }).slab(u - .025, v - .095, .011, u + .025, v - .082, .0125, 0)
        }
      }
    }
    g.solid = true
    g.set(TIMBER, WOODS[0], O).slab(-1, .74, .03, 1, .78, .5, .01)
    for (const x of [-.92, .92]) g.slab(x - .03, 0, .06, x + .03, .74, .47, .006)
    g.hit(0, .39, .27, 2, .78, .46)
    g.solid = false
    g.set(STEEL, BRASS, NO).cyl([.3, .78, .3], [.3, .8, .3], .06, .055, 14).cyl([.3, .8, .3], [.3, 1.02, .3], .006,
      .006, 6).tube(
        Array.from({ length: 19 },
          (_, i) => [.36 + Math.cos(i * .349) * .06, 1.02 + Math.sin(i * .349) * .015, .3 + Math.sin(i * .349) * .058]),
        .006,
        5
      )
    g.set(CERAMIC, [.75, .82, .82], NO).lathe(-.4, .78, .3, [[0, 0], [.05, 0], [.05, .13], [.03, .16], [0, .165]], 14)
    g.set(TIMBER, WOODS[1], NO).cyl([.62, .8, .12], [1.02, .8, .45], .009, .009, 7)
    g.set(FABRIC, [.9, .9, .82], NO).tube(
      curve([[.58, .8, .1], [.42, .81, .16], [.4, .8, .02], [.52, .79, -.0], [.6, .8, .09]], 14),
      .006,
      5
    )
    clutter(c, -.7, .78, .28, .3, .25, 3)
    g.solid = true
    c.surf([0, .785, .35])
    return [-.4, 1.5, .1]
  },
  function strings(c) { // a guitar on its nail, a fiddle case, a stand with the page still open
    const { g, r } = c
    const t = r.pick([[1.4, .85, .4], [.75, .3, .16], [1.5, 1.2, .8]])
    g.solid = false
    g.push().move(-.5, 1.25, .07).rotZ(r.r(-.12, .12))
    g.set(TIMBER, t, NO)
    const out = [[0, -.24], [.12, -.225], [.185, -.14], [.18, -.05], [.135, .03], [.145, .1], [.12, .18], [.04, .215]]
    const P = [...out, [0, .22], ...out.slice(1).reverse().map(([x, y]) => [-x, y])]
    for (const [z, k] of [[.045, 1], [-.045, -1]]) {
      g.set(TIMBER, k > 0 ? t : t.map(v => v * .6), NO)
      for (let i = 0; i < P.length; i++) {
        const a = P[i]
        const b = P[(i + 1) % P.length]
        g.quad([0, 0, z], [k < 0 ? b[0] : a[0], k < 0 ? b[1] : a[1], z], [k < 0 ? a[0] : b[0], k < 0 ? a[1] : b[1], z],
          [0, 0, z], [0, 0, k], [.5, .5, 1, 0, 1, 1, .5, .5])
      }
    }
    g.set(TIMBER, t.map(v => v * .55), NO)
    for (let i = 0; i < P.length; i++) {
      const a = P[i]
      const b = P[(i + 1) % P.length]
      const n = [b[1] - a[1], a[0] - b[0]]
      const l = -Math.hypot(...n)
      g.quad([b[0], b[1], -.045], [a[0], a[1], -.045], [a[0], a[1], .045], [b[0], b[1], .045], [n[0] / l, n[1] / l, 0],
        [0, 0, 1, 0, 1, 1, 0, 1])
      g.quad([a[0], a[1], -.045], [b[0], b[1], -.045], [b[0], b[1], .045], [a[0], a[1], .045], [-n[0] / l, -n[1] / l,
        0], [0, 0, 1, 0, 1, 1, 0, 1])
    }
    g.set(RUBBER, [.12, .1, .08], NO).cyl([0, .05, .045], [0, .05, .047], .045, .045, 18)
    g.set(TIMBER, [.4, .24, .15], NO).slab(-.022, .1, .043, .022, .62, .062, .003).slab(-.036, .62, .035, .036, .78,
      .052, .004).slab(-.06, -.115, .045, .06, -.095, .056, .002)
    g.set(STEEL, [2, 2, 1.8], NO)
    for (let i = 0; i < 6; i++) {
      const x = -.015 + i * .006
      if (r.f() < .82) g.cyl([x * 1.5, -.1, .06], [x, .64, .066], .0008, .0008, 3, false)
      g.cyl([i < 3 ? -.036 : .036, .65 + i % 3 * .045, .044], [i < 3 ? -.056 : .056, .65 + i % 3 * .045, .044], .005,
        .006, 6)
    }
    g.pop()
    g.set(RUBBER, [.35, .3, .28], O).push().move(.15, 0, .16).rotX(-.14)
    g.slab(-.12, 0, -.06, .12, .78, .05, .05)
    g.set(STEEL, BRASS, NO)
    for (const y of [.2, .56]) g.slab(.1, y, -.02, .128, y + .04, .01, .003)
    g.pop()
    g.set(STEEL, DARK, O).cyl([.75, .35, .6], [.75, 1.1, .6], .009, .009, 7)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + .4
      g.cyl([.75, .4, .6], [.75 + Math.cos(a) * .27, 0, .6 + Math.sin(a) * .27], .007, .007, 6)
    }
    g.push().move(.75, 1.08, .6).rotY(.35).rotX(-.4)
    g.slab(-.24, 0, -.01, .24, .3, 0, .003).slab(-.24, 0, -.01, .24, .015, .04, .002)
    g.set(PAPER, [1, .96, .84], { ...NO, ex: 1 }).slab(-.21, .015, .001, -.005, .29, .003, 0).slab(.005, .015, .001,
      .21, .29, .003, 0)
    g.pop()
    g.solid = true
    g.hit(.75, .6, .6, .3, 1.2, .3)
    g.hit(.15, .4, .14, .28, .8, .2)
    PROPS.chair(c, -.45, .95)
    return [-.5, 1.3, .1]
  },
  function boats(c) { // small boats, for people who never saw water they could not drink
    const { g, r } = c
    g.set(TIMBER, WOODS[1], O).slab(-1.1, 1.32, .02, 1.1, 1.35, .3, .006).slab(-1.1, .74, .03, 1.1, .78, .52, .01)
    for (const x of [-1, 1]) g.slab(x - .03, 0, .06, x + .03, .74, .48, .006)
    g.hit(0, .39, .27, 2.2, .78, .5)
    g.solid = false
    const boat = (x, y, z, s, k) => {
      g.push().move(x, y, z).rotY(r.r(-.25, .25))
      const t = r.pick([[.7, .16, .1], [.16, .3, .42], [1, .95, .8], [.2, .38, .25]])
      g.set(TIMBER, t, NO)
      const n = 8
      for (const q of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const a = i / n
          const b = (i + 1) / n
          const w = v => Math.sin(Math.PI * Math.min(1, v * .85 + .15)) * .16 * s * q
          const X = v => (v - .5) * s
          const A = [X(a), .15 * s + a * a * .04 * s, w(a)]
          const B = [X(b), .15 * s + b * b * .04 * s, w(b)]
          const C = [X(b) * .82, .03 * s, w(b) * .25]
          const D = [X(a) * .82, .03 * s, w(a) * .25]
          q > 0
            ? g.quad(D, C, B, A, [0, -.3, .95], [0, 0, 1, 0, 1, 1, 0, 1])
            : g.quad(C, D, A, B, [0, -.3, -.95], [0, 0, 1, 0, 1, 1, 0, 1])
        }
      }
      g.set(TIMBER, WOODS[1], NO).slab(-.42 * s, .13 * s, -.09 * s, .3 * s, .14 * s, .09 * s, .002).slab(-.2 * s, 0,
        -.05 * s, -.14 * s, .06 * s, .05 * s, .002).slab(.12 * s, 0, -.05 * s, .18 * s, .06 * s, .05 * s, .002).cyl([0,
          .13 * s, 0], [0, s * 1.05, 0], .009 * s, .006 * s, 6)
      g.set(FABRIC, [1.05, 1, .88], NO)
      {
        g.quad([.01 * s, .24 * s, 0], [(k ? .42 : .36) * s, .24 * s, .05 * s], [.02 * s, 1 * s, .01 * s], [.01 * s,
          .98 * s, 0], [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
        g.quad([(k ? .42 : .36) * s, .24 * s, .05 * s], [.01 * s, .24 * s, 0], [.01 * s, .98 * s, 0], [.02 * s, 1 * s,
          .01 * s], [0, 0, -1], [0, 0, 1, 0, 1, 1, 0, 1])
        g.quad([-.42 * s, .2 * s, .02 * s], [-.02 * s, .24 * s, 0], [-.01 * s, .82 * s, 0], [-.02 * s, .82 * s, 0], [0,
          0, 1], [0, 0, 1, 0, 1, 1, 0, 1])
        g.quad([-.02 * s, .24 * s, 0], [-.42 * s, .2 * s, .02 * s], [-.02 * s, .82 * s, 0], [-.01 * s, .82 * s, 0], [0,
          0, -1], [0, 0, 1, 0, 1, 1, 0, 1])
      }
      g.pop()
    }
    boat(-.72, 1.35, .16, .42, 1)
    boat(-.12, 1.35, .15, .34, 0)
    boat(.48, 1.35, .16, .46, 1)
    boat(-.35, .78, .28, .62, 0)
    g.set(PAPER, [.75, .85, 1], { ...NO, ex: 1 }).slab(.15, .782, .12, .6, .784, .44, 0)
    for (let i = 0; i < 5; i++) {
      g.set(TIMBER, WOODS[1], NO).slab(.7 + i * .03, .78, .14 + r.r(0, .04), .72 + i * .03, .79, .4, .002)
    }
    g.set(STEEL, [1.8, 1.8, 1.8], NO).cyl([.5, .79, .2], [.6, .79, .34], .004, .004, 5)
    g.solid = true
    c.surf([.92, .785, .3])
    return [-.3, 1.2, .3]
  },
  function radio(c) { // built at a kitchen table out of everything that was not nailed down
    const { g, r } = c
    const on = c.lampState(.7)
    g.set(TIMBER, WOODS[2], O).slab(-1.05, .74, .03, 1.05, .78, .62, .01)
    for (const x of [-.98, .98]) {
      for (const z of [.08, .56]) g.slab(x - .025, 0, z - .025, x + .025, .74, z + .025, .005)
    }
    g.hit(0, .39, .32, 2.1, .78, .58)
    g.solid = false
    g.set(STEEL, [.6, .66, .6], O).slab(-.75, .78, .1, .05, 1.2, .42, .008)
    g.set(CERAMIC, on ? [1, .8, .45] : [.35, .34, .3], NO).cyl([-.45, 1.04, .42], [-.45, 1.04, .426], .1, .1, 26)
    g.set(RUBBER, [.2, .2, .2], NO).cyl([-.45, 1.04, .426], [-.38, 1.09, .429], .003, .003, 4)
    for (const [x, y, R] of [[-.12, 1.04, .045], [-.66, .87, .03], [-.52, .87, .03], [-.38, .87, .03], [-.12, .87,
      .04]])
    {
      g.cyl([x, y, .42], [x, y, .455], R, R * .85, 16)
    }
    for (let i = 0; i < 4; i++) {
      const x = .2 + i * .12
      g.set(RUBBER, [.5, .35, .25], NO).cyl([x, .78, .25], [x, .82, .25], .03, .03, 12)
      g.set(GLOW, on ? [.55, .22, .05] : [.08, .08, .08], { ex: 1, ...NO }).lathe(x, .82, .25, [[.026, 0], [.03, .05], [
        .02,
        .1
      ], [0, .115]], 12)
    }
    g.set(STEEL, [1.9, 1, .5], NO).tube(
      Array.from({ length: 90 },
        (_, i) => [.72 + i * .002, .86 + Math.cos(i * .7) * .05, .25 + Math.sin(i * .7) * .05]),
      .004,
      4
    )
    cable(c, [.05, .85, .2], [.2, .8, .25], .02, .004)
    cable(c, [-.7, 1.2, .2], [-.95, c.H - .1, .04], .1, .004)
    g.set(RUBBER, [.3, .3, .3], NO).tube(
      curve([[-.28, .8, .52], [-.24, .84, .62], [-.12, .84, .62], [-.08, .8, .52]], 10),
      .008,
      6
    )
    for (const x of [-.28, -.08]) g.cyl([x, .78, .52], [x, .815, .52], .04, .035, 14)
    g.set(PAPER, [1, .95, .82], { ...NO, ex: 1 })
    for (let i = 0; i < 7; i++) {
      g.push().move(-.8 + i * .27, 1.62 + r.r(-.08, .08), .006).rotZ(r.r(-.08, .08)).slab(-.09, -.12, 0, .09, .12, .002,
        0).pop()
    }
    if (on) c.lamp([0, 1.05, .8], [1, .6, .3], on, 3.5)
    g.solid = true
    PROPS.chair(c, -.3, 1.05)
    c.surf([.85, .785, .5])
    return [-.35, 1.02, .45]
  },
  function wool(c) { // a scarf, begun one winter that did not end
    const { g, r } = c
    const t = r.pick(QUILT)
    g.set(FABRIC, [.42, .34, .24], O).slab(-.95, .1, .12, -.15, .42, .9, .06).slab(-.95, .4, .08, -.15, 1.05, .3, .09)
      .slab(-1.08, .1, .1, -.92, .66, .9, .06).slab(-.18, .1, .1, -.02, .66, .9, .06)
    g.hit(-.55, .33, .5, 1.05, .66, .8)
    g.solid = false
    const P = curve([[-.55, .5, .6], [-.5, .45, .92], [-.3, .03, 1.05], [.2, .02, .95], [.5, .02, .55], [.9, .02, .5], [
      1.05,
      .02,
      .8
    ], [.7, .03, .98], [.35, .035, .75], [.55, .045, .4], [1, .05, .3]], 60)
    const w = .11
    for (let i = 0; i < 60; i++) {
      const a = P[i]
      const b = P[i + 1]
      const d = [b[0] - a[0], b[2] - a[2]]
      const l = Math.hypot(...d) || 1
      const n = [-d[1] / l * w, d[0] / l * w]
      g.set(FABRIC, t[(i / 4 | 0) % 3], NO)
      const q = [[a[0] - n[0], a[1], a[2] - n[1]], [a[0] + n[0], a[1], a[2] + n[1]], [b[0] + n[0], b[1], b[2] + n[1]], [
        b[0] - n[0],
        b[1],
        b[2] - n[1]
      ]]
      g.quad(...q, [0, 1, 0], [0, 0, 1, 0, 1, .3, 0, .3])
      g.quad(q[3], q[2], q[1], q[0], [0, -1, 0], [0, 0, 1, 0, 1, .3, 0, .3])
    }
    g.set(STEEL, [1.7, 1.7, 1.7], NO).cyl([-.75, .52, .62], [-.42, .56, .52], .005, .005, 6).cyl([-.7, .56, .5], [-.4,
      .52, .62], .005, .005, 6)
    g.set(TIMBER, [1.3, .95, .6], O).lathe(.45, 0, .32, [[.17, 0], [.24, .24], [.25, .24], [.235, .25], [.16, .02], [0,
      .02]], 18)
    for (let i = 0; i < 8; i++) {
      g.set(FABRIC, t[i % 3], NO).blob(.45 + r.r(-.12, .12), .17 + (i > 4 ? .12 : 0), .32 + r.r(-.11, .11), .075, .07,
        .075, 10, .06)
    }
    frame(g, .35, 1.55, .36, .46, WOODS[0])
    g.set(PAPER, [1, .92, .78], { ...NO, ex: 99 }).slab(.17, 1.32, .004, .53, 1.78, .008, 0)
    g.solid = true
    c.surf([-.55, .43, .7])
    return [-.3, .6, .75]
  },
  function nursery(c) { // a cot, and a thing that turns above it
    const { g, r } = c
    const w = WOODS[3]
    const x0 = -.85
    const x1 = .35
    const z0 = .12
    const z1 = .74
    g.set(TIMBER, w, O).slab(x0, .32, z0, x1, .36, z1, .006)
    for (const x of [x0, x1]) {
      for (const z of [z0, z1]) g.slab(x - .02, 0, z - .02, x + .02, 1, z + .02, .006)
    }
    for (const z of [z0, z1]) {
      g.slab(x0, .94, z - .014, x1, .98, z + .014, .006)
      for (let i = 1; i < 14; i++) {
        g.cyl([x0 + i * (x1 - x0) / 14, .36, z], [x0 + i * (x1 - x0) / 14, .94, z], .008, .008, 6, false)
      }
    }
    for (const x of [x0, x1]) g.slab(x - .012, .5, z0, x + .012, .98, z1, .006)
    g.set(FABRIC, [1, .96, .88], NO).slab(x0 + .02, .36, z0 + .02, x1 - .02, .45, z1 - .02, .025)
    g.set(FABRIC, r.pick(QUILT)[r.i(0, 2)], NO).slab(x0 + .45, .44, z0 + .03, x1 - .03, .475, z1 - .03, .014)
    g.hit(-.25, .5, .43, 1.25, 1, .68)
    g.solid = false
    g.set(FABRIC, [.85, .6, .35], NO).blob(-.62, .52, .42, .07, .085, .06, 12, .03).blob(-.62, .64, .42, .055, .052,
      .052, 12, .02)
    for (const s of [-1, 1]) {
      g.blob(-.62 + s * .045, .685, .42, .02, .02, .012, 8, 0).blob(-.62 + s * .075, .54, .46, .025, .045, .025, 8, 0)
        .blob(-.62 + s * .045, .465, .48, .028, .026, .055, 8, 0)
    }
    g.set(RUBBER, [.1, .1, .1], NO)
    for (const s of [-.02, .02]) g.blob(-.62 + s, .652, .47, .006, .006, .004, 6, 0)
    g.set(STEEL, BRASS, NO).tube(curve([[x0, 1, z0], [x0, 1.75, z0], [-.4, 1.95, .35], [-.25, 1.9, .43]], 16), .009, 6)
    c.turning([-.25, 1.7, .43], () => {
      g.set(TIMBER, w, NO).cyl([-.25, 1.88, .43], [-.25, 1.78, .43], .003, .003, 4)
      for (const q of [0, 1.571]) {
        g.cyl([-.25 - Math.cos(q) * .24, 1.78, .43 - Math.sin(q) * .24], [-.25 + Math.cos(q) * .24, 1.78,
          .43 + Math.sin(q) * .24], .006, .006, 6)
      }
      ;[[1.3, .95, .35], [.75, .3, .2], [.3, .45, .6], [.95, .9, .8]].forEach((t, i) => {
        const a = i * 1.571
        const x = -.25 + Math.cos(a) * .24
        const z = .43 + Math.sin(a) * .24
        const y = 1.56 - (i % 2) * .07
        g.set(STEEL, [1, 1, 1], NO).cyl([x, 1.78, z], [x, y + .04, z], .0012, .0012, 3, false)
        g.set(CERAMIC, t, { ...NO, ex: 2 }).blob(x, y, z, .042, .042, .042, 12, 0)
        if (i === 0) {
          g.tube(
            Array.from({ length: 21 },
              (_, j) => [x + Math.cos(j * .314) * .068, y + Math.sin(j * .314) * .02, z + Math.sin(j * .314) * .068]),
            .005,
            5
          )
        }
      })
    }, 'y', 3)
    g.solid = true
    for (let i = 0; i < 6; i++) {
      const t = [[.8, .16, .1], [.95, .7, .15], [.2, .4, .65], [.3, .55, .25]][i % 4]
      g.push().move(.72 + r.r(-.12, .12) * (i < 4 ? 1.4 : .3), (i > 3 ? .1 : 0) + (i > 4 ? .1 : 0),
        .45 + r.r(-.15, .15) * (i < 4 ? 1.4 : .2)).rotY(r.r(0, 3))
      g.set(TIMBER, t, NO).slab(-.05, 0, -.05, .05, .1, .05, .006)
      g.pop()
    }
    c.surf([.95, .02, .35])
    return [-.3, .7, .75]
  },
  function windowsill(c) { // pots, on every surface that would hold one
    const { g, r } = c
    const on = c.lampState(.85)
    g.set(TIMBER, WOODS[3], O)
    for (const [y, d] of [[.45, .42], [.95, .32], [1.45, .26]]) {
      g.slab(-1.05, y, .02, 1.05, y + .03, d, .006)
      g.hit(0, y, d / 2, 2.1, .06, d)
    }
    for (const x of [-1.03, 1.03]) {
      g.slab(x - .02, 0, .02, x + .02, 1.95, .06, .004).slab(x - .02, 0, .36, x + .02, .45, .4, .004)
    }
    g.solid = false
    for (const [y, d, n] of [[.48, .24, 6], [.98, .19, 6], [1.48, .15, 5]]) {
      for (let i = 0; i < n; i++) {
        const x = -.85 + i * 1.7 / (n - 1) + r.r(-.05, .05)
        const q = r.r(.06, .085)
        const k = r.f()
        const sz = r.r(.2, .36)
        pot(g, x, y, d, q, r.pick([[.8, .38, .24], [.8, .38, .24], [.9, .88, .8], [.25, .4, .42]]))
        if (k < .82) {
          c.plant([x, y + q * 1.4, d], sz, r.pick(['broad', 'fern', 'blade', 'broad']))
        }
        if (y > 1.2 && k < .5) c.vine([x, y + q * 1.6, d + q], r.r(.35, .8))
      }
    }
    g.set(PANEL, [.9, .9, .82], O).slab(-.95, 1.98, .1, .95, 2.03, .24, .008)
    g.set(LAMP, on ? [1, .86, .66] : [.1, .09, .08], { ex: on }).cyl([-.9, 1.97, .17], [.9, 1.97, .17], .013, .013, 8)
    if (on) c.lamp([0, 1.85, .5], [1.6, 1.3, .9], on, 5)
    g.solid = true
    c.surf([.95, .485, .3])
    return [0, 1.1, .35]
  },
  // a telescope with no window to point it at, so the sky was painted where it could see it
  function stars(c) {
    const { g, r } = c
    g.solid = false
    g.push().move(0, 0, .018) /* clear of the raised plates in a moulded wall */
    g.set(CERAMIC, [.035, .045, .09], { ...NO, ex: 2 }).slab(-1.15, .95, .004, 1.15, 2.25, .01, 0)
    frame(g, 0, 1.6, 2.3, 1.3, WOODS[0])
    const S = []
    for (let i = 0; i < 46; i++) {
      const x = r.r(-1.08, 1.08)
      const y = 1.6 + r.r(-.58, .58)
      const q = r.r(.003, .009) * (i < 7 ? 1.9 : 1)
      if (i < 12) S.push([x, y])
      g.set(GLOW, [.55, .62, .6], { ex: 1, ...NO }).blob(x, y, .011, q, q, .002, 7, 0)
    }
    S.sort((a, b) => a[0] - b[0])
    g.set(STEEL, [1.6, 1.5, 1], NO)
    for (let i = 0; i < 11; i++) {
      if (i % 4 !== 3) g.cyl([...S[i], .012], [...S[i + 1], .012], .0018, .0018, 3, false)
    }
    g.pop()
    const p = [.35, 1.12, .8]
    g.set(TIMBER, WOODS[0], O)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + .5
      g.cyl([p[0], 1.05, p[2]], [p[0] + Math.cos(a) * .34, 0, p[2] + Math.sin(a) * .34], .014, .012, 7)
    }
    g.set(STEEL, BRASS, O).cyl([p[0], 1.02, p[2]], [p[0], 1.12, p[2]], .03, .03, 12)
    g.cyl([p[0] - .22, 1.32, .5], [p[0] + .16, 1.05, .97], .035, .035, 18).cyl([p[0] - .27, 1.355, .44], [p[0] - .19,
      1.3, .54], .043, .043, 18).cyl([p[0] + .16, 1.05, .97], [p[0] + .23, 1, 1.055], .022, .022, 14).cyl([p[0] + .23,
        1, 1.055], [p[0] + .25, .985, 1.08], .028, .028, 14)
    g.solid = true
    g.hit(0, 1.6, .03, 2.3, 1.3, .06)
    g.hit(p[0], .6, p[2], .5, 1.2, .5)
    c.lamp([0, 1.6, .7], [.28, .36, .5], 1, 3.6)
    return [-.3, 1.6, .05]
  }
]

// A drawer in the front of something solid: its box is inside the wood until it is pulled out. x middle, y underside, z
// the front
const pull = (c, x, y, z, w, h, d, wood) => {
  const { g } = c
  const a = w / 2
  const id = c.part([x, y + h / 2, z], 'slide', () => {
    g.push().move(x, y, z)
    g.set(TIMBER, wood.map(v => v * .92), O).slab(-a, 0, 0, a, h, .016, .004)
    g.set(TIMBER, wood.map(v => v * .6), O).slab(-a + .015, .012, -d, a - .015, .02, 0, 0).slab(-a + .015, .012, -d,
      -a + .024, h - .025, 0, 0).slab(a - .024, .012, -d, a - .015, h - .025, 0, 0).slab(-a + .015, .012, -d, a - .015,
        h - .025, -d + .008, 0)
    g.set(STEEL, BRASS, NO).blob(0, h * .55, .028, .013, .013, .013, 8, 0).cyl([0, h * .55, .014], [0, h * .55, .026],
      .005, .005, 6)
    g.pop()
  }, { mv: [0, 0, d * .72], at: [x, y + h / 2, z + .03], name: 'drawer' })
  c.stash([x + a * .3, y + .022, z + d * .36], id)
}

Object.assign(PROPS, {
  single(c) { // a bed somebody made in the morning, with a shelf and a lamp beside it
    const { g, r } = c
    const w = WOODS[c.who[1] % 4]
    const q = QUILT[c.who[1] % 4]
    const on = c.lampState(.7)
    const x0 = -1.2
    const x1 = .85
    const z0 = .1
    const z1 = 1.12
    g.set(TIMBER, w, O).slab(x0, .18, z0, x1, .36, z1, .012).slab(x0 - .04, 0, z0 - .02, x0 + .02, .95, z1 + .02, .012)
      .slab(x1 - .02, 0, z0 - .02, x1 + .04, .58, z1 + .02, .012)
    g.hit((x0 + x1) / 2, .27, .6, 2.05, .54, 1)
    g.solid = false
    const top = mattress(g, r, x0 + .03, x1 - .03, .34, .17, z0 + .02, z1 - .03, .45)
    const back = r.f() < .4
    const e = back ? x0 + 1.1 : x0 + .6
    g.set(FABRIC, [1.05, 1, .92], NO)
    pillow(g, r, x0 + .3, .49, .6, Math.PI / 2 + r.r(-.15, .15), .64, .4, .15)
    // the patches, sewn on
    const F = blanket(g, r, top, e, x1 - .03, z0 + .02, z1 + .005, { drop: .24, heap: back ? .7 : 0, colour: q[1] })
    const n = Math.round((x1 - e) / .2)
    const m = 6
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        if ((i + j) % 2 === 0) {
          g.set(FABRIC, q[(i * 2 + j) % 3 === 0 ? 2 : 0], NO)
          const a = .02
          const u0 = (i + a) / n
          const v0 = (j + a) / m
          const k = 1 - 2 * a
          g.sheet(5, 9, (u, v) => {
            const U = u0 + u * k / n
            const V = v0 + v * k / m
            const p = F(U, V)
            return [p[0], p[1] + .004, p[2] + .004]
          })
        }
      }
    }
    g.solid = true
    g.set(TIMBER, w, O).slab(1, .02, .06, 1.38, .5, .44, .01)
    g.hit(1.19, .26, .25, .38, .52, .38)
    g.solid = false
    for (const [y, h] of [[.06, .19], [.27, .19]]) pull(c, 1.19, y, .442, .34, h, .28, w)
    g.set(STEEL, BRASS, NO).cyl([1.1, .5, .2], [1.1, .512, .2], .06, .055, 14).cyl([1.1, .512, .2], [1.1, .7, .2], .007,
      .007, 6)
    g.set(LAMP, on ? [.42, .25, .11] : [.2, .17, .13], { ex: on }).lathe(1.1, .68, .2, [[.1, 0], [.065, .13], [.063,
      .13], [.098, 0]], 18)
    if (on) c.lamp([1.1, .95, .5], [.6, .36, .18], on, 5.5)
    g.push().move(1.27, .502, .3).rotY(r.r(-.4, .4))
    g.set(FABRIC, r.pick(q), NO).slab(-.055, 0, -.08, .055, .028, .08, .003)
    g.pop()
    g.solid = true
    if (r.f() < .5) c.surf([1.27, .535, .3])
    c.front?.(1.19, .44, .5, .6)
    frame(g, -.35, 1.55, .34, .26, w)
    g.set(PAPER, [.95, .85, .68], { ...NO, ex: 99 }).slab(-.52, 1.42, .004, -.18, 1.68, .008, 0)
    c.use('bed', [-.2, .6, .8])
  },
  wardrobe(c) { // one door that never stayed shut
    const { g, r } = c
    const w = WOODS[c.who[1] % 4]
    g.set(TIMBER, w.map(v => v * .7), O).slab(-.62, .08, .03, .62, 2, .06, .004)
    g.set(TIMBER, w, O).slab(-.65, 0, .03, -.62, 2.02, .6, .005).slab(.62, 0, .03, .65, 2.02, .6, .005).slab(-.65, .06,
      .03, .65, .1, .6, .005).slab(-.69, 2.02, .01, .69, 2.07, .65, .012)
    g.hit(0, 1, .32, 1.3, 2.06, .6)
    g.solid = false
    for (const s of [-1, 1]) {
      const a = s < 0 ? r.r(.25, 1.5) : r.f() < .3 ? .15 : 0
      const id = c.part([s * .63, .1, .6], 'door', () => {
        g.push().move(s * .63, 0, .6).rotY(s * a)
        g.set(TIMBER, w, O).slab(s < 0 ? 0 : -.62, .1, 0, s < 0 ? .62 : 0, 2, .025, .006).slab(s < 0 ? .08 : -.54, .3,
          .022, s < 0 ? .54 : -.08, 1.85, .034, .006)
        g.set(STEEL, BRASS, NO).blob(s * -.57, 1.05, .045, .016, .016, .016, 8, 0)
        g.pop()
      }, { to: a ? -s * a : s * 1.75, open: a > 0, at: [s * .32, 1.05, .63], name: 'wardrobe' })
      if (!a) c.stash([.3, .11, .42], id)
    }
    g.set(STEEL, [1.5, 1.5, 1.5], NO).cyl([-.62, 1.82, .32], [.62, 1.82, .32], .012, .012, 7)
    for (let i = 0; i < 7; i++) {
      const x = -.52 + i * .13
      const h = r.r(.6, 1.15)
      const t = r.pick([[.5, .3, .2], [.3, .4, .5], [.7, .6, .4], [.85, .82, .74], [.25, .28, .24], [.55, .2, .2]])
      if (r.f() < .25) continue
      garment(g, r, x, 1.82, .32, t, h)
    }
    {
      const t = r.pick([[.16, .09, .05], [.05, .05, .05], [.3, .2, .12]])
      shoe(g, -.43, .1, .36, t, r.r(-.1, .2))
      shoe(g, -.31, .1, .35, t, r.r(-.2, .1))
    }
    g.solid = true
    c.surf([-.1, .11, .4])
    c.use('search', [-.3, 1.4, .4], { what: 'coat' })
    if (r.f() < .4) {
      g.solid = false
      g.set(FABRIC, [.45, .33, .22], O).slab(-.4, 2.07, .1, .25, 2.27, .55, .03)
      g.set(STEEL, BRASS, NO).slab(-.1, 2.15, .55, -.04, 2.2, .56, .002)
      g.solid = true
    }
  },
  dresser(c) { // drawers, a round glass, and what was in the pockets
    const { g, r } = c
    const w = WOODS[c.who[1] % 4]
    g.set(TIMBER, w, O).slab(-.62, .1, .04, .62, .84, .5, .01).slab(-.65, .84, .02, .65, .87, .53, .008)
    for (const x of [-.56, .56]) {
      for (const z of [.09, .45]) g.cyl([x, 0, z], [x, .1, z], .014, .022, 7)
    }
    g.hit(0, .43, .27, 1.26, .87, .5)
    g.solid = false
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        const o = r.f() < .15 ? r.r(.06, .16) : 0
        const x = s * .305
        const y = .13 + i * .235
        const id = c.part([x, y + .1, .5], 'slide', () => {
          g.set(FABRIC, [[.8, .76, .66], [.4, .46, .55], [.62, .3, .24]][i], NO).slab(x - .26, y + .2, .32 + o, x + .26,
            y + .2155, .5 + o, .006)
          g.set(TIMBER, w.map(v => v * .88), O).slab(x - .29, y, .3 + o, x + .29, y + .215, .515 + o, .006)
          g.set(STEEL, BRASS, NO).tube([[x - .05, y + .12, .515 + o], [x - .045, y + .105, .535 + o], [x + .045,
            y + .105, .535 + o], [x + .05, y + .12, .515 + o]], .004, 5)
        }, { mv: [0, 0, o ? -o : .19], open: o > 0, at: [x, y + .11, .53 + o], name: 'drawer' })
        if (!o) c.stash([x + .1, y + .217, .59], id)
      }
    }
    g.set(TIMBER, w, NO).tube(
      Array.from({ length: 33 }, (_, i) => [Math.cos(i * .19635) * .3, 1.35 + Math.sin(i * .19635) * .36, .07]),
      .02,
      6
    )
    c.use('look', [0, 1.4, .08], { what: 'mirror', label: 'The mirror', f: [0, 0, 1], hw: .29 })
    g.set(CERAMIC, [.42, .46, .45], { rust: 0, grow: 0, ex: 6 })
    g.push().move(0, 1.35, .062)
    for (let i = 0; i < 24; i++) {
      const a = i * .2618
      const b = a + .2618
      g.quad([0, 0, 0], [Math.cos(a) * .29, Math.sin(a) * .35, 0], [Math.cos(b) * .29, Math.sin(b) * .35, 0], [0, 0, 0],
        [0, 0, 1], [.5, .5, .5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5, .5 + Math.cos(b) * .5, .5 + Math.sin(b) * .5,
        .5, .5])
    }
    g.set(PAPER, [1, .9, .74], { ...NO, ex: 99 }).slab(.15, -.27, .003, .25, -.14, .005, 0)
    g.pop()
    g.set(FABRIC, [1, .98, .9], NO).slab(-.3, .87, .12, .3, .873, .44, .001)
    g.set(CERAMIC, r.pick([[.35, .5, .6], [.85, .5, .4], [.9, .88, .8]]), NO).lathe(-.42, .87, .25, [[0, 0], [.04, 0], [
      .065,
      .06
    ], [.035, .15], [.045, .19], [.035, .185], [.028, .15], [0, .02]], 16)
    for (let i = 0; i < 3; i++) {
      g.set(LEAF, [.6, .5, .3], NO).leaf([-.42, 1.04, .25], [r.r(-.5, .5), 1.6, r.r(-.3, .5)], r.r(.18, .3), .05, .8, 4,
        .6)
    }
    clutter(c, .1, .875, .3, .7, .2, 4)
    g.solid = true
    c.surf([.4, .875, .35])
  },
  writing(c) { // a small desk, a lamp, and the people who were somewhere else
    const { g, r } = c
    const w = WOODS[c.who[1] % 4]
    const on = c.lampState(.65)
    g.set(TIMBER, w, O).slab(-.7, .72, .04, .7, .755, .62, .008).slab(-.68, .58, .06, .68, .72, .58, .004).slab(-.7,
      .755, .04, .7, .98, .2, .006)
    for (const x of [-.65, .65]) {
      for (const z of [.09, .57]) g.cyl([x, 0, z], [x, .6, z], .014, .024, 8)
    }
    g.hit(0, .38, .33, 1.4, .76, .58)
    g.solid = false
    for (const s of [-1, 1]) pull(c, s * .34, .588, .582, .6, .124, .4, w)
    g.set(RUBBER, [.12, .1, .08], NO)
    for (let i = 0; i < 4; i++) {
      const x = -.51 + i * .34
      g.slab(x - .14, .79, .195, x + .14, .95, .203, 0)
    }
    g.set(PAPER, [1, .93, .78], { ...NO, ex: 1 })
    for (let i = 0; i < 7; i++) {
      const x = -.6 + r.i(0, 3) * .34 + r.r(0, .16)
      g.slab(x, .79, .16, x + .012, .79 + r.r(.08, .14), .215, 0)
    }
    g.push().move(-.08, .757, .42).rotY(r.r(-.2, .2))
    g.slab(-.11, 0, -.15, .11, .003, .15, 0)
    g.set(STEEL, BRASS, NO).cyl([.02, .008, -.03], [.13, .012, .06], .004, .003, 6)
    g.pop()
    g.set(STEEL, [.3, .5, .4], O).cyl([.5, .755, .36], [.5, .775, .36], .075, .07, 18).cyl([.5, .775, .36], [.45, 1.12,
      .3], .008, .008, 7).cyl([.45, 1.12, .3], [.28, 1.2, .4], .007, .007, 7)
    g.lathe(.28, 1.1, .4, [[.1, 0], [.05, .1], [.02, .13], [0, .13]], 18)
    g.set(LAMP, on ? [1, .8, .5] : [.12, .11, .1], { ex: on }).blob(.28, 1.13, .4, .03, .03, .03, 9, 0)
    if (on) c.lamp([.28, 1.05, .42], [1.3, .95, .58], on, 4.5)
    for (let i = 0; i < 5; i++) {
      const x = -.6 + i * .29 + r.r(-.03, .03)
      const y = 1.55 + (i % 2) * .22 + r.r(-.04, .04)
      const W = r.r(.13, .22)
      const h = r.r(.14, .2)
      frame(g, x, y, W, h, r.pick(WOODS), .006)
      g.set(PAPER, r.pick([[.95, .85, .68], [.8, .8, .78], [1, .88, .7]]), { ...NO, ex: 99 }).slab(x - W / 2, y - h / 2,
        .003, x + W / 2, y + h / 2, .006, 0)
      g.set(CERAMIC, [.22, .18, .15], { ...NO, ex: 2 })
      const n = r.i(1, 3)
      for (let j = 0; j < 3; j++) {
        const u = x + (j - (n - 1) / 2) * .045
        if (j < n) {
          g.blob(u, y + .015, .007, .012, .015, .002, 8, 0).blob(u, y - h * .32, .007, .02, h * .2, .002, 8, 0)
        }
      }
    }
    g.solid = true
    PROPS.chair(c, -.05, 1)
    c.surf([-.45, .76, .45])
    c.use('look', [0, 1.55, .05], { what: 'pictures', label: 'Small pictures', f: [0, 0, -1] })
  },
  hobby(c) {
    const n = c.who[0] % HOBBY.length
    const p = HOBBY[n](c)
    c.use('look', p, { what: HOBBY[n].name, label: LABEL[n], f: [0, 0, -1] })
  }
})

const LABEL = ['A painting, half done', 'Moths, pinned', 'A guitar', 'Small boats', 'A home-made radio',
  'A very long scarf', 'A cot', 'Somebody’s plants', 'A painted sky']

// What stands along the walls of cabin `seed`, first to last, or null for a bunk room
// comfort: a crew cabin is oftener bunks and lockers, a family has a bunk for the children too
export const cabinOf = (seed, r, comfort) =>
  comfort === 2
    ? ['single', 'bunk', 'hobby', ...r.shuffle(['wardrobe', 'dresser', 'writing'])]
    : numberOf('beds', seed) % 5 < (comfort === 1 ? 3 : 2)
    ? null
    : ['single', 'hobby', ...r.shuffle(['wardrobe', 'dresser', 'writing'])]
