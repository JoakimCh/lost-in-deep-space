// Rooms where things are put on and taken off. The airlock: suits clamped to the wall by their packs, air in bottles, a
// bench to sit down on.
// The laundry: the ironing board, and a case of clean linen nobody came for.
import { M, curve } from './geo.js'
import { PROPS, gauge } from './props.js'
import { MIDDLE } from './middle.js'
import { alone } from './modern.js'
import { cushion } from './cushion.js'
import { suit, helmet, body } from './shops.js'
import { shoe, garment } from './home.js'
import { text } from './signs.js'
import { towel } from './bedding.js'
import { diceFor } from '../lib/chance.js'

export { towel }
const { STEEL, CERAMIC, RUBBER, FABRIC, LAMP, GRATE, PAPER, TIMBER } = M
const TAU = Math.PI * 2
const C = { rust: .35, grow: .16, ex: 4 }
const K = { rust: 0, grow: .03, ex: 2 }
const N = { rust: .3, grow: .05 }
const NO = { rust: 0, grow: .06 }
const CHROME = [1.35, 1.35, 1.32]
const DARK = [.3, .31, .33]
const LINEN = [[1.5, 1.46, 1.34], [1.5, 1.46, 1.34], [.8, 1, 1.12], [1.15, .72, .58], [.78, .98, .78]]

Object.assign(PROPS, alone({
  suits(c) { // three places. The suit hangs by its pack, breathing air from the wall
    const { g, r } = c
    const on = c.lampState(.7)
    const first = r.i(0, 6) * 3 + 1
    g.solid = false
    g.set(STEEL, DARK, { rust: .55, grow: .1 })
    for (const x of [-1.39, -.46, .46, 1.39]) {
      g.slab(x - .025, 0, .02, x + .025, 2.3, .1, .005)
    }
    g.set(CERAMIC, c.tint2, C).slab(-1.42, 2.14, .02, 1.42, 2.3, .46, .03)
    g.set(RUBBER, [.6, .6, .6], N).slab(-1.42, 0, .02, 1.42, .05, .98, .012)
    g.set(GRATE, [.9, .9, .9], { rust: .6, grow: .1 }).slab(-1.38, .05, .1, 1.38, .066, .94, .002)
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * .925
      const here = r.chance(.75)
      const t = r.pick([[1.25, .5, .12], [1.15, 1.1, .97], [1.15, 1.1, .97]])
      g.set(CERAMIC, [.74, .77, .76], C).slab(x - .41, .3, .03, x + .41, 2.12, .065, .012)
      g.set(STEEL, CHROME, N)
      for (const y of [1.13, 1.44]) {
        g.slab(x - .15, y, .06, x + .15, y + .035, here ? .185 : .24, .006)
      }
      g.set(RUBBER, [.5, .5, .5], N)
      for (const s of [-1, 1]) {
        g.slab(x + s * .13 - .025, 1.08, .06, x + s * .13 + .025, 1.53, here ? .172 : .175, .01)
      }
      g.set(CERAMIC, [.9, .65, .12], K).slab(x + .15, 1.44, .1, x + .24, 1.468, .16, .006)
      text(g, String(first + i), x, 2.22, .462, .11, c.tint2, { ink: c.tint2[0] + c.tint2[1] > 1 ? 0 : 1, pad: 0 })
      g.set(on ? LAMP : CERAMIC, on ? [.85, .93, 1] : [.4, .4, .38], { ...K, ex: on ? 1 : 2 }).slab(x - .3, 2.128, .3,
        x + .3, 2.142, .36, .003)
      const hx = x + .345
      const col = r.pick([[.16, .32, .55], [.7, .3, .08]])
      g.set(STEEL, CHROME, N).cyl([hx, 1.56, .065], [hx, 1.56, .1], .032, .03, 14)
      gauge(c, hx, 1.74, .066)
      g.set(RUBBER, col.map(v => v * 1.6), NO)
      if (here) {
        g.push().move(x, .07, .46).rotY(r.r(-.05, .05))
        suit(g, r, t)
        g.pop()
        g.set(RUBBER, col.map(v => v * 1.6), NO).tube(
          curve([[hx, 1.56, .1], [hx + .01, 1.5, .24], [hx + .045, 1.2, .5], [x + .2, 1.06, .72], [x + .09, 1.2, .675]],
            22),
          .014,
          8
        )
      } else {
        const P = [[hx, 1.56, .1]]
        for (let q = 0; q <= 30; q++) {
          P.push([hx + Math.cos(q * 1.2) * .045 - .01, 1.5 - q * .021, .13 + Math.sin(q * 1.2) * .045])
        }
        g.tube(P, .011, 6)
        if (r.chance(.6)) {
          for (const s of [-1, 1]) {
            shoe(g, x + s * .1, .067, .42, [.8, .78, .72], s * -.1 + r.r(-.1, .1))
          }
        }
      }
    }
    if (on) c.lamp([0, 1.9, .75], [.5, .56, .62], on, 4)
    g.solid = true
    g.hit(0, 1, .36, 2.82, 2, .68)
    c.surf([1.25, .07, .85])
    c.use('search', [0, 1.15, .7], { what: 'suit' })
  },
  bottles(c) { // air, in a rack, behind a chain
    const { g, r } = c
    const t = r.pick([[.78, .8, .78], [.2, .42, .5], [.85, .62, .14]])
    g.solid = false
    g.set(STEEL, DARK, { rust: .55, grow: .1 }).slab(-.88, 0, .02, .88, .06, .4, .006)
    for (const x of [-.86, .86]) g.slab(x - .02, .06, .02, x + .02, 1.25, .07, .004)
    for (const y of [.42, 1.02]) g.slab(-.88, y, .02, .88, y + .05, .06, .004)
    let n = 0
    for (let i = 0; i < 6; i++) {
      const x = -.71 + i * .284
      if (r.chance(.17)) continue
      const z = .205 + r.r(-.008, .008)
      const a = r.r(0, 6)
      const empty = r.chance(.4)
      c.hold?.('gas', x, .74, z, .23, 1.34, .23)
      g.set(CERAMIC, t.map(v => v * r.r(.88, 1.05)), { ...C, rust: .55 }).lathe(x, .06, z, [[0, 0], [.1, 0], [.115,
        .02], [.115, 1.04], [.106, 1.11], [.075, 1.18], [.042, 1.215], [.038, 1.25]], 20)
      g.set(CERAMIC, [.88, .87, .8], C).lathe(x, .06, z, [[.1155, .9], [.1158, .905], [.1158, .985], [.1155, .99]], 20)
      g.set(STEEL, [1.5, 1.1, .55], N).cyl([x, 1.31, z], [x, 1.4, z], .022, .019, 10).cyl([x, 1.36, z], [
        x + Math.sin(a) * .055,
        1.36,
        z + Math.cos(a) * .055
      ], .013, .013, 8)
      g.set(CERAMIC, [.1, .1, .1], K).lathe(x, 1.4, z, [[0, 0], [.042, 0], [.048, .008], [.042, .018], [0, .018]], 12)
      g.set(PAPER, empty ? [.95, .6, .5] : [.75, .95, .75], { rust: 0, grow: 0, ex: 99 }).sheet(2, 1,
        (u, v) => [x - .025 + u * .05, 1.12 + v * .09, z + .1165 + .02 * v * (1 - v)])
      g.set(STEEL, CHROME, N).tube([[x, 1.21, z + .118], [x + .01, 1.27, z + .06], [x, 1.33, z + .02]], .0015, 3)
      n++
    }
    g.set(STEEL, [1, 1, .98], N)
    const P =
      u => [-.86 + 1.72 * u, .92 - .1 * (1 - (2 * u - 1) ** 2), .07 + .29 * Math.min(1, Math.min(u, 1 - u) * 14)]
    for (let i = 0; i < 46; i++) {
      const a = P(i / 46)
      const b = P((i + 1.25) / 46)
      const d = i & 1 ? [0, .009, 0] : [0, 0, .009]
      g.tube([a.map((v, k) => v + d[k]), b.map((v, k) => v + d[k]), b.map((v, k) => v - d[k]), a.map((v, k) =>
        v - d[k]
      ), a.map((v, k) => v + d[k])], .0028, 3)
    }
    g.solid = true
    g.hit(0, .68, .2, 1.76, 1.36, .38)
    c.use('look', [0, 1.1, .45], { what: 'bottles', label: 'Air' })
  },
  ironing(c) { // still set up
    const { g, r } = c
    const cloth = r.pick([[.55, .62, .66], [.72, .6, .42], [.6, .36, .3]])
    const wide = x =>
      .17 *
      (x > .2
        ? Math.sqrt(Math.max(0, 1 - ((x - .2) / .46) ** 2.6))
        : x < -.54
        ? Math.sqrt(Math.max(0, 1 - ((-.54 - x) / .08) ** 2)) * .4 + .6
        : 1)
    const Y = .9
    const Z = .52
    g.solid = false
    const n0 = g.n
    g.set(FABRIC, cloth, { rust: .3, grow: .06 }).sheet(12, 18, (u, v) => {
      const a = u * TAU
      const x = -.618 + 1.274 * (.5 - .5 * Math.cos(v * Math.PI))
      const w = wide(x)
      return [x, Y + Math.sin(a) * .017, Z + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .5 * w]
    })
    g.laid(n0, 3)
    g.set(STEEL, CHROME, N)
    for (const s of [-1, 1]) {
      g.tube([[s * .42, .02, Z - .15], [s * -.34, Y - .02, Z - .05]], .011, 7).tube([[s * .42, .02, Z + .15], [s * -.34,
        Y - .02, Z + .05]], .011, 7).cyl([s * .42, .02, Z - .2], [s * .42, .02, Z + .2], .012, .012, 8)
      g.set(RUBBER, [.2, .2, .2], NO)
      for (const q of [-1, 1]) {
        g.cyl([s * .42, .02, Z + q * .19], [s * .42, .02, Z + q * .225], .018, .018, 9)
      }
      g.set(STEEL, CHROME, N)
    }
    const upright = r.chance(.6)
    const t = r.pick([[.2, .42, .5], [.75, .2, .12], [.85, .8, .68]])
    g.push().move(-.4, Y + .018, Z + .01).rotY(r.r(-.4, .4))
    if (upright) {
      g.move(0, .112, 0).rotX(-1.45)
    } else {
      g.rotY(1.4)
    }
    g.set(STEEL, [1.6, 1.6, 1.58], { rust: .15, grow: 0 })
    body(g, 0, 0, 0, [[0, 0, 0], [0, .056, .11], [.001, .058, .112], [.012, .058, .112], [.013, .04, .09]], 22)
    g.set(CERAMIC, t, K)
    body(g, 0, .012, 0, [[0, .053, .104], [.02, .05, .1], [.045, .034, .08, -.01], [.055, .02, .06, -.015], [.056, 0, 0,
      -.015]], 20)
    g.set(CERAMIC, [.07, .07, .07], K).tube(
      curve([[0, .055, .04], [0, .1, .045], [0, .115, 0], [0, .11, -.06], [0, .05, -.075]], 12),
      .013,
      9
    )
    g.pop()
    g.set(RUBBER, [.8, .78, .7], NO).tube(
      curve([[-.4, Y + .05, Z - .08], [-.5, Y + .1, .28], [-.72, .8, .14], [-.8, .5, .07], [-.8, .42, .03]], 18),
      .0045,
      5
    )
    g.set(CERAMIC, [.85, .85, .8], K).slab(-.85, .37, .02, -.75, .47, .035, .005)
    // what he was in the middle of
    {
      const col = r.pick(LINEN)
      const n1 = g.n
      const ph = r.r(0, 6)
      g.set(FABRIC, col, NO).sheet(16, 18, (u, v) => {
        const x = -.12 + u * .5 + .02 * Math.sin(v * 5 + ph)
        const q = (v - .5) * .86
        const over = Math.max(0, Math.abs(q) - .165)
        const zz = Z - Math.sign(q) * Math.min(Math.abs(q), .165 + .02 * (1 - Math.exp(-over * 20)))
        const y = Y + .022 - over * 1.02
        return [x, y + (over ? 0 : .004 * Math.sin(x * 40 + ph) * Math.sin(q * 30)),
          zz - Math.sign(q) * over * .06 * (1 + Math.sin(x * 26 + ph))]
      })
      g.weave(n1, 1.6, 3)
      g.set(FABRIC, col.map(v => v * .9), NO).sheet(16, 18, (u, v) => {
        const w = 1 - u
        const x = -.12 + w * .5 + .02 * Math.sin(v * 5 + ph)
        const q = (v - .5) * .86
        const over = Math.max(0, Math.abs(q) - .165)
        return [x, Y + .0195 - over * 1.02,
          Z - Math.sign(q) * Math.min(Math.abs(q), .163 + .02 * (1 - Math.exp(-over * 20))) -
          Math.sign(q) * over * .06 * (1 + Math.sin(x * 26 + ph))]
      })
    }
    // broad side out, so they dry flat
    g.set(STEEL, CHROME, N).cyl([-.95, 1.92, .32], [.95, 1.92, .32], .0125, .0125, 9)
    for (const s of [-.9, .9]) g.slab(s - .012, 1.9, .02, s + .012, 1.945, .33, .004)
    for (const x of [-.62, -.06, .52]) {
      if (r.chance(.85)) {
        g.push().move(x + r.r(-.06, .06), 0, .32).rotY(Math.PI / 2 + r.r(-.3, .3))
        garment(g, r, 0, 1.92, 0, r.pick([...LINEN, [.25, .32, .45], [.5, .3, .2]]), r.r(.55, .72))
        g.pop()
      }
    }
    g.push().move(.74, 0, .42)
    g.set(CERAMIC, r.pick([[.8, .78, .7], [.4, .58, .62], [.78, .45, .3]]), C).lathe(0, 0, 0, [[0, 0], [.17, 0], [.18,
      .012], [.215, .3], [.23, .305], [.23, .318], [.208, .318], [.172, .02], [0, .018]], 24)
    for (let i = 0; i < 4; i++) {
      const a = r.r(0, 6)
      const n = g.n
      g.set(FABRIC, r.pick(LINEN), NO).blob(Math.cos(a) * .07, .25 + i * .03, Math.sin(a) * .07, .115, .05, .1, 14, .28)
      g.weave(n, 1.5)
    }
    g.pop()
    g.solid = true
    g.hit(0, .47, Z, 1.26, .94, .36)
    g.hit(.74, .16, .42, .44, .32, .44)
    g.hit(0, 1.6, .32, 1.7, .6, .4)
    c.surf([.45, .925, .55])
    c.use('look', [0, 1.05, .7], { what: 'ironing', label: 'The ironing' })
  },
  linen(c) { // clean, folded, in stacks
    const { g, r } = c
    const t = c.tint2
    g.solid = false
    g.set(CERAMIC, t, C)
    for (const x of [-.9, -.01, .88]) g.slab(x, 0, .02, x + .02, 1.98, .46, .003)
    g.slab(-.9, 1.96, .02, .9, 2, .48, .006).slab(-.9, 0, .06, .9, .08, .44, .003).slab(-.9, .08, .02, .9, 1.96, .035,
      .002)
    const rows = [.1, .52, .9, 1.28, 1.62]
    for (const y of rows) g.slab(-.89, y, .03, .89, y + .02, .455, .003)
    for (const y of rows) {
      for (const s of [-1, 1]) {
        g.set(PAPER, [1, .96, .84], { rust: 0, grow: .04, ex: 99 }).slab(s * .44 - .05, y - .002, .4555, s * .44 + .05,
          y + .022, .457, 0)
        for (const q of [-.21, .21]) {
          if (r.chance(.22)) continue
          const col = r.pick(LINEN)
          const n = r.i(1, y > 1.5 ? 3 : 4)
          for (let i = 0; i < n; i++) {
            towel(g, r, s * .44 + q, y + .02 + i * .062, .25, .37, .33, r.chance(.8) ? col : r.pick(LINEN))
          }
        }
      }
    }
    g.solid = true
    g.hit(0, 1, .24, 1.8, 2, .46)
    c.use('look', [0, 1.2, .5], { what: 'towels', label: 'Clean linen' })
  }
}))

MIDDLE.suitroom = (k, A) => { // a bench to pull boots on from, and helmets on their rings
  const { c, g } = k
  const a = Math.min(A, 2.2)
  const r = diceFor('airlock', c.seed)
  g.own(r)
  const t = r.pick([[.16, .18, .2], [.5, .2, .1], [.2, .32, .34]])
  const n = 3
  for (let i = 0; i < n; i++) {
    g.push().move(-a + (i + .5) * a * 2 / n, .4, 0)
    g.set(CERAMIC, t, C)
    cushion(g, r, a * 2 / n - .03, .08, .46, { crown: .015, sag: .014, nu: 14, nv: 10, split: .12, piping: t.map(v =>
      v * .5
    ) })
    g.pop()
  }
  g.set(STEEL, DARK, { rust: .4, grow: .08 }).slab(-a, .36, -.2, a, .4, .2, .006)
  for (const x of [-a + .2, 0, a - .2]) {
    g.slab(x - .03, .03, -.03, x + .03, .36, .03, .004).slab(x - .035, 0, -.24, x + .035, .03, .24, .006)
    for (const z of [-.19, .19]) {
      g.set(STEEL, CHROME, N).cyl([x, .03, z], [x, .04, z], .012, .012, 6).set(STEEL, DARK, { rust: .4, grow: .08 })
    }
  }
  g.set(STEEL, CHROME, N)
  for (const z of [-.1, 0, .1]) g.cyl([-a + .2, .16, z], [a - .2, .16, z], .008, .008, 7)
  for (let i = 0; i < 4; i++) {
    if (r.chance(.7)) {
      const x = -a + .45 + i * (a * 2 - .9) / 3
      if (Math.abs(x) < .16) continue
      for (const s of [-1, 1]) {
        shoe(g, x + s * .07, .168, r.r(-.02, .02), r.pick([[.22, .2, .18], [.8, .78, .72]]), r.r(-.12, .12))
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = (i ? 1 : -1) * r.r(.5, a - .4)
    const z = r.r(-.05, .05)
    g.set(STEEL, CHROME, N).lathe(x, .485, z, [[.15, 0], [.155, .01], [.145, .025], [.12, .025], [.12, 0]], 24)
    g.push().move(x, .505 - 1.5, z).rotY(r.r(-.7, .7) + (i ? 0 : Math.PI))
    helmet(g)
    g.pop()
  }
  {
    const x = r.r(-.25, .25)
    g.push().move(x, .49, 0).rotY(r.r(-.5, .5))
    g.set(TIMBER, [.75, .5, .3], NO).slab(-.11, 0, -.15, .11, .006, .15, .002)
    g.set(PAPER, [1, .97, .88], { rust: 0, grow: 0, ex: r.i(0, 7) % 3 }).slab(-.095, .006, -.125, .095, .0072, .13, 0)
    g.set(STEEL, CHROME, N).slab(-.04, .006, -.147, .04, .014, -.12, .002)
    g.pop()
  }
  g.back()
  g.hit(0, .25, 0, a * 2, .5, .46)
  c.surf([a * .2, .5, .05])
}
