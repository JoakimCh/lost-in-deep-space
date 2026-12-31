// Things along the walls of lounges and sickbays that give the room a reason, and what can stand in the middle of them.
// Wall pieces: origin at the wall,
// z out into the room. Middle pieces: origin at the centre of the floor.
import { blanket } from './bedding.js'
import { M, curve } from './geo.js'
import { cushion } from './cushion.js'
import { PROPS, screen, clutter } from './props.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, FABRIC, LAMP, CERAMIC, PAPER, TIMBER, GLOW } = M
const NO = { rust: 0, grow: 0 }
const O = { rust: .3, grow: .2 }
const WALNUT = [.62, .36, .2]
const BRASS = [2, 1.5, .62]

const PIECES = {
  piano(c) { // an upright. It can be played, after a fashion
    const { g, r } = c
    const w = r.pick([WALNUT, [.32, .2, .14], [.85, .6, .36]])
    const o = { rust: 0, grow: .2 }
    g.set(TIMBER, w, o).slab(-.76, .1, .06, .76, 1.27, .42, .01).slab(-.8, 1.27, .04, .8, 1.31, .46, .008).slab(-.76,
      .6, .4, .76, .7, .76, .012).slab(-.76, 0, .06, -.7, .72, .74, .008).slab(.7, 0, .06, .76, .72, .74, .008)
    g.hit(0, .65, .4, 1.6, 1.3, .7)
    g.solid = false
    g.set(TIMBER, w.map(v => v * .7), o).slab(-.68, .16, .42, .68, .56, .428, .003).slab(-.6, .8, .42, -.06, 1.18, .428,
      .004).slab(.06, .8, .42, .6, 1.18, .428, .004).slab(-.7, .7, .42, .7, .78, .5, .006)
    g.push().move(0, .84, .44).rotX(-.22).slab(-.3, 0, 0, .3, .02, .05, .003).slab(-.3, 0, 0, .3, .24, .008, .002)
    g.set(PAPER, [1, .96, .84], { ...NO, ex: 1 })
    for (const x of [-.12, .1]) g.slab(x - .1, .02, .01, x + .1, .3, .012, 0)
    g.pop()
    const low = r.i(3, 30)
    g.set(CERAMIC, [1.05, 1, .86], { ...NO, ex: 2 })
    for (let i = 0; i < 36; i++) {
      const d = i === low ? .012 : 0
      g.slab(-.665 + i * .037, .7 - d, .52, -.63 + i * .037, .724 - d, .74, .002)
    }
    g.set(CERAMIC, [.05, .05, .05], NO)
    for (let i = 0; i < 35; i++) {
      if (![2, 6].includes(i % 7)) {
        g.slab(-.64 + i * .037, .72, .52, -.62 + i * .037, .738, .65, .002)
      }
    }
    g.set(STEEL, BRASS, NO)
    for (const x of [-.07, .03]) g.slab(x, .05, .4, x + .04, .064, .54, .004)
    for (const s of [-.62, .62]) {
      g.cyl([s, 1, .42], [s, 1, .5], .009, .009, 7).lathe(s, .995, .5, [[0, 0], [.035, .005], [.036, .012], [.013,
        .014], [.013, .04], [0, .04]], 12)
      g.set(CERAMIC, [1.1, 1.02, .82], NO).cyl([s, 1.03, .5], [s, 1.03 + r.r(.02, .1), .5], .009, .009, 8)
      g.set(STEEL, BRASS, NO)
    }
    g.solid = true
    g.push().move(r.r(-.12, .12), 0, 1.18).rotY(r.r(-.25, .25))
    g.set(TIMBER, w, o).slab(-.32, .42, -.17, .32, .46, .17, .008)
    for (const x of [-.28, .28]) {
      for (const z of [-.13, .13]) g.slab(x - .018, 0, z - .018, x + .018, .42, z + .018, .004)
    }
    g.set(FABRIC, [.45, .16, .12], O).push().move(0, .455, 0)
    cushion(g, r, .63, .07, .33, { sag: .022, crown: .012, piping: [.6, .45, .2] })
    g.pop()
    g.hit(0, .26, 0, .62, .52, .34)
    g.pop()
    c.surf([.5, 1.315, .25])
    c.use('piano', [0, .85, .72], { f: [0, 0, -1] })
  },
  bar(c) { // a cocktail cabinet, doors open, somebody's collection
    const { g, r } = c
    const a = .75
    const s = c.lampState(.8)
    g.set(TIMBER, WALNUT, O).slab(-a, .12, .03, a, .86, .48, .01).slab(-a - .02, .86, .02, a + .02, .9, .52, .01).slab(
      -a,
      .9,
      .03,
      -a + .025,
      1.62,
      .42,
      .004
    ).slab(a - .025, .9, .03, a, 1.62, .42, .004).slab(-a, 1.6, .03, a, 1.64, .44, .008)
    for (const x of [-.68, .68]) {
      for (const z of [.08, .42]) g.cyl([x, 0, z], [x, .13, z], .014, .024, 8)
    }
    g.hit(0, .8, .25, 1.55, 1.6, .5)
    g.solid = false
    for (const x of [-a, 0]) g.slab(x + .02, .16, .48, x + a - .02, .82, .495, .004)
    g.set(STEEL, BRASS, NO)
    for (const x of [-.04, .04]) g.cyl([x, .5, .5], [x, .5, .525], .013, .016, 9)
    g.set(CERAMIC, [.34, .37, .36], NO).slab(-a + .03, .91, .035, a - .03, 1.59, .04, 0)
    g.set(CERAMIC, [.8, .85, .85], NO).slab(-a + .03, 1.24, .05, a - .03, 1.248, .2, .001)
    for (const q of [-1, 1]) {
      g.push().move(q * a, .9, .42).rotY(q * r.r(-.7, -.2))
      g.set(TIMBER, WALNUT, O).slab(q < 0 ? -.36 : 0, 0, -.01, q < 0 ? 0 : .36, .7, .012, .004)
      g.pop()
    }
    for (const [y, z, n] of [[.9, .16, 7], [1.248, .12, 6]]) {
      for (let i = 0; i < n; i++) {
        const x = -.6 + i * 1.2 / (n - 1) + r.r(-.03, .03)
        const h = r.r(.2, .29)
        const R = r.r(.032, .045)
        const t = r.pick([[.5, .22, .06], [.12, .3, .12], [.9, .85, .7], [.7, .4, .1], [.2, .12, .08], [.16, .24, .4]])
        if (r.f() < .14) continue
        g.set(CERAMIC, t, NO).lathe(x, y, z, [[0, 0], [R, 0], [R, h * .58], [R * .35, h * .72], [R * .33, h], [0, h]],
          12)
        g.set(PAPER, [1, .92, .72], { ...NO, ex: 99 }).lathe(x, y + h * .16, z, [[R + .001, 0], [R + .001, h * .3]], 12)
      }
    }
    g.set(CERAMIC, [.75, .8, .8], NO)
    for (let i = 0; i < 4; i++) {
      g.lathe(-.2 + i * .13, .9, .38, [[0, .006], [.027, 0], [.033, .085], [.03, .085], [.025, .012], [0, .012]], 12)
    }
    g.set(LAMP, s ? [1, .68, .34] : [.1, .09, .08], { ex: s }).cyl([-.6, 1.585, .12], [.6, 1.585, .12], .009, .009, 6)
    if (s) { c.lamp([0, 1.45, .4], [1.4, .85, .42], s, 4.5) }
    g.solid = true
    c.surf([.45, .905, .4])
    c.surf([-.5, 1.645, .22])
    c.use('look', [0, 1.15, .4], { what: 'bar', label: 'A cabinet of bottles', f: [0, 0, -1] })
  },
  telly(c) { // the good set, on legs, with its ears up
    const { g, r } = c
    const on = r.chance(.5)
    const y = .92
    const a = .68
    g.set(TIMBER, WALNUT, O).slab(-a, .5, .05, a, .56, .5, .008).slab(-a, 1.26, .05, a, 1.32, .5, .008).slab(-a, .5,
      .05, -a + .05, 1.32, .5, .008).slab(a - .05, .5, .05, a, 1.32, .5, .008).slab(-a, .5, .05, a, 1.32, .09, .006)
    for (const x of [-.58, .58]) {
      for (const z of [.12, .43]) g.cyl([x * 1.06, 0, z], [x, .5, z], .013, .024, 8)
    }
    g.hit(0, .66, .28, 1.4, 1.32, .5)
    g.solid = false
    screen(c, -.17, y, .47, .8, .6, on, 0, c.r.i(1, 15), 0)
    g.set(PANEL, [.75, .68, .5], O).slab(.33, .57, .4, .63, 1.25, .48, .006)
    g.set(STEEL, BRASS, NO)
    for (const q of [1.13, .97]) g.cyl([.48, q, .48], [.48, q, .52], .045, .04, 18)
    g.set(RUBBER, [.6, .6, .6], NO)
    for (let i = 0; i < 7; i++) {
      g.slab(.37, .62 + i * .032, .48, .59, .632 + i * .032, .484, .001)
    }
    g.set(STEEL, [1.6, 1.6, 1.6], NO)
    for (const q of [-1, 1]) {
      g.cyl([.1, 1.34, .26], [.1 + q * r.r(.25, .4), 1.34 + r.r(.35, .5), .22], .005, .003, 5)
    }
    g.set(RUBBER, [.7, .7, .7], NO).lathe(.1, 1.32, .26, [[.07, 0], [.05, .035], [0, .045]], 14)
    if (on) c.lamp([-.17, y, .95], [.3, .8, .5], 1, 4)
    g.solid = true
    c.surf([-.45, 1.325, .28])
    c.use('look', [-.17, y, .5], { what: on ? 'tellyon' : 'telly', label: 'Television', f: [0, 0, -1] })
  },
  xray(c) { // light boxes with the last films still clipped to them, over a narrow desk
    const { g, r } = c
    const on = c.lampState(.85)
    g.set(PANEL, [.9, .92, .88], O).slab(-1.05, 1.15, .01, 1.05, 1.85, .09, .012)
    g.solid = false
    for (let i = 0; i < 3; i++) {
      const x = -.68 + i * .68
      g.set(LAMP, on ? [.5, .6, .66] : [.3, .33, .33], { ex: on, ...NO }).slab(x - .31, 1.2, .09, x + .31, 1.8, .094, 0)
      if (r.f() < .15) continue
      g.set(RUBBER, [.35, .4, .5], NO).slab(x - .24, 1.23, .096, x + .24, 1.79, .099, 0)
      g.set(GLOW, on ? [.3, .38, .42] : [.05, .06, .065], { ex: 1, ...NO })
      const k = r.i(0, 2)
      const P = (p, t) => g.tube(p.map(([a, b]) => [x + a, 1.5 + b, .101]), t, 4)
      if (k === 0) {
        P([[0, .24], [.008, .1], [-.006, -.05], [0, -.24]], .014)
        for (let j = 0; j < 7; j++) {
          for (const s of [-1, 1]) {
            const y = .19 - j * .055
            const w = .1 + Math.sin((j + 1) * .42) * .07
            P(curve([[s * .012, y], [s * w * .8, y + .025], [s * w, y - .03], [s * w * .55, y - .075]], 8), .0055)
          }
        }
      } else if (k === 1) {
        for (let j = 0; j < 5; j++) {
          const a = (j - 2) * .24 + (j ? 0 : -.25)
          const l = [.13, .2, .22, .2, .16][j]
          for (let q = 0; q < 3; q++) {
            const u = .04 + q * l * .38
            const v = u + l * .33
            P([[Math.sin(a) * u, -.06 + Math.cos(a) * u], [Math.sin(a) * v, -.06 + Math.cos(a) * v]], .011 - q * .002)
          }
        }
        for (const s of [-.028, .028]) P([[s, -.09], [s * .9, -.25]], .011)
      } else {
        P(curve(Array.from({ length: 13 }, (_, j) => {
          const a = j / 12 * 6.283
          return [Math.sin(a) * .13, .06 + Math.cos(a) * .15]
        }), 24), .012)
        for (const s of [-.05, .05]) {
          P(curve(Array.from({ length: 9 }, (_, j) => {
            const a = j / 8 * 6.283
            return [s + Math.sin(a) * .03, .03 + Math.cos(a) * .028]
          }), 14), .007)
        }
        P([[-.07, -.13], [-.05, -.19], [.05, -.19], [.07, -.13]], .012)
        for (let j = 0; j < 5; j++) P([[-.03 + j * .015, -.085], [-.03 + j * .015, -.11]], .005)
      }
    }
    if (on) c.lamp([0, 1.5, .6], [.5, .62, .7], on, 5.5)
    g.solid = true
    g.set(CERAMIC, [.72, .74, .7], O).slab(-1, .78, .02, 1, .82, .5, .01)
    g.set(STEEL, [1.1, 1.1, 1.1], O)
    for (const x of [-.94, .94]) {
      g.slab(x - .02, 0, .42, x + .02, .78, .46, .005).slab(x - .02, 0, .06, x + .02, .78, .1, .005)
    }
    g.hit(0, .4, .26, 2, .82, .48)
    clutter(c, 0, .82, .25, 1.6, .3, 5)
    c.surf([.3, .83, .3])
    c.use('look', [0, 1.45, .12], { what: 'xray', label: 'X-ray films', f: [0, 0, -1] })
  },
  bones(c) { // somebody to practise on, beside the scales and the chart
    const { g, r } = c
    const x = -.55
    const z = .48
    const B = [1.25, 1.14, .92]
    const o = { ...NO, ex: 2 }
    const tilt = r.r(-.1, .1)
    g.set(RUBBER, [.7, .7, .7], O).cyl([x, 0, z], [x, .05, z], .26, .22, 5)
    g.set(STEEL, [1.3, 1.3, 1.3], O).cyl([x, .05, z - .06], [x, 1.86, z - .06], .011, .011, 8)
    g.solid = false
    g.push().move(x, 0, z).rotY(r.r(-.4, .4))
    g.set(CERAMIC, B, o)
    const T = (p, t, n = 5) => g.tube(p, t, n)
    T(curve([[0, .98, -.02], [0, 1.1, .01], [0, 1.3, -.035], [0, 1.5, -.01], [0, 1.58, .005]], 14),
      t => .016 + .004 * Math.sin(t * 88), 7)
    g.push().move(0, 1.68, .02).rotZ(tilt).rotX(.08)
    g.blob(0, .025, -.015, .072, .085, .092, 16, .02).blob(0, -.045, .035, .047, .045, .048, 12, .04).slab(-.035, -.094,
      .02, .035, -.07, .082, .012)
    g.set(RUBBER, [.12, .1, .09], NO)
    for (const s of [-.028, .028]) g.blob(s, .005, .066, .019, .018, .016, 9, .02)
    g.blob(0, -.028, .077, .008, .013, .008, 7, .02).slab(-.026, -.069, .076, .026, -.065, .0835, 0)
    g.pop()
    g.set(CERAMIC, B, o)
    for (let j = 0; j < 9; j++) {
      for (const s of [-1, 1]) {
        const y = 1.49 - j * .036
        const w = .075 + Math.sin((j + 1.4) * .34) * .065
        T(
          curve([[s * .012, y, -.03], [s * w * .8, y - .01, -.055], [s * w, y - .04, .02], [s * w * .55, y - .065,
            .085], [s * .012, y - .05 + j * .008, .1]], 9),
          .0055,
          4
        )
      }
    }
    g.slab(-.014, 1.2, .093, .014, 1.46, .105, .004)
    for (const s of [-1, 1]) {
      T([[s * .01, 1.485, .07], [s * .09, 1.5, .03], [s * .165, 1.49, -.02]], .0075)
      const e = [s * .2, 1.19, -.03]
      const h = [s * .215, .95, .02 + r.r(-.02, .04)]
      T([[s * .172, 1.47, -.015], e], t => .011 + .004 * Math.cos(t * 6.28))
      T([e, h], .007)
      T([[e[0] + .018, e[1], e[2]], [h[0] + .018, h[1], h[2]]], .006)
      for (let j = 0; j < 4; j++) {
        T([[h[0] - .012 + j * .011, h[1] - .01, h[2]], [h[0] - .02 + j * .015, h[1] - .1, h[2] + .012], [
          h[0] - .02 + j * .015,
          h[1] - .165 + Math.abs(j - 1.5) * .012,
          h[2] + .03
        ]], .0042, 4)
      }
      T(
        curve([[s * .012, .97, -.03], [s * .085, 1.03, -.02], [s * .125, .98, .01], [s * .08, .9, .02], [s * .015, .885,
          .045]], 11),
        .015,
        6
      )
      const kn = [s * .085, .5, .02]
      const an = [s * .085, .1, -.015]
      T([[s * .1, .92, 0], [s * .125, .87, 0], kn], t => .014 + .006 * Math.cos(t * 6.28), 6)
      T([kn, an], t => .011 + .004 * Math.cos(t * 6.28))
      T([[kn[0] + s * .026, .47, 0], [an[0] + s * .022, .12, -.015]], .005)
      for (let j = 0; j < 3; j++) {
        T([[an[0], .1, -.02], [an[0] - .016 + j * .016, .075, .07], [an[0] - .02 + j * .02, .06, .15]], .006, 4)
      }
    }
    g.pop()
    g.solid = true
    g.set(PANEL, [.92, .93, .88], O).slab(.3, .02, .16, .72, .09, .72, .015).slab(.45, .09, .16, .57, 1.3, .24, .012)
      .slab(.25, 1.3, .15, .77, 1.36, .25, .008)
    g.set(RUBBER, [.8, .8, .8], O).slab(.33, .09, .27, .69, .1, .69, .004)
    g.set(STEEL, BRASS, NO).slab(.27, 1.39, .19, .75, 1.41, .205, .002).box(.42, 1.4, .2, .05, .07, .04, .006)
    g.set(STEEL, [1.2, 1.2, 1.2], NO).cyl([.51, 1.36, .2], [.51, 1.98, .2], .008, .008, 6).slab(.49, 1.86, .19, .53,
      1.88, .42, .003)
    g.hit(.51, .7, .4, .5, 1.4, .6)
    g.hit(x, .9, z, .4, 1.8, .4)
    g.set(CERAMIC, [1.05, 1.02, .92], { ...NO, ex: 2 }).slab(-.14, 1.22, .008, .2, 1.84, .014, 0)
    text(g, ' ', .03, 1.53, .0147, .62, [1.05, 1.02, .92], { ink: 1, pad: 0, width: .34 })
    ;[['E', .13, 1.73], ['F P', .075, 1.59], ['T O Z', .05, 1.495], ['L P E D', .035, 1.42], ['P E C F D', .024, 1.36],
      ['E D F C Z P', .016, 1.31]].forEach(([t, h, y]) =>
        text(g, t, .03, y, .0155, h, [1.05, 1.02, .92], { ink: 1, pad: 0 })
      )
    c.surf([.1, .02, .5])
    c.use('look', [x, 1.5, z + .16], { what: 'bones', label: 'A skeleton on a stand', f: [0, 0, -1] })
    c.use('look', [.51, 1.3, .3], { what: 'scales', label: 'Scales', f: [0, 0, -1] })
  }
}

Object.assign(PROPS, PIECES)

const dish = (g, x, y, z, R, s, col) => {
  g.set(PANEL, [.95, .97, .92], O).lathe(x, y, z, [[R, 0], [R * 1.02, .03], [R * .8, .12], [R * .25, .19], [0, .2]], 30)
  g.set(PANEL, [1.2, 1.2, 1.15], NO).lathe(x, y - .003, z, [[0, .1], [R * .7, .09], [R, 0]], 30)
  g.set(LAMP, s ? col : [.12, .12, .12], { ex: s })
  for (let i = 0; i < 7; i++) {
    const a = i * 1.047
    const q = i === 6 ? 0 : R * .58
    g.lathe(x + Math.cos(a) * q, y + .035, z + Math.sin(a) * q, [[0, 0], [R * .17, .004], [R * .19, .04]], 14)
  }
}

export function surgery(k) { // the table under the big lamp, with the tray left ready
  const { c, g, r, H } = k
  const s = c.lampState(.85)
  g.set(CERAMIC, [.78, .82, .8], O).lathe(0, 0, 0, [[.36, 0], [.36, .05], [.16, .09], [.13, .5], [.2, .62], [0, .62]],
    24)
  g.set(STEEL, [1.3, 1.3, 1.3], O).slab(-.95, .66, -.3, .95, .7, .3, .01)
  g.set(RUBBER, [.55, .7, .62], O).slab(-.36, .7, -.28, .5, .77, .28, .025).slab(.53, .7, -.26, .94, .77, .26, .025)
  g.push().move(-.38, .7, 0).rotZ(-.32).slab(-.56, 0, -.27, 0, .07, .27, .025)
  g.pop()
  g.hit(0, .4, 0, 1.9, .8, .62)
  g.solid = false
  blanket(g, r, () => .77, .08, .92, -.3, .3, { drop: .34, heap: r.chance(.35) ? .9 : 0, colour: [.45, .62, .52] })
  for (const z of [-.12, .12]) {
    g.set(FABRIC, [.6, .4, .22], NO).slab(-.12, .77, z - .02, -.06, .776, z + .02, 0)
  }
  const y = 2.02
  const e = [-.1, y, .1]
  const j = [.75, 2.45, -.35]
  g.set(PANEL, [.95, .97, .92], O).cyl([j[0], H, j[2]], [j[0], j[1], j[2]], .05, .05, 14).blob(...j, .075, .075, .075,
    12, 0).cyl(j, [.2, 2.4, .1], .032, .032, 10).blob(.2, 2.4, .1, .05, .05, .05, 10, 0).cyl([.2, 2.4, .1], [e[0],
      y + .2, e[2]], .026, .026, 10)
  dish(g, ...e, .4, s, [1, .97, .86])
  if (s) c.lamp([e[0], y - .12, e[2]], [1.35, 1.3, 1.12], s, 7)
  g.solid = true
  g.push().move(-.35, 0, .95).rotY(r.r(-.4, .4))
  g.set(STEEL, [1.25, 1.25, 1.25], O)
  for (const x of [-.3, .3]) {
    for (const z of [-.2, .2]) g.cyl([x, .06, z], [x, .86, z], .011, .011, 7)
  }
  g.set(RUBBER, [1, 1, 1], O)
  for (const x of [-.3, .3]) {
    for (const z of [-.2, .2]) {
      g.cyl([x - .012, .035, z], [x + .012, .035, z], .035, .035, 10)
    }
  }
  g.set(STEEL, [1.35, 1.35, 1.35], O).slab(-.33, .84, -.23, .33, .86, .23, .006).slab(-.33, .34, -.23, .33, .355, .23,
    .006)
  g.hit(0, .44, 0, .66, .88, .46)
  g.solid = false
  g.set(FABRIC, [.5, .66, .56], NO).slab(-.3, .86, -.18, .16, .866, .18, .002)
  g.set(STEEL, [2, 2, 2], NO)
  for (let i = 0; i < 7; i++) {
    const x = -.26 + i * .06
    const l = r.r(.13, .18)
    g.push().move(x, .869, 0).rotY(r.r(-.06, .06))
    g.cyl([0, 0, l / 2], [0, 0, -l / 4], .0035, .003, 5)
    if (i & 1) {
      g.tube(
        Array.from({ length: 9 }, (_, q) => [Math.cos(q * .785) * .011, 0, l / 2 + .01 + Math.sin(q * .785) * .011]),
        .0022,
        4
      )
    } else {
      g.slab(-.005, -.001, -l / 2, .005, .001, -l / 4, 0)
    }
    g.pop()
  }
  g.lathe(.24, .86, .02, [[0, .004], [.05, 0], [.085, .055], [.08, .055], [.047, .008], [0, .01]], 18)
  g.solid = true
  g.pop()
  c.surf([-.35, .87, 1.12])
  c.surf([-.2, .78, 0])
  g.push().move(.6, 0, 1).rotY(r.r(0, 3))
  g.set(STEEL, [1.1, 1.1, 1.1], O).cyl([0, .02, 0], [0, .52, 0], .022, .022, 9).cyl([0, 0, 0], [0, .03, 0], .2, .17, 20)
  g.set(RUBBER, [.9, .9, .9], O).cyl([0, .52, 0], [0, .58, 0], .17, .165, 20)
  g.hit(0, .3, 0, .32, .58, .32)
  g.pop()
  c.use('look', [0, .85, 0], { what: 'surgery', label: 'Operating table' })
  // the arm on the rail works here (rail.js)
  if (k.sort === 'surgery' && k.stateful) {
    c.mend = g.pt([.1, .84, 0])
    c.tray = g.pt([-.35, .88, .95])
    c.job = 'surgery'
  }
}

const shade = (k, x, z, y) => {
  const { c, g, H } = k
  const s = c.lampState(.85)
  g.solid = false
  g.set(RUBBER, [1, 1, 1], NO)
  for (const q of [-.5, .5]) {
    g.cyl([x + q, y + .16, z], [x + q, H, z], .006, .006, 5, false)
  }
  g.set(PANEL, [.16, .36, .24], O)
  const w = .72
  const d = .26
  g.slab(x - w, y + .15, z - .1, x + w, y + .17, z + .1, .004)
  for (const q of [-1, 1]) {
    g.quad([x - w, y, z + q * d], [x + w, y, z + q * d], [x + w, y + .17, z + q * .1], [x - w, y + .17, z + q * .1], [0,
      .75, q * .65], [0, 0, 1, 0, 1, 1, 0, 1])
    g.quad([x + w, y, z + q * d], [x - w, y, z + q * d], [x - w, y + .168, z + q * .1], [x + w, y + .168, z + q * .1], [
      0,
      -.75,
      -q * .65
    ], [0, 0, 1, 0, 1, 1, 0, 1])
  }
  g.set(LAMP, s ? [1, .84, .55] : [.1, .09, .08], { ex: s }).cyl([x - .6, y + .1, z], [x + .6, y + .1, z], .022, .022,
    9)
  if (s) {
    for (const q of [-.4, .4]) c.lamp([x + q, y - .05, z], [1.5, 1.2, .75], s, 5.5)
  }
  g.solid = true
}

export function billiards(k) { // the game stopped with four left
  const { c, g, r } = k
  const a = 1.25
  const b = .7
  const y = .8
  g.set(TIMBER, WALNUT, O)
  for (const x of [-a + .12, a - .12]) {
    for (const z of [-b + .12, b - .12]) {
      g.lathe(x, 0, z, [[.055, 0], [.06, .05], [.04, .09], [.055, .35], [.08, .58], [.08, .62], [0, .62]], 14)
    }
  }
  g.slab(-a, .6, -b, a, .76, b, .015).slab(-a - .06, .74, -b - .06, a + .06, y + .035, -b + .05, .015).slab(-a - .06,
    .74, b - .05, a + .06, y + .035, b + .06, .015).slab(-a - .06, .74, -b + .05, -a + .05, y + .035, b - .05, .015)
    .slab(a - .05, .74, -b + .05, a + .06, y + .035, b - .05, .015)
  g.set(FABRIC, [.12, .42, .24], { rust: 0, grow: .35 }).slab(-a + .04, .75, -b + .04, a - .04, y - .005, b - .04, 0)
  g.hit(0, .42, 0, a * 2 + .1, .84, b * 2 + .1)
  g.solid = false
  for (const q of [-1, 1]) {
    g.slab(-a + .1, y - .01, q * (b - .055) - .02, a - .1, y + .022, q * (b - .055) + .02, .008).slab(
      q * (a - .055) - .02,
      y - .01,
      -b + .1,
      q * (a - .055) + .02,
      y + .022,
      b - .1,
      .008
    )
  }
  g.set(RUBBER, [.12, .12, .12], NO)
  for (const x of [-a + .05, 0, a - .05]) {
    for (const z of [-b + .05, b - .05]) {
      g.cyl([x, y - .004, z], [x, y + .037, z], .05, .05, 16)
    }
  }
  // the balls belong to game/parlour.js
  g.set(TIMBER, [1.5, 1.05, .65], NO)
  g.push().move(a + .02, 0, -b - .1).rotX(-.12)
  g.cyl([0, .02, 0], [0, 1.42, 0], .014, .006, 9)
  g.pop()
  g.set(CERAMIC, [.25, .5, .75], NO).box(-a + .3, y + .046, -b, .024, .022, .024, .003)
  g.solid = true
  shade(k, 0, 0, 1.72)
  c.surf([a - .35, y + .005, .3])
  const p = g.pt([0, 0, 0])
  const q = g.pt([1, 0, 0])
  c.use('billiards', [0, y - .005, 0], { ax: Math.abs(q[0] - p[0]) > .5 ? 'x' : 'z' })
}

export function cards(k) { // four hands dealt, nobody holding them
  const { c, g, r } = k
  const R = .62
  g.set(TIMBER, WALNUT, O).lathe(0, 0, 0, [[.32, 0], [.32, .04], [.07, .08], [.06, .66], [.2, .7], [R + .05, .71], [
    R + .06,
    .74
  ], [R, .765], [R, .75], [0, .75]], 34)
  g.set(FABRIC, [.13, .36, .22], { rust: 0, grow: .3 }).cyl([0, .74, 0], [0, .757, 0], R - .005, R - .005, 34)
  g.hit(0, .38, 0, 1.1, .76, 1.1)
  const gone = r.i(0, 3)
  for (let i = 0; i < 4; i++) {
    g.push().rotY(i * 1.5708 + .4)
    if (i !== gone) PROPS.chair(c, r.r(-.08, .08), .98)
    g.solid = false
    for (let j = 0; j < 5; j++) {
      const up = i === gone
      g.push().move(-.09 + j * .04, .759 + j * .0011, .42).rotY(.3 - j * .15)
      g.set(CERAMIC, up ? [1.1, 1.06, .95] : [.5, .12, .1], { ...NO, ex: up ? 2 : 0 }).slab(-.03, 0, -.044, .03, .001,
        .044, 0)
      if (up) {
        g.set(PANEL, j < 3 ? [.9, .08, .06] : [.06, .06, .07], NO)
        g.push().rotY(.785).slab(-.008, .001, -.008, .008, .0016, .008, 0).pop()
      }
      g.pop()
    }
    g.set(CERAMIC, [[.9, .2, .1], [.15, .3, .7], [1, .95, .8]][r.i(0, 2)], { ...NO, ex: 2 })
    for (let j = r.i(1, 7), q = 0; q < j; q++) {
      g.cyl([.22 + r.r(-.003, .003), .757 + q * .0062, .32], [.22, .7625 + q * .0062, .32], .019, .019, 12)
    }
    g.solid = true
    g.pop()
  }
  g.solid = false
  for (let i = 0; i < 16; i++) {
    const t = r.r(0, 6.28)
    const q = Math.sqrt(r.f()) * .12
    g.set(CERAMIC, r.pick([[.9, .2, .1], [.15, .3, .7], [1, .95, .8]]), { ...NO, ex: 2 }).cyl([Math.cos(t) * q,
      .757 + i * .0012, Math.sin(t) * q], [Math.cos(t) * q, .7625 + i * .0012, Math.sin(t) * q], .019, .019, 12)
  }
  g.solid = true
  c.surf([-.3, .76, .1])
  c.use('look', [0, .8, 0], { what: 'cards', label: 'Four hands, dealt' })
}
