// Shower cubicles, and the corner in a galley where two could sit down with what they had cooked.
import { M, curve, plank } from './geo.js'
import { cushion } from './cushion.js'
import { PROPS, drape, towel as hung } from './props.js'
import { alone } from './modern.js'
import { MIDDLE } from './middle.js'
import { towel } from './lock.js'
import { shoe } from './home.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TILE, RUBBER, TIMBER, LAMP, GLOW, FABRIC } = M
const TAU = Math.PI * 2
const C = { rust: .3, grow: .2, ex: 4 }
const K = { rust: 0, grow: .03, ex: 2 }
const N = { rust: .25, grow: .05 }
const CHROME = [1.45, 1.45, 1.42]

Object.assign(PROPS, alone({
  // two cubicles side by side: a tray to stand in, a rose overhead, one on a hose, and a curtain
  stall(c) {
    const { g, r } = c
    const t = r.pick([[.8, .86, .84], [.62, .76, .72], [.86, .8, .66], [.66, .74, .82]])
    const cloth = r.pick([[.8, .82, .74], [.85, .72, .5], [.42, .6, .62], [.8, .5, .42]])
    g.solid = false
    for (const x of [-.64, .64]) {
      const w = .59
      g.set(TILE, [.95, .97, .95], { rust: 0, grow: .2 }).quad([x - w, .12, .021], [x + w, .12, .021], [x + w, 2.1,
        .021], [x - w, 2.1, .021], [0, 0, 1], [0, 0, w * 2, 0, w * 2, 2, 0, 2])
      g.set(CERAMIC, [.9, .91, .87], C).slab(x - w, 0, .02, x + w, .045, 1, .012).slab(x - w, .04, .94, x + w, .13,
        1.01, .025).slab(x - w, .04, .02, x - w + .05, .13, .96, .015).slab(x + w - .05, .04, .02, x + w, .13, .96,
          .015).slab(x - w, .04, .02, x + w, .13, .07, .015)
      g.set(STEEL, [1.1, 1.1, 1.08], { rust: .5, grow: 0 }).cyl([x, .045, .5], [x, .05, .5], .06, .06, 18)
      g.set(CERAMIC, [.03, .03, .03], K)
      for (let i = 0; i < 6; i++) {
        g.cyl([x + Math.cos(i * TAU / 6) * .034, .05, .5 + Math.sin(i * TAU / 6) * .034], [
          x + Math.cos(i * TAU / 6) * .034,
          .0508,
          .5 + Math.sin(i * TAU / 6) * .034
        ], .009, .009, 7)
      }
      // where it dripped for years
      g.set(CERAMIC, [.35, .24, .12], { rust: 0, grow: .1, ex: 2 }).slab(x - .012, .75, .0212, x + .02, .95, .0216, 0)
      g.set(STEEL, CHROME, N).slab(x - .15, .97, .03, x + .15, 1.02, .085, .02)
      for (const s of [-1, 1]) {
        g.cyl([x + s * .15, .995, .058], [x + s * .2, .995, .058], .026, .024, 14)
        for (let i = 0; i < 3; i++) {
          const a = i * TAU / 3 + s
          g.cyl([x + s * .18, .995, .058], [x + s * .18, .995 + Math.cos(a) * .042, .058 + Math.sin(a) * .042], .007,
            .009, 6)
        }
        g.set(CERAMIC, s < 0 ? [.75, .1, .06] : [.1, .25, .7], K).cyl([x + s * .2, .995, .058], [x + s * .202, .995,
          .058], .012, .012, 10).set(STEEL, CHROME, N)
      }
      g.tube([[x, 1.02, .058], [x, 1.7, .058], [x, 2.06, .058], [x, 2.11, .085], [x, 2.13, .14], [x, 2.13, .4], [x, 2.1,
        .43]], .011, 8)
      for (const y of [1.3, 1.95]) g.slab(x - .02, y, .02, x + .02, y + .025, .07, .005)
      g.lathe(x, 2.03, .43, [[0, 0], [.095, 0], [.1, .008], [.09, .018], [.03, .035], [.018, .08], [0, .08]], 22)
      g.set(CERAMIC, [.12, .12, .12], K).cyl([x, 2.029, .43], [x, 2.031, .43], .084, .084, 20)
      {
        const s = r.chance(.5) ? 1 : -1
        const hung = r.chance(.75)
        const hx = x + s * .025
        const y = hung ? 1.52 : .42
        const z = hung ? .16 : .13
        const P = [[x, .97, .06]]
        for (let i = 1; i <= 9; i++) {
          const q = i / 9
          P.push([x + s * (Math.sin(q * 3.1) * .17 + q * .03),
            .97 + (y - .97) * q - Math.sin(q * 3.1) * (hung ? .42 : .12), .07 + (z - .07) * q])
        }
        g.set(STEEL, [1, 1, .98], N).tube(P, .0065, 6)
        g.push().move(P[9][0], P[9][1], P[9][2]).rotX(hung ? .5 : 2.7)
        g.set(CERAMIC, [.85, .86, .84], C).cyl([0, 0, 0], [0, .16, 0], .011, .014, 9).lathe(0, .16, 0, [[.014, 0], [.02,
          .02], [.042, .035], [.042, .048], [0, .05]], 14)
        g.pop()
        if (hung) g.set(STEEL, CHROME, N).slab(hx - .02, 1.5, .05, hx + .02, 1.54, .15, .008)
      }
      {
        const u = x + (r.chance(.5) ? 1 : -1) * .36
        const y = 1.24
        g.set(STEEL, CHROME, N)
        for (const z of [.03, .13]) g.cyl([u - .12, y, z], [u + .12, y, z], .004, .004, 6)
        for (let i = 0; i < 7; i++) {
          g.cyl([u - .12 + i * .04, y, .03], [u - .12 + i * .04, y, .13], .003, .003, 5)
        }
        g.cyl([u - .12, y + .05, .13], [u + .12, y + .05, .13], .004, .004, 6)
        for (let i = 0; i < 3; i++) {
          if (r.chance(.65)) {
            const v = u - .07 + i * .07
            const h = r.r(.1, .17)
            g.set(CERAMIC, r.pick([[.8, .72, .3], [.35, .55, .5], [.85, .84, .78], [.6, .25, .2], [.25, .35, .55]]), K)
              .lathe(v, y + .004, .08, [[0, 0], [.024, 0], [.026, .01], [.026, h * .7], [.012, h * .84], [.013, h], [0,
                h]], 12)
          }
        }
        if (r.chance(.5)) {
          g.set(CERAMIC, [.85, .78, .6], K).slab(u - .035, .131, .955, u + .035, .15, 1, .009)
        }
      }
      const m = r.f()
      const x0 = x - w + .02
      const long = w * 2 - .04
      const d = m < .12 ? 0 : m < .4 ? .3 : m < .7 ? .62 : .97
      const right = r.chance(.4)
      if (d) {
        drape(g, right ? x0 + long * (1 - d) : x0, right ? x0 + long : x0 + long * d, 1.99, .09, 1.02, r, cloth,
          r.chance(.2))
      }
    }
    for (const x of [-1.26, 0, 1.26]) {
      g.set(CERAMIC, t, C).slab(x - .015, .16, .02, x + .015, 2.02, 1.02, .006)
      g.set(STEEL, CHROME, N).slab(x - .021, .13, 1.012, x + .021, 2.04, 1.036, .006).slab(x - .021, 2.02, .02,
        x + .021, 2.045, 1.03, .004).cyl([x, 0, 1.02], [x, .13, 1.02], .013, .016, 9).slab(x - .02, .13, .02, x + .02,
          .16, 1.03, .003)
    }
    g.set(STEEL, CHROME, N).cyl([-1.26, 2.03, 1.024], [1.26, 2.03, 1.024], .0125, .0125, 10)
    g.solid = true
    for (const x of [-1.26, 0, 1.26]) g.hit(x, 1, .53, .06, 2, 1.03)
    for (const x of [-.64, .64]) {
      c.use('shower', [x, 1.05, .14], { rose: g.pt([x, 2.02, .43]) })
    }
  },
  nook(c) { // a table for two let into the wall, benches with lids, a lamp
    const { g, r } = c
    const on = c.lampState(.75)
    const wood = r.pick([[.95, .6, .34], [.75, .42, .22], [1.05, .78, .5]])
    const cloth = r.pick([[.55, .16, .1], [.16, .34, .32], [.62, .44, .16], [.24, .3, .42]])
    const W = { rust: 0, grow: .05 }
    g.solid = false
    g.set(TIMBER, wood, W).slab(-.33, .715, .02, .33, .75, .98, .012)
    g.set(STEEL, CHROME, N).slab(-.335, .718, .978, .335, .747, .986, .003).cyl([0, .03, .8], [0, .715, .8], .028, .028,
      14).lathe(0, 0, .8, [[.17, 0], [.17, .008], [.04, .03], [0, .03]], 22).slab(-.3, .69, .02, .3, .715, .06, .003)
    for (const s of [-1, 1]) {
      g.push().move(s * .72, 0, .5)
      g.set(TIMBER, wood.map(v => v * .8), W).slab(-.215, .07, -.47, .215, .4, .46, .008).slab(s * .225 - .016, .02,
        -.47, s * .225 + .016, 1.04, .47, .01)
      g.set(CERAMIC, [.06, .06, .06], K).slab(-.19, 0, -.45, .19, .07, .42, 0)
      g.set(STEEL, CHROME, N).slab(-.05, .3, .46, .05, .315, .475, .004)
      g.push().move(0, .4, 0)
      g.set(M.FABRIC, cloth, { rust: 0, grow: .05 })
      cushion(g, r, .43, .1, .92, { crown: .02, sag: .025, nu: 10, nv: 14, split: .12, piping: cloth.map(v => v * .5) })
      g.pop()
      g.push().move(s * .205, .77, 0).rotZ(s * 1.5708)
      g.set(M.FABRIC, cloth, { rust: 0, grow: .05 })
      cushion(g, r, .46, .075, .9, { crown: .015, sag: .012, nu: 10, nv: 14, split: .06, piping: cloth.map(v =>
        v * .5
      ) })
      g.pop()
      g.pop()
      g.hit(s * .72, .25, .5, .46, .5, .94)
      g.hit(s * .945, .52, .5, .035, 1.04, .94)
    }
    g.hit(0, .73, .5, .66, .05, .96)
    g.hit(0, .36, .8, .1, .72, .1)
    g.set(STEEL, [.5, .42, .28], { rust: .2, grow: 0 }).cyl([0, 1.5, .02], [0, 1.5, .035], .045, .045, 16).tube([[0,
      1.5, .035], [0, 1.52, .12], [0, 1.6, .2], [0, 1.6, .29], [0, 1.55, .33]], .008, 7)
    g.set(CERAMIC, r.pick([[.75, .7, .55], [.2, .34, .28], [.6, .2, .12]]), C).lathe(0, 1.4, .33, [[.13, 0], [.125,
      .012], [.06, .11], [.03, .15], [0, .155]], 22)
    g.set(CERAMIC, [.9, .88, .8], C).lathe(0, 1.4, .33, [[0, .13], [.05, .105], [.12, .008], [.128, .001]], 20)
    g.set(on ? LAMP : CERAMIC, on ? [1, .7, .4] : [.4, .38, .33], { rust: 0, grow: 0, ex: on ? 1 : 2 }).blob(0, 1.445,
      .33, .028, .034, .028, 12, 0)
    if (on) c.lamp([0, 1.3, .5], [.95, .6, .3], on, 5)
    const cup = (x, z, t) => {
      const a = r.r(0, 6)
      g.set(CERAMIC, t, K).lathe(x, .75, z, [[0, 0], [.028, 0], [.037, .02], [.04, .08], [.036, .08], [.033, .025], [0,
        .02]], 16).tube(Array.from({ length: 6 }, (_, i) => {
          const q = i / 5 * 3.1416
          return [x + Math.cos(a) * (.037 + Math.sin(q) * .026), .765 + i * .01,
            z + Math.sin(a) * (.037 + Math.sin(q) * .026)]
        }), .0045, 6)
      g.set(GLOW, [.03, .015, .006], K).cyl([x, .77, z], [x, .777, z], .034, .035, 14)
    }
    const T = r.pick([[.85, .82, .72], [.3, .45, .5], [.72, .42, .2]])
    cup(-.2, .5, T)
    if (r.chance(.7)) cup(.19, .66, T)
    for (const x of [-.035, .035]) {
      g.set(CERAMIC, [.88, .86, .78], K).lathe(x, .75, .14, [[0, 0], [.02, 0], [.021, .04], [.013, .055], [0, .06]], 12)
    }
    g.set(CERAMIC, [.86, .85, .8], K).lathe(.17, .75, .4, [[0, 0], [.055, 0], [.1, .016], [.098, .019], [.055, .005], [
      0,
      .005
    ]], 24)
    g.set(STEEL, CHROME, N).slab(.12, .764, .33, .135, .7665, .52, .001)
    g.solid = true
    const q = r.chance(.5) ? 1 : -1
    c.surf([-.1, .755, .75])
    c.use('seat', [q * .68, .62, .55], { what: 'nook', f: [-q, 0, 0] })
  }
}))

// where one changes: a double bench round a row of numbered pegs, shoes below, dry things on the shelf on top
MIDDLE.shower = (k, A) => {
  const { c, g } = k
  const a = Math.min(A, 2.4)
  const r = diceFor('shower', c.seed)
  g.own(r)
  const W = [1.5, 1.14, .76]
  const O = { rust: .1, grow: .12 }
  const F = { rust: 0, grow: .06 }
  const n = a > 1.7 ? 3 : 2
  const DRY = [[1.5, 1.46, 1.34], [.62, .85, .92], [1.1, .62, .48], [.72, .9, .72], [1.2, .95, .5]]
  const paint = r.pick([[.34, .46, .48], [.72, .7, .62], [.5, .32, .26]])
  for (let i = 0; i < n; i++) {
    const x = -a + .18 + i * (a * 2 - .36) / (n - 1)
    g.set(CERAMIC, paint, { ...C, rust: .5, grow: .12 }).tube(
      curve([[x, .01, -.33], [x, .3, -.315], [x, .395, -.29], [x, .418, -.22], [x, .42, 0], [x, .418, .22], [x, .395,
        .29], [x, .3, .315], [x, .01, .33]], 20),
      .016,
      8
    ).cyl([x, .42, 0], [x, 1.79, 0], .016, .016, 10).cyl([x, .15, -.32], [x, .15, .32], .009, .009, 7).cyl([x, 1.78,
      -.17], [x, 1.78, .17], .011, .011, 7)
    g.set(RUBBER, [.22, .22, .22], F)
    for (const z of [-.33, .33]) g.cyl([x, 0, z], [x, .03, z], .023, .021, 10)
  }
  // the seat
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      g.set(TIMBER, plank(r, W, .82, 1.1), O).slab(-a, .434, s * (.1 + i * .092) - .042, a, .458,
        s * (.1 + i * .092) + .042, .006)
    }
  }
  g.set(STEEL, CHROME, N)
  for (const z of [-.29, -.19, -.09, .09, .19, .29]) {
    g.cyl([-a + .1, .165, z], [a - .1, .165, z], .006, .006, 6)
  }
  for (const z of [-.14, -.05, .05, .14]) {
    g.set(TIMBER, plank(r, W, .82, 1.1), O).slab(-a, 1.79, z - .034, a, 1.808, z + .034, .004)
  }
  g.set(TIMBER, plank(r, W, .8, .95), O).slab(-a, 1.5, -.013, a, 1.62, .013, .005)
  const pegs = Math.floor((a * 2 - .3) / .42)
  const at = i => (i - (pegs - 1) / 2) * .42
  for (const s of [-1, 1]) {
    for (let i = 0; i < pegs; i++) {
      const x = at(i) * s
      g.push().rotY(s > 0 ? 0 : Math.PI)
      g.set(STEEL, CHROME, N).slab(x - .012, 1.515, .013, x + .012, 1.575, .018, .002).tube(
        curve([[x, 1.555, .015], [x, 1.55, .06], [x, 1.58, .085], [x, 1.6, .088]], 8),
        .0055,
        6
      ).tube(curve([[x, 1.53, .015], [x, 1.505, .035], [x, 1.51, .055], [x, 1.53, .058]], 7), .005, 6).blob(x, 1.603,
        .088, .009, .009, .009, 8, 0)
      text(g, String(i + 1 + (s > 0 ? 0 : pegs)), x + .055, 1.56, .0142, .045, [.88, .86, .78], { ink: 1, pad: .012 })
      g.pop()
      if (r.chance(.32)) {
        hung(g, x * s, 1.55, s * .035, s, diceFor('towel', c.seed, i * 2 + (s > 0 ? 1 : 0)),
          r.pick([[.85, .8, .68], [.4, .5, .55], [.7, .35, .25]]))
      }
    }
  }
  // rolled, one end to each side
  for (let i = r.i(2, 4), x = -a + r.r(.25, .6); i-- && x < a - .3; x += r.r(.35, .95)) {
    const R = r.r(.05, .062)
    const t = r.pick(DRY)
    const q = r.r(-.1, .1)
    g.push().move(x, 1.808 + R, q * .3).rotY(Math.PI / 2 + q * 2)
    const m = g.n
    g.set(FABRIC, t, F).sheet(18, 3, (u, v) => {
      const w = u * TAU
      return [-.17 + v * .34, Math.sin(w) * R * (1 + .03 * Math.sin(w * 3)), Math.cos(w) * R]
    })
    g.weave(m, .35 * 3, 1)
    for (const s of [-1, 1]) {
      const e = g.n
      g.sheet(18, 5, (u, v) => {
        const w = -s * u * TAU
        const q = R * (1 - v)
        return [s * (.17 - .012 * (Math.sin(v * 15.7 + w * .5) * .5 + .5) * (v < .98 ? 1 : 0)), Math.sin(w) * q,
          Math.cos(w) * q]
      })
      g.weave(e, .8, .3)
    }
    g.pop()
  }
  // folded, with the shoes under it
  const pile = (x, s) => {
    const N = r.i(2, 4)
    g.push().move(x, .458, s * .19).rotY((s > 0 ? 0 : Math.PI) + r.r(-.15, .15))
    for (let i = 0; i < N; i++) {
      towel(g, r, 0, i * .06, 0, .27 - i * .012, .22,
        r.pick([[.42, .5, .68], [.9, .85, .7], [.5, .38, .3], [.6, .3, .26], [.4, .48, .36]]))
    }
    g.pop()
    const t = r.pick([[.24, .2, .17], [.62, .56, .46], [.3, .36, .42]])
    for (const q of [-1, 1]) {
      shoe(g, x + q * .065, .172, s * .2, t, (s > 0 ? 0 : Math.PI) + q * r.r(-.05, .12))
    }
  }
  const p = r.r(-a + .5, -.3)
  const side = r.chance(.5) ? 1 : -1
  pile(p, side)
  if (r.chance(.6)) pile(r.r(.3, a - .5), -side)
  // shampoo, and soap in its dish
  {
    const x = r.r(.1, a - .3)
    const z = side * .17
    g.set(CERAMIC, r.pick([[.85, .5, .3], [.4, .62, .6], [.9, .82, .5]]), K).lathe(x, .458, z, [[0, 0], [.028, 0], [
      .031,
      .006
    ], [.031, .12], [.024, .138], [.012, .143], [.012, .15]], 16)
    g.set(CERAMIC, [.92, .92, .88], K).lathe(x, .606, z, [[0, 0], [.015, 0], [.015, .022], [0, .024]], 12).slab(x + .06,
      .458, z - .035, x + .16, .47, z + .035, .005)
    g.set(CERAMIC, [1.05, .9, .72], K).blob(x + .11, .478, z, .036, .012, .023, 12, .04)
  }
  g.back()
  g.hit(0, .235, 0, a * 2, .47, .68)
  g.hit(0, 1.65, 0, a * 2, .34, .36)
  c.surf([a * .5, .46, -side * .2])
  c.use('look', [p, .55, side * .3], { what: 'changing', label: "Somebody's clothes" })
  c.use('towel', [0, 1.84, 0])
}
