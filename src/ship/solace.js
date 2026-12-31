// For the chapels: a small pedal organ with a board for the hymn numbers, and a branch hung with what people wished
// for. For the sickbay: a dressing trolley under an eye chart.
import { M, curve, BLANK } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { spin } from './shared.js'
import { towel } from './lock.js'
import { text } from './signs.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, PAPER, RUBBER } = M
const TAU = Math.PI * 2
const W = { rust: .1, grow: .08 }
const N = { rust: 0, grow: 0 }
const C2 = { rust: 0, grow: .03, ex: 2 }
const L4 = { rust: .2, grow: .1, ex: 4 }
const SHEET = { rust: 0, grow: .03, ex: BLANK }
const S = { rust: .15, grow: .03 }
const CHROME = [1.45, 1.45, 1.42]
const BRASS = [1.5, 1.1, .5]
const IVORY = [1.05, .98, .78]
const turned = (g, n, P) => {
  for (let i = 0; i + 1 < P.length; i++) spin(g, n, [P[i], P[i + 1]])
}

Object.assign(PROPS, alone({
  organ(c) { // blown by foot: two treadles, eleven stops, five octaves
    const { g, r } = c
    const wood = r.pick([[.95, .55, .34], [.8, .5, .34], [1.05, .74, .48]])
    const dark = wood.map(v => v * .62)
    g.solid = false
    g.set(TIMBER, wood, W)
    for (const s of [-1, 1]) {
      g.slab(s * .6 - .022, 0, .04, s * .6 + .022, .98, .46, .005).slab(s * .6 - .022, .62, .44, s * .6 + .022, .84,
        .68, .012)
      g.set(TIMBER, dark, W).slab(s * .6 - .03, 0, .02, s * .6 + .03, .07, .5, .008).cyl([s * .6, .08, .62], [s * .6,
        .62, .62], .024, .034, 10)
      g.set(TIMBER, wood, W)
    }
    g.slab(-.58, .3, .4, .58, .62, .42, .004).slab(-.6, .62, .06, .6, .66, .66, .006).slab(-.6, .96, .03, .6, .99, .46,
      .008)
    g.set(TIMBER, dark, W).slab(-.58, .07, .05, .58, .96, .07, .004).slab(-.58, .025, .36, .58, .09, .4, .004)
    // panels in the front
    for (const s of [-1, 0, 1]) {
      g.set(TIMBER, dark, W).slab(s * .37 - .16, .335, .418, s * .37 + .16, .585, .425, .003)
      g.set(TIMBER, wood, W).slab(s * .37 - .135, .36, .423, s * .37 + .135, .56, .43, .004)
    }
    // the treadles, carpeted, on their slope
    for (const s of [-1, 1]) {
      g.push().move(s * .17, .07, .36).rotX(.42 + (s > 0 ? .1 : 0))
      g.set(TIMBER, dark, W).slab(-.13, -.012, 0, .13, .006, .3, .004)
      g.set(FABRIC, [.42, .12, .1], { rust: 0, grow: .1 }).slab(-.118, .006, .01, .118, .013, .288, .003)
      g.pop()
    }
    // keys
    const y = .725
    const z0 = .47
    const z1 = .655
    const w = 1.12 / 36
    g.set(TIMBER, [.12, .07, .05], N).slab(-.575, .66, .45, .575, .7, .662, .003)
    for (const s of [-1, 1]) {
      g.slab(s * .568 - .008, .7, z0, s * .568 + .008, .745, z1 + .005, .003)
    }
    const stuck = r.i(4, 30)
    g.set(CERAMIC, IVORY, C2)
    for (let i = 0; i < 36; i++) {
      const a = -.56 + i * w + .0008
      const b = a + w - .0016
      const d = i === stuck ? .009 : 0
      g.quad([a, y - d, z1], [b, y - d, z1], [b, y, z0], [a, y, z0], [0, 1, 0]).quad([a, .7, z1], [b, .7, z1], [b,
        y - d, z1], [a, y - d, z1], [0, 0, 1])
    }
    g.set(CERAMIC, [.05, .045, .045], C2)
    for (let i = 0; i < 35; i++) {
      if (![2, 6].includes(i % 7)) {
        const x = -.56 + (i + 1) * w
        g.slab(x - .0075, y, z0, x + .0075, y + .013, z0 + .112, 0)
      }
    }
    // stops, each with its name on a white face; a few are pulled out
    g.set(TIMBER, wood, W).slab(-.58, .74, .42, .58, .87, .445, .003)
    for (let i = 0; i < 11; i++) {
      const x = -.5 + i * .1
      const o = r.chance(.3) ? .045 : .012
      g.push().move(x, .805, .445).rotX(Math.PI / 2)
      g.set(TIMBER, [.1, .06, .045], N)
      turned(g, 14, [[.008, 0], [.008, o], [.021, o + .004], [.021, o + .02]])
      g.set(CERAMIC, IVORY, C2)
      turned(g, 14, [[.0205, o + .02], [.001, o + .021]])
      g.pop()
      g.set(CERAMIC, [.12, .1, .09], C2).quad([x - .012, .803, .4672 + o], [x + .012, .803, .4672 + o], [x + .012, .808,
        .4672 + o], [x - .012, .808, .4672 + o], [0, 0, 1])
    }
    // the back: pierced panel with cloth behind it, a shelf on brackets, and the desk for the book
    g.set(TIMBER, wood, W).slab(-.6, .99, .03, -.54, 1.42, .1, .005).slab(.54, .99, .03, .6, 1.42, .1, .005).slab(-.62,
      1.4, .02, .62, 1.44, .2, .008)
    g.set(FABRIC, [.34, .16, .1], { rust: 0, grow: .05 }).slab(-.55, .99, .035, .55, 1.4, .045, 0)
    g.set(TIMBER, dark, W)
    for (let i = 0; i < 9; i++) {
      const x = -.48 + i * .12
      g.tube(curve([[x - .06, 1.0, .06], [x, 1.1, .06], [x + .05, 1.2, .06], [x, 1.3, .06], [x - .06, 1.4, .06]], 14),
        .0075, 5).tube(
          curve([[x + .06, 1.0, .06], [x, 1.1, .06], [x - .05, 1.2, .06], [x, 1.3, .06], [x + .06, 1.4, .06]], 14),
          .0075,
          5
        )
    }
    g.push().move(0, .995, .3).rotX(-.32)
    g.set(TIMBER, wood, W).slab(-.3, 0, -.012, .3, .3, 0, .004).slab(-.3, 0, 0, .3, .016, .05, .004)
    if (r.chance(.85)) {
      for (const s of [-1, 1]) {
        g.set(PAPER, [1.2, 1.14, .94], SHEET).sheet(5, 1, (u, v) => {
          const a = s < 0 ? 1 - u : u
          return [s * a * .165, .018 + v * .235, .008 + Math.sin(a * Math.PI) * .012 + (1 - a) * .002]
        })
        g.set(CERAMIC, [.16, .14, .13], C2)
        for (let i = 0; i < 6; i++) {
          const q = .045 + i * .034
          for (let k = 0; k < 3; k++) {
            g.quad([s * .083 - .058, q + k * .005, .0225], [s * .083 + .058, q + k * .005, .0225], [s * .083 + .058,
              q + k * .005 + .0011, .0225], [s * .083 - .058, q + k * .005 + .0011, .0225], [0, 0, 1])
          }
        }
      }
    }
    g.pop()
    for (const s of [-1, 1]) {
      g.set(STEEL, BRASS, S).tube(curve([[s * .5, 1.12, .1], [s * .5, 1.1, .16], [s * .5, 1.13, .2]], 7), .006, 6)
      g.push().move(s * .5, 1.13, .2)
      turned(g, 18, [[.004, 0], [.035, .006], [.038, .014], [.013, .01], [.013, .03]])
      const h = r.r(.015, .09)
      g.set(CERAMIC, [1.05, 1, .85], C2)
      turned(g, 12, [[.0105, .012], [.01, .03 + h], [.001, .028 + h]])
      g.pop()
    }
    // the hymn board
    const bx = r.pick([-1, 1]) * .1
    const B = 1.62
    g.set(TIMBER, dark, W).slab(bx - .2, B, .005, bx + .2, B + .5, .03, .006)
    g.set(TIMBER, wood, W)
    for (let i = 0; i < 4; i++) {
      g.slab(bx - .175, B + .035 + i * .138, .028, bx + .175, B + .047 + i * .138, .044, .002)
    }
    const shown = r.i(2, 3)
    for (let i = 0; i < 3; i++) {
      if (i < shown) {
        const n = String(r.i(11, 687))
        for (let k = 0; k < n.length; k++) {
          text(g, n[k], bx + (k - (n.length - 1) / 2) * .092, B + .385 - i * .138, .036, .1, [1, .95, .8], { ink: 1,
            pad: .16, grow: .05 })
        }
      }
    }
    // the stool, turned away a little
    g.push().move(r.r(-.12, .12), 0, 1.0).rotY(r.r(-.7, .7))
    g.set(TIMBER, wood, W)
    turned(g, 26, [[.001, .47], [.17, .47]].reverse())
    turned(g, 26, [[.16, .43], [.175, .45], [.17, .47]])
    g.set(FABRIC, [.42, .12, .1], { rust: 0, grow: .1 })
    turned(g, 26, [[.155, .471], [.15, .495], [.08, .512], [.001, .515]])
    g.set(TIMBER, dark, W).cyl([0, .18, 0], [0, .43, 0], .022, .03, 12)
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3
      g.tube(
        curve([[0, .2, 0], [Math.cos(a) * .1, .15, Math.sin(a) * .1], [Math.cos(a) * .18, .02, Math.sin(a) * .18], [
          Math.cos(a) * .21,
          .015,
          Math.sin(a) * .21
        ]], 9),
        .014,
        7
      )
    }
    g.pop()
    g.solid = true
    g.hit(0, .5, .34, 1.26, 1, .66)
    g.hit(0, 1.2, .1, 1.26, .5, .18)
    g.hit(bx, B + .25, .03, .42, .5, .05)
    c.use('organ', [0, .78, .6])
  },
  wishes(c) { // a branch from the gardens on two hooks, tags on threads, and a shelf to write at
    const { g, r } = c
    const BARK = [.62, .5, .38]
    const tips = []
    g.solid = false
    const arm = (p, a, l, R, k) => {
      const n = 6
      const P = [p]
      let q = p
      let e = a
      for (let i = 0; i < n; i++) {
        e += r.r(-.16, .16)
        q = [q[0] + Math.cos(e) * l / n, q[1] + Math.sin(e) * l / n,
          Math.max(.06, Math.min(.34, q[2] + r.r(-.022, .03)))]
        P.push(q)
        if (i || !k) tips.push(q)
      }
      g.tube(curve(P, 14), t => R * (1 - t * .72), k ? 6 : 9)
      return P
    }
    g.set(TIMBER, BARK, { rust: 0, grow: .04 })
    const main = arm([-1.12, 1.68, .13], .1, 2.2, .034, 0)
    main[4][1] = Math.min(main[4][1], 2.1)
    for (let i = 1; i < 6; i++) {
      for (const s of [-1, 1]) {
        if (s < 0 || r.chance(.75)) {
          const b = arm(main[i], (s > 0 ? .9 : -.55) + r.r(-.25, .25), r.r(.32, .6) * (s > 0 ? .75 : .8), .016, 1)
          if (r.chance(.6)) arm(b[3], (s > 0 ? .4 : .1) + r.r(-.3, .3), r.r(.18, .3), .008, 1)
        }
      }
    }
    for (const i of [1, 5]) {
      const p = main[i]
      g.set(STEEL, BRASS, S).tube(
        curve([[p[0], p[1] + .05, .005], [p[0], p[1] - .02, .06], [p[0], p[1] - .055, p[2]], [p[0], p[1] - .02,
          p[2] + .055], [p[0], p[1] + .02, p[2] + .055]], 12),
        .008,
        6
      ).cyl([p[0], p[1] + .05, .001], [p[0], p[1] + .05, .008], .028, .028, 12)
    }
    // the tags: paper of all kinds, some long faded, a few on ribbon
    const TINT = [[1.25, 1.18, .95], [1.1, .92, .62], [.75, .9, .95], [1.05, .62, .5], [.8, .92, .62], [1.2, 1.15,
      1.05]]
    const tag = (x, y, z, l, w, h, a, t, lines) => {
      g.push().move(x, y, z).rotY(a)
      g.set(FABRIC, [.8, .7, .55], N).quad([-.0009, -l, 0], [.0009, -l, 0], [.0009, 0, 0], [-.0009, 0, 0], [0, 0, 1])
        .quad([.0009, -l, 0], [-.0009, -l, 0], [-.0009, 0, 0], [.0009, 0, 0], [0, 0, -1])
      const b = r.r(-.02, .02)
      for (const s of [1, -1]) {
        g.set(PAPER, t, SHEET).sheet(2, 4,
          (u, v) => [s * (u - .5) * w * (v > .9 ? .62 : 1), -l - h + v * h, Math.sin(v * 3) * b])
      }
      g.set(CERAMIC, [.2, .2, .28], C2)
      for (let i = 0; i < lines; i++) {
        const Y = -l - h * (.32 + i * .15)
        const e = w * r.r(.1, .38)
        const Z = Math.sin((1 - (.32 + i * .15)) * 3) * b + .0012
        g.quad([-w * .38, Y - .0016, Z], [e, Y - .0016, Z], [e, Y + .0016, Z], [-w * .38, Y + .0016, Z], [0, 0, 1])
      }
      g.pop()
    }
    for (const p of r.shuffle(tips).slice(0, 38)) {
      const l = r.r(.03, .16)
      if (p[1] - l < 1.12) continue
      if (r.chance(.16)) {
        const q = r.pick([[.6, .14, .12], [.2, .34, .5], [.75, .55, .18]])
        const h = r.r(.14, .3)
        const f = r.r(0, 6)
        const a = r.r(-.8, .8)
        g.set(FABRIC, q, { rust: 0, grow: .04 })
        g.push().move(...p).rotY(a)
        for (const s of [1, -1]) {
          g.sheet(2, 9,
            (u, v) => [s * (u - .5) * .022 + Math.sin(v * 5 + f) * .012, -h + v * h, Math.cos(v * 6 + f) * .012])
        }
        g.pop()
      } else {
        tag(p[0], p[1], p[2], l, r.r(.036, .055), r.r(.07, .11), r.r(-.9, .9), r.pick(TINT).map(v => v * r.r(.75, 1)),
          r.i(1, 4))
      }
    }
    // the shelf: blank tags in a box, a ball of thread, a jar of pencils
    const y = .92
    g.set(TIMBER, [.85, .58, .38], W).slab(-.6, y - .03, .01, .6, y, .3, .008)
    for (const s of [-.46, .46]) {
      g.slab(s - .014, y - .2, .01, s + .014, y - .03, .035, .003).tube([[s, y - .19, .03], [s, y - .04, .24]], .011, 6)
    }
    g.set(TIMBER, [.7, .44, .27], W).slab(-.42, y, .08, -.2, y + .012, .22, .002).slab(-.42, y, .08, -.412, y + .06,
      .22, .002).slab(-.208, y, .08, -.2, y + .06, .22, .002).slab(-.42, y, .212, -.2, y + .05, .22, .002).slab(-.42, y,
        .08, -.2, y + .06, .088, .002)
    for (let i = 0; i < 5; i++) {
      g.set(PAPER, r.pick(TINT), SHEET).push().move(-.31 + r.r(-.03, .03), y + .016 + i * .005, .15).rotY(r.r(-.2, .2))
        .box(0, 0, 0, .13, .003, .09, 0).pop()
    }
    g.push().move(.24, y, .15)
    g.set(CERAMIC, r.pick([[.3, .45, .5], [.7, .3, .2], [.85, .8, .66]]), C2)
    turned(g, 20, [[.034, 0], [.04, .004], [.04, .09], [.036, .09], [.035, .01], [.001, .01]])
    for (let i = 0; i < 4; i++) {
      const a = r.r(0, 6)
      const t = r.r(.02, .034)
      g.set(TIMBER, r.pick([[1.1, .5, .15], [.3, .45, .6], [1, .85, .3]]), N).cyl([0, .012, 0], [Math.cos(a) * t,
        r.r(.13, .17), Math.sin(a) * t], .0036, .0036, 6)
    }
    g.pop()
    g.set(FABRIC, [.95, .85, .62], N).blob(.02, y + .032, .17, .034, .032, .034, 14, .04)
    g.set(FABRIC, [.95, .85, .62], N).tube(
      curve([[.05, y + .006, .18], [.1, y + .003, .22], [.14, y + .003, .17], [.17, y + .003, .24]], 10),
      .0012,
      4
    )
    g.solid = true
    g.hit(0, .86, .155, 1.2, .16, .31)
    g.hit(0, 1.75, .06, 2.3, .8, .1)
    c.use('look', [0, 1.5, .2], { what: 'wishes', label: 'Read a few', f: [0, 0, -1] })
  },
  // a trolley with everything laid out on a cloth, a bin, and the letters on the wall that get smaller
  dressings(c) {
    const { g, r } = c
    const x0 = r.r(-.25, .1)
    const WH = [.8, .79, .72]
    g.solid = false
    g.push().move(x0, 0, .42).rotY(r.r(-.1, .1))
    const A = .4
    const D = .22
    for (const x of [-A, A]) {
      g.set(CERAMIC, [.6, .61, .6], L4).tube(
        curve([[x, .09, -D], [x, .84, -D], [x, .93, -D + .06], [x, .93, D - .06], [x, .84, D], [x, .09, D]], 20),
        .011,
        7
      )
      for (const z of [-D, D]) {
        g.set(RUBBER, [1.2, 1.2, 1.2]).cyl([x - .011, .035, z], [x + .011, .035, z], .035, .035, 14)
        g.set(STEEL, CHROME, S).cyl([x, .035, z], [x, .1, z], .015, .013, 8)
      }
    }
    for (const y of [.26, .82]) {
      g.set(CERAMIC, WH, L4).slab(-A, y, -D, A, y + .014, D, .003).slab(-A, y + .014, -D, A, y + .045, -D + .008, .002)
        .slab(-A, y + .014, D - .008, A, y + .03, D, .002)
    }
    // top: a cloth, and on it the tools in the order they are asked for
    g.set(FABRIC, [1.15, 1.2, 1.15], { rust: 0, grow: .04 }).sheet(12, 8,
      (u, v) => [-.36 + u * .44, .836 + .0018 * Math.sin(u * 19) * Math.sin(v * 11), .19 - v * .34])
    const steel = () => g.set(STEEL, CHROME, { rust: .08, grow: 0 })
    {
      let x = -.33
      for (let i = 0; i < 7; i++) {
        if (r.chance(.16)) {
          x += .055
          continue
        }
        const k = r.i(0, 2)
        const z = r.r(-.01, .01)
        steel()
        if (k === 0) {
          for (const s of [-1, 1]) {
            g.tube(
              curve([[x + s * .012, .841, .13 + z], [x + s * .004, .841, .07 + z], [x - s * .003, .841, .0 + z], [
                x - s * .001,
                .841,
                -.05 + z
              ]], 8),
              .0022,
              5
            ).tube(
              Array.from({ length: 11 },
                (_, j) => [x + s * .013 + Math.cos(j * .628) * .0105, .841, .142 + z + Math.sin(j * .628) * .0125]),
              .0018,
              4
            )
          }
        } else if (k === 1) {
          for (const s of [-1, 1]) {
            g.tube(curve([[x, .8395, .13 + z], [x + s * .006, .842, .06 + z], [x + s * .0008, .841, -.03 + z]], 8), t =>
              .0032 * (1.1 - t * .8), 5)
          }
        } else {
          g.slab(x - .0035, .8385, .02 + z, x + .0035, .8415, .14 + z, .001).quad([x - .0045, .84, -.03 + z], [
            x + .0035,
            .84,
            .02 + z
          ], [x + .0035, .841, .021 + z], [x - .0045, .841, -.029 + z], [0, 1, 0])
        }
        x += .055
      }
    }
    // a kidney dish, jars of wool and swabs, brown bottles
    {
      const q = (a, R) => {
        const k = 1 - .34 * Math.max(0, Math.cos(a)) ** 3
        return [Math.sin(a) * .11 * R, -Math.cos(a) * .058 * R * k]
      }
      g.push().move(.23, .836, .1).rotY(r.r(-.3, .3))
      steel()
      g.sheet(34, 4, (u, v) => {
        const [x, z] = q(u * TAU, .8 + v * .2)
        return [x, .001 + v * v * .034, -z]
      })
      g.sheet(34, 4, (u, v) => {
        const [x, z] = q(-u * TAU, .79 + v * .2)
        return [x, .003 + v * v * .034, -z]
      })
      g.sheet(34, 1, (u, v) => {
        const [x, z] = q(-u * TAU, v * .8)
        return [x, .004, -z]
      })
      g.pop()
    }
    for (const [x, z, h] of [[.13, -.13, .13], [.235, -.14, .1], [.34, -.13, .115]]) {
      g.push().move(x, .834, z)
      const wool = r.chance(.6)
      g.set(FABRIC, [1.25, 1.22, 1.12], N)
      if (wool) {
        for (let i = 0; i < 5; i++) {
          g.blob(r.r(-.012, .012), .022 + i * h * .13, r.r(-.012, .012), .03, .02, .03, 9, .3)
        }
      } else {
        for (let i = 0; i < 5; i++) {
          g.cyl([r.r(-.025, .025), .005, r.r(-.025, .025)], [r.r(-.03, .03), h * .8, r.r(-.03, .03)], .004, .006, 5)
        }
      }
      g.set(CERAMIC, [.62, .68, .66], C2)
      turned(g, 20, [[.046, 0], [.048, .008], [.048, .02]])
      turned(g, 20, [[.048, h - .012], [.05, h], [.044, h]])
      g.set(STEEL, CHROME, S)
      turned(g, 20, [[.05, h], [.05, h + .012], [.012, h + .018], [.012, h + .03], [.001, h + .032]])
      for (let i = 0; i < 4; i++) {
        const a = i * TAU / 4 + .4
        g.set(CERAMIC, [.62, .68, .66], C2).quad([Math.cos(a) * .0482, .02, -Math.sin(a) * .0482], [
          Math.cos(a + .1) * .0482,
          .02,
          -Math.sin(a + .1) * .0482
        ], [Math.cos(a + .1) * .0482, h - .012, -Math.sin(a + .1) * .0482], [Math.cos(a) * .0482, h - .012,
          -Math.sin(a) * .0482], [Math.cos(a), 0, -Math.sin(a)])
      }
      g.pop()
    }
    for (let i = r.i(2, 4); i--;) {
      const h = r.r(.09, .15)
      g.push().move(-.3 + i * .085, .834, -.16 + r.r(-.01, .02))
      g.set(CERAMIC, r.pick([[.24, .1, .035], [.24, .1, .035], [.12, .26, .16], [.75, .76, .7]]), C2)
      turned(g, 16, [[.028, 0], [.03, h * .62], [.012, h * .8], [.012, h * .9]])
      g.set(CERAMIC, [.08, .08, .08], C2)
      turned(g, 14, [[.015, h * .88], [.015, h], [.001, h + .002]])
      g.set(PAPER, [1.15, 1.08, .85], SHEET).sheet(6, 1, (u, v) => {
        const a = -.9 + u * 1.8
        return [Math.sin(a) * .0302, h * .14 + v * h * .34, Math.cos(a) * .0302]
      })
      g.pop()
    }
    // below: folded linen and an enamel bowl
    for (let i = r.i(2, 5), y = .276; i--; y += .052) {
      towel(g, r, -.2, y, 0, .32, .27, r.pick([[1.3, 1.28, 1.2], [.85, 1.08, 1.05]]))
    }
    g.push().move(.19, .275, 0)
    g.set(CERAMIC, [.95, .94, .88], C2)
    turned(g, 28, [[.06, 0], [.12, .04], [.155, .095], [.165, .098]])
    turned(g, 28, [[.165, .099], [.15, .095], [.115, .042], [.001, .008]])
    g.set(CERAMIC, [.12, .18, .34], C2).tube(
      Array.from({ length: 29 }, (_, i) => [Math.cos(i / 28 * TAU) * .165, .099, Math.sin(i / 28 * TAU) * .165]),
      .0035,
      5
    )
    g.pop()
    g.pop()
    // the bin with its pedal
    {
      const x = x0 + .72
      g.push().move(x, 0, .3)
      g.set(CERAMIC, WH, L4)
      turned(g, 26, [[.13, 0], [.135, .02], [.135, .4], [.14, .405], [.14, .43], [.1, .46], [.001, .468]])
      g.set(RUBBER, [1.2, 1.2, 1.2]).slab(-.035, .015, .13, .035, .028, .2, .004)
      g.pop()
      g.solid = true
      g.hit(x, .23, .3, .27, .46, .27)
      g.solid = false
    }
    // the chart
    {
      const x = x0
      const y = 1.28
      g.set(CERAMIC, [.16, .16, .17], C2).slab(x - .21, y - .01, .005, x + .21, y + .73, .018, .003)
      for (let i = 0; i < 9; i++) {
        text(g, ' ', x, y + .04 + i * .081, .0195, .0815, [1.05, 1.02, .92], { width: .4, pad: 0, grow: .06 })
      }
      const L = ['E', 'FP', 'TOZ', 'LPED', 'PECFD', 'EDFCZP', 'FELOPZD']
      const H = [.15, .105, .078, .056, .042, .03, .022]
      let Y = y + .7
      L.forEach((l, i) => {
        Y -= H[i] / 2
        const s = [...l]
        s.forEach((ch, k) =>
          text(g, ch, x + (k - (s.length - 1) / 2) * H[i] * .98, Y, .0205, H[i], [1.05, 1.02, .92], { ink: 1, pad: 0,
            grow: .06 })
        )
        Y -= H[i] / 2 + .021
      })
    }
    g.solid = true
    g.hit(x0, .48, .42, .86, .95, .5)
    g.hit(x0, 1.64, .015, .44, .76, .035)
    c.surf([x0 + .02, .84, .42])
    c.use('look', [x0, 1.66, .05], { what: 'eyechart', label: 'Read the chart', f: [0, 0, -1] })
  }
}))
