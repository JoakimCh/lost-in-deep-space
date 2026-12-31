// What stands in the shop windows of the arcade, one builder per trade, and the pressure suits of the airlocks. A
// window runs from -1.2 to 1.2, its floor lies at y .5, .6 deep.
import { M, curve } from './geo.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, FABRIC, CERAMIC, GLOW, TIMBER, PAPER, DIRT } = M
const NO = { rust: 0, grow: 0 }
const O = { rust: .15, grow: .12 }
const C2 = { ...NO, ex: 2 }
const BRASS = [2, 1.5, .62]
const CHROME = [1.6, 1.62, 1.66]
const WALNUT = [.75, .46, .28]
const Y = .5

const ring = (g, x, y, z, R, w, seg = 20, flat = 0) =>
  g.tube(Array.from({ length: seg + 1 }, (_, i) => {
    const a = i / seg * 6.28319
    return flat ? [x + Math.cos(a) * R, y, z + Math.sin(a) * R] : [x + Math.cos(a) * R, y + Math.sin(a) * R, z]
  }), w, 6)

const shelf = (g, y, d = .3) => {
  g.set(TIMBER, [1.2, .8, .5], O).slab(-1.2, y - .025, .03, 1.2, y, d, .004)
  g.set(STEEL, BRASS, O)
  for (const x of [-1, 0, 1]) {
    g.slab(x - .008, y - .12, .03, x + .008, y - .025, .045, .001).slab(x - .008, y - .04, .03, x + .008, y - .025,
      d * .8, .001)
  }
}

const card = (g, x, y, z, s, h = .05) => {
  g.push().move(x, y, z).rotX(-.25)
  g.set(PAPER, [1, .96, .84], { ...NO, ex: 99 }).slab(-s.length * h * .36 - .01, 0, 0, s.length * h * .36 + .01,
    h * 1.5, .003, 0)
  text(g, s, 0, h * .75, .0035, h, [1, .96, .84], { ink: 1, pad: 0 })
  g.pop()
}

const bottle = (g, x, y, z, h, t, R = h * .2) =>
  g.set(CERAMIC, t, C2).lathe(x, y, z, [[0, 0], [R, 0], [R, h * .62], [R * .4, h * .78], [R * .36, h * .92], [R * .45,
    h * .92], [R * .45, h], [0, h]], 14)

// a body of cloth or plaster: rows of [height, half width, half depth, how far forward]
export const body = (g, x, y, z, rows, n = 20) => {
  const at = t => {
    const f = t * (rows.length - 1)
    const i = Math.min(rows.length - 2, Math.floor(f))
    const u = f - i
    const s = u * u * (3 - 2 * u)
    return rows[i].map((v, k) => v + ((rows[i + 1][k] ?? 0) - (v ?? 0)) * s)
  }
  return g.sheet(n, rows.length * 2, (u, v) => {
    const [h, a, b, f = 0] = at(v)
    const q = -u * 6.28319
    return [x + Math.cos(q) * a, y + h, z + f + Math.sin(q) * b]
  })
}

const TORSO = [[0, .15, .11], [.1, .165, .125], [.24, .125, .1], [.4, .165, .13, .015], [.52, .175, .115], [.6, .13,
  .085], [.64, .055, .05], [.7, .05, .048], [.705, .001, .001]]

function shoe(g, x, y, z, t, a, tall) { // toe towards the glass
  g.push().move(x, y, z).rotY(a)
  g.set(RUBBER, [.25, .18, .13], NO).slab(-.036, 0, -.09, .036, .014, .15, .012).slab(-.03, 0, -.1, .03, .032, -.04,
    .006)
  g.set(CERAMIC, t, C2)
  body(g, 0, .012, 0, tall
    ? [[0, .038, .125, .03], [.03, .038, .12, .022], [.06, .034, .085, -.02], [.09, .031, .05, -.055], [.2, .034, .05,
      -.06], [.201, .028, .044, -.06], [.12, .024, .036, -.055]]
    : [[0, .038, .125, .03], [.03, .037, .118, .02], [.052, .031, .08, -.02], [.075, .028, .056, -.045], [.076, .022,
      .048, -.045], [.03, .02, .04, -.04]], 16)
  g.set(FABRIC, [.9, .85, .75], NO)
  for (let i = 0; i < 3; i++) {
    g.slab(-.016, .062 - i * .009, .012 + i * .017, .016, .066 - i * .009, .016 + i * .017, .001)
  }
  g.pop()
}

const HAT = {
  bowler: [[.15, .0], [.155, .012], [.105, .014], [.105, .07], [.085, .115], [.05, .135], [0, .14]],
  top: [[.15, .012], [.155, .02], [.1, .014], [.094, .1], [.104, .19], [.1, .196], [0, .198]],
  wide: [[.24, .005], [.243, .012], [.11, .02], [.1, .09], [.075, .125], [.04, .112], [0, .105]],
  cap: [[.1, 0], [.11, .02], [.125, .05], [.09, .078], [.03, .085], [0, .088]],
  cloche: [[.135, -.03], [.137, -.02], [.108, .02], [.106, .07], [.075, .12], [0, .138]]
}

const wood = (g, x, z, h) => {
  g.set(TIMBER, WALNUT, NO).lathe(x, Y, z, [[.075, 0], [.075, .015], [.03, .03], [.014, .06], [.012, h - .06], [.02,
    h - .03], [0, h - .02]], 16)
}

const SHOP = {
  TAILOR(c, g, r) {
    ;[-.72, .02, .7].forEach((x, i) => {
      const z = .34
      const y = Y + .72
      const t = r.pick([[.14, .16, .24], [.3, .27, .22], [.4, .12, .1], [.2, .28, .22]])
      wood(g, x, z, .76)
      if (i === 1) {
        g.set(FABRIC, [.95, .86, .7], NO)
        body(g, x, y, z, TORSO)
        g.set(STEEL, [1.3, 1.3, 1.3], NO)
        for (let k = 0; k < 9; k++) {
          g.cyl([x + r.r(-.12, .12), y + r.r(.3, .5), z + .11], [x + r.r(-.12, .12), y + r.r(.3, .5), z + .15], .0012,
            .0012, 4, false)
        }
        g.set(PAPER, [1, .85, .25], NO).tube(
          curve([[x - .07, y + .32, z + .13], [x - .085, y + .56, z + .1], [x, y + .63, z - .06], [x + .085, y + .56,
            z + .1], [x + .075, y + .25, z + .135]], 18),
          .006,
          4
        )
        return
      }
      g.set(FABRIC, t, NO)
      body(g, x, y - .16, z, [[0, .2, .15, 0], [.2, .185, .14], [.4, .15, .12], [.56, .185, .145, .01], [.68, .195,
        .125], [.77, .13, .085], [.8, .06, .055], [.86, .055, .05], [.861, .001, .001]])
      for (const s of [-1, 1]) {
        g.tube(
          curve([[x + s * .13, y + .56, z], [x + s * .215, y + .45, z + .005], [x + s * .235, y + .2, z + .02], [
            x + s * .22,
            y - .04,
            z + .06
          ]], 10),
          q => .058 - q * .016,
          10
        )
      }
      g.set(CERAMIC, [.95, .93, .86], C2)
      g.quad([x - .035, y + .56, z + .122], [x + .035, y + .56, z + .122], [x + .002, y + .3, z + .168], [x - .002,
        y + .3, z + .168], [0, .2, 1])
      g.set(FABRIC, t.map(v => v * .62), NO)
      for (const s of [-1, 1]) {
        g.push().move(x + s * .045, y + .45, z + .143).rotX(-.17).rotZ(s * .28).slab(-.02, -.15, 0, .02, .13, .007,
          .003).pop()
      }
      g.set(CERAMIC, [.1, .08, .07], C2)
      for (let k = 0; k < 3; k++) {
        g.blob(x, y + .24 - k * .09, z + .153 - k * .006, .008, .008, .005, 8, 0)
      }
    })
    shelf(g, 1.98, .28)
    for (let i = 0; i < 9; i++) {
      const x = -1.02 + i * .25
      const t = r.pick([[.2, .26, .4], [.5, .14, .1], [.34, .42, .28], [.72, .62, .42], [.28, .24, .22]])
      g.set(FABRIC, t, NO).cyl([x, 2.045, .05], [x, 2.045, .28], .055, .055, 16)
      g.set(PAPER, [.85, .7, .5], NO).cyl([x, 2.045, .281], [x, 2.045, .286], .018, .018, 10)
    }
  },
  HATS(c, g, r) {
    const k = r.shuffle(['bowler', 'top', 'wide', 'cap', 'cloche', 'bowler', 'wide', 'cap'])
    ;[[-.92, .5, .34], [-.46, .34, .82], [-.36, .52, .28], [.1, .3, .62], [.42, .52, .36], [.62, .3, .95], [.98, .48,
      .5]].forEach(([x, z, h], i) => {
        const t = r.pick([[.12, .11, .12], [.42, .27, .15], [.5, .5, .47], [.55, .13, .1], [.75, .64, .42], [.18, .24,
          .2]])
        const n = k[i]
        const y = Y + h
        wood(g, x, z, h)
        g.set(TIMBER, [1.1, .74, .46], NO).blob(x, y, z, .085, .06, .095, 14, 0)
        g.push().move(x, y + .02, z).rotY(r.r(-.6, .6)).rotX(r.r(-.06, .14))
        g.set(FABRIC, t, NO).lathe(0, 0, 0, HAT[n], 26)
        g.set(FABRIC, t.map(v => v > .4 ? v * .35 : v * 2.4), NO).cyl([0, .016, 0], [0, .04, 0],
          n === 'cap' ? .122 : n === 'cloche' ? .1095 : .1068, n === 'cap' ? .126 : n === 'cloche' ? .1085 : .106, 26,
          false)
        if (n === 'cap') g.set(FABRIC, t, NO).slab(-.08, .004, .07, .08, .012, .19, .004)
        if (n === 'cloche') {
          g.set(FABRIC, [.8, .3, .25], NO).blob(.1, .035, .045, .03, .03, .03, 9, .3)
        }
        g.pop()
      })
    // round boxes
    shelf(g, 1.86, .34)
    for (let i = 0; i < 6; i++) {
      const x = -.98 + i * .39
      const t = r.pick([[.8, .62, .5], [.35, .45, .5], [.7, .3, .26], [.9, .85, .72]])
      const h = r.r(.13, .2)
      g.set(PAPER, t, NO).cyl([x, 1.86, .19], [x, 1.86 + h, .19], .14, .14, 24).cyl([x, 1.86 + h, .19], [x,
        1.86 + h + .035, .19], .146, .146, 24)
      g.set(FABRIC, [.95, .9, .8], NO).slab(x - .147, 1.86 + h + .034, .18, x + .147, 1.86 + h + .039, .2, .001)
    }
  },
  SHOES(c, g, r) {
    for (let s = 0; s < 3; s++) {
      const y = Y + s * .22
      const z0 = .66 - s * .2
      if (s) { g.set(TIMBER, [1.15, .78, .48], O).slab(-1.18, Y, .04, 1.18, y, z0, .006) }
      for (let i = 0; i < 6; i++) {
        if (r.chance(.12)) continue
        const x = -1 + i * .4
        const t = r.pick([[.12, .1, .1], [.42, .22, .12], [.62, .4, .22], [.55, .1, .1], [.85, .8, .7], [.2, .26, .36]])
        const tall = r.chance(.3)
        const a = r.r(-.3, .3)
        shoe(g, x - .05, y, z0 - .15, t, a, tall)
        shoe(g, x + .05, y, z0 - .15 + r.r(-.03, .03), t, a + r.r(-.1, .1), tall)
        card(g, x, y, z0 - .012, r.i(4, 39) + '0', .03)
      }
    }
    shelf(g, 1.62, .3)
    shelf(g, 2.0, .3)
    for (const y of [1.62, 2]) {
      for (let x = -1.12; x < 1;) {
        const w = r.r(.2, .3)
        const n = r.i(1, 2)
        const t = r.pick([[.8, .72, .55], [.5, .56, .6], [.72, .4, .3]])
        for (let i = 0; i < n; i++) {
          g.set(PAPER, t, NO).slab(x, y + i * .115, .05, x + w - .02, y + .11 + i * .115, .28, .003)
        }
        x += w
      }
    }
  },
  BARBER(c, g, r) {
    g.set(CERAMIC, [.16, .19, .19], { ...NO, ex: 6 }).slab(-.75, 1.12, .034, .75, 2.02, .04, 0)
    g.set(STEEL, BRASS, O)
    for (const y of [1.11, 2.02]) g.slab(-.77, y, .03, .77, y + .02, .055, .003)
    for (const x of [-.77, .75]) g.slab(x, 1.11, .03, x + .02, 2.04, .055, .003)
    g.push().move(-.32, Y, .36).rotY(.5)
    g.set(STEEL, CHROME, O).lathe(0, 0, 0, [[.2, 0], [.2, .02], [.06, .05], [.045, .2], [0, .2]], 22)
    g.set(CERAMIC, [.55, .1, .08], C2).slab(-.21, .22, -.2, .21, .3, .2, .035).push().move(0, .3, -.19).rotX(-.2).slab(
      -.19,
      0,
      -.05,
      .19,
      .44,
      .02,
      .03
    ).slab(-.09, .47, -.05, .09, .58, .02, .025).pop()
    g.set(STEEL, CHROME, O)
    for (const s of [-1, 1]) {
      g.tube(curve([[s * .22, .24, .14], [s * .23, .42, .15], [s * .23, .44, .1], [s * .23, .44, -.16]], 10), .011, 7)
    }
    g.set(CERAMIC, [.12, .09, .08], C2)
    for (const s of [-1, 1]) {
      g.slab(s * .23 - .025, .445, -.15, s * .23 + .025, .475, .13, .01)
    }
    g.set(STEEL, CHROME, O).slab(-.13, .06, .22, .13, .075, .34, .004).cyl([0, .22, .15], [0, .07, .27], .013, .013, 7)
    g.pop()
    // the pole
    const px = .98
    const on = c.lampState(.7)
    g.set(STEEL, CHROME, O).cyl([px, 1.02, .4], [px, 1.08, .4], .075, .075, 20).cyl([px, 1.76, .4], [px, 1.82, .4],
      .075, .075, 20).blob(px, 1.86, .4, .06, .055, .06, 14, 0).slab(px - .02, 1.03, .03, px + .02, 1.07, .4, .004)
      .slab(px - .02, 1.77, .03, px + .02, 1.81, .4, .004)
    g.set(CERAMIC, [1, 1, .96], C2).cyl([px, 1.08, .4], [px, 1.76, .4], .055, .055, 20)
    c.turning([px, 1.42, .4], () => {
      for (const [t, a0] of [[[.75, .06, .05], 0], [[.08, .16, .5], 3.1416]]) {
        g.set(PAPER, t, NO)
        g.sheet(4, 40, (u, v) => {
          const a = -(u * .85 + a0 + v * 14)
          return [px + Math.cos(a) * .0565, 1.085 + v * .67, .4 + Math.sin(a) * .0565]
        })
      }
    }, 'y', .8)
    g.set(CERAMIC, [.92, .92, .88], C2).slab(.12, 1, .04, .78, 1.03, .24, .008)
    for (let i = 0; i < 6; i++) {
      bottle(g, .19 + i * .1, 1.03, .13 + r.r(-.03, .03), r.r(.11, .2),
        r.pick([[.2, .5, .42], [.8, .55, .15], [.25, .4, .65], [.85, .8, .7]]))
    }
    g.set(CERAMIC, [.85, .8, .68], C2).lathe(.4, Y, .45, [[0, 0], [.055, 0], [.06, .07], [.054, .07], [.045, .02], [0,
      .02]], 16)
    g.set(TIMBER, WALNUT, NO).cyl([.42, .54, .45], [.46, .64, .47], .012, .009, 8)
    g.set(FABRIC, [.9, .85, .7], NO).blob(.41, .53, .45, .02, .03, .02, 8, .1)
    g.set(STEEL, CHROME, NO).slab(.6, Y, .42, .8, .506, .45, .001).slab(.62, Y, .5, .76, .512, .515, .002)
    g.set(CERAMIC, [.09, .08, .08], C2).slab(.12, Y, .56, .3, .508, .59, .002)
    for (let i = 0; i < 4; i++) {
      g.set(FABRIC, [.9, .92, .9], NO).slab(-1.12, Y + i * .035, .14, -.8, Y + .032 + i * .035, .36, .012)
    }
    g.set(PAPER, [1, .95, .82], { ...NO, ex: 99 }).slab(-1.14, 1.3, .031, -.84, 1.86, .036, .001)
    ;['CUT 4', 'SHAVE 3', 'CHILD 2', 'TALK 0'].forEach((s, i) =>
      text(g, s, -.99, 1.74 - i * .115, .037, .05, [1, .95, .82], { ink: 1, pad: 0 })
    )
  },
  PAWN(c, g, r) {
    shelf(g, 1.28, .3)
    shelf(g, 1.8, .26)
    let no = r.i(20, 80)
    const tag = (x, y, z) => card(g, x, y, z, 'NO ' + (no += r.i(1, 40)), .03)
    // a guitar
    g.push().move(-.86, Y, .3).rotX(-.16)
    g.set(TIMBER, [1.3, .7, .32], NO)
    body(g, 0, .02, 0, [[0, .001, .045], [.02, .11, .045], [.12, .165, .047], [.22, .13, .046], [.27, .105, .045], [.36,
      .125, .045], [.44, .07, .045], [.46, .001, .045]], 24)
    g.set(TIMBER, [.4, .26, .16], NO).slab(-.022, .4, .03, .022, .84, .055, .004).slab(-.034, .84, .02, .034, .98, .04,
      .004)
    g.set(CERAMIC, [.03, .025, .02], C2).cyl([0, .27, .046], [0, .27, .049], .045, .045, 20)
    g.set(STEEL, CHROME, NO)
    for (let i = 0; i < 6; i++) {
      g.cyl([-.015 + i * .006, .13, .06], [-.015 + i * .006, .86, .058], .0008, .0008, 3, false)
    }
    g.pop()
    tag(-.86, Y, .56)
    // a typewriter
    g.push().move(-.28, Y, .34).rotY(.3)
    g.set(PANEL, [.18, .22, .2], O).slab(-.17, 0, -.15, .17, .09, .16, .02).slab(-.17, .08, -.15, .17, .16, -.02, .02)
    g.set(RUBBER, [.2, .2, .2], NO).cyl([-.21, .175, -.09], [.21, .175, -.09], .022, .022, 12)
    g.set(PAPER, [1, .97, .88], { ...NO, ex: 1 }).slab(-.11, .18, -.1, .11, .36, -.097, 0)
    g.set(CERAMIC, [.9, .87, .78], C2)
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 9; i++) {
        g.cyl([-.13 + i * .031 + j * .006, .092 - j * .004, .02 + j * .032], [-.13 + i * .031 + j * .006,
          .104 - j * .004, .02 + j * .032], .011, .011, 8)
      }
    }
    g.pop()
    tag(-.28, Y, .58)
    // a radio
    g.push().move(.32, Y, .36).rotY(-.35)
    g.set(TIMBER, WALNUT, NO).slab(-.2, 0, -.09, .2, .24, .09, .03)
    g.set(FABRIC, [.8, .62, .35], NO).slab(-.17, .05, .088, .03, .21, .093, .002)
    g.set(CERAMIC, [1, .93, .75], C2).cyl([.11, .15, .088], [.11, .15, .094], .055, .055, 20)
    g.set(STEEL, BRASS, NO)
    for (const x of [.07, .15]) g.cyl([x, .05, .088], [x, .05, .108], .017, .015, 12)
    g.pop()
    tag(.32, Y, .56)
    g.set(TIMBER, WALNUT, NO).slab(.78, Y, .2, 1.04, Y + .06, .42, .01).slab(.81, Y + .06, .23, 1.01, Y + .44, .4, .02)
    g.set(CERAMIC, [1, .97, .88], C2).cyl([.91, Y + .31, .4], [.91, Y + .31, .406], .075, .075, 24)
    g.set(CERAMIC, [.05, .05, .06], C2).slab(.906, Y + .31, .406, .914, Y + .37, .409, 0).slab(.91, Y + .306, .406,
      .955, Y + .314, .409, 0)
    g.set(STEEL, BRASS, NO).cyl([.91, Y + .12, .4], [.91, Y + .12, .407], .03, .03, 16)
    tag(.91, Y, .56)
    // candlesticks, a camera
    for (const x of [-1.02, -.86]) {
      g.set(STEEL, BRASS, O).lathe(x, 1.28, .16, [[.05, 0], [.052, .012], [.014, .03], [.012, .1], [.02, .12], [.01,
        .15], [.024, .2], [.02, .21], [0, .21]], 14)
      g.set(CERAMIC, [.95, .92, .82], C2).cyl([x, 1.49, .16], [x, 1.49 + r.r(.03, .12), .16], .01, .009, 8)
    }
    tag(-.94, 1.28, .27)
    g.set(CERAMIC, [.1, .1, .1], C2).slab(-.6, 1.28, .1, -.42, 1.39, .18, .012)
    g.set(STEEL, CHROME, NO).cyl([-.51, 1.335, .18], [-.51, 1.335, .24], .038, .036, 18).slab(-.58, 1.39, .12, -.55,
      1.4, .16, .002)
    g.set(GLOW, [.02, .03, .06], C2).cyl([-.51, 1.335, .24], [-.51, 1.335, .241], .028, .028, 16)
    tag(-.51, 1.28, .28)
    for (let i = 0; i < 5; i++) {
      const x = -.12 + i * .1
      g.set(FABRIC, [.25, .06, .09], NO).slab(x - .04, 1.28, .12, x + .04, 1.31, .22, .012)
      g.set(STEEL, i & 1 ? CHROME : BRASS, NO)
      ring(g, x, 1.325, .17, .012, .0024, 14)
    }
    for (const x of [.52, .7, .88, 1.04]) {
      bottle(g, x, 1.28, .16, r.r(.14, .3), r.pick([[.25, .35, .6], [.8, .75, .62], [.55, .2, .15], [.2, .42, .36]]),
        r.r(.04, .07))
    }
    tag(.78, 1.28, .28)
    for (let i = 0; i < 7; i++) {
      const x = -1 + i * .33
      const k = r.i(0, 2)
      if (k === 0) {
        g.set(FABRIC, r.pick([[.4, .22, .12], [.16, .2, .28]]), NO).slab(x - .13, 1.8, .06, x + .13, 1.98, .22, .025)
        g.set(STEEL, BRASS, NO).slab(x - .02, 1.96, .22, x + .02, 1.985, .226, .002).tube(
          curve([[x - .04, 1.98, .14], [x - .03, 2.015, .14], [x + .03, 2.015, .14], [x + .04, 1.98, .14]], 8),
          .007,
          6
        )
      } else if (k === 1) {
        g.set(TIMBER, WALNUT, NO).slab(x - .1, 1.8, .06, x + .1, 2.06, .075, .004)
        g.set(PAPER, [1, .96, .86], { ...NO, ex: r.i(8, 15) }).slab(x - .08, 1.82, .075, x + .08, 2.04, .077, 0)
      } else {
        g.set(CERAMIC, r.pick([[.3, .45, .55], [.8, .7, .5]]), C2).lathe(x, 1.8, .14, [[0, 0], [.05, 0], [.085, .08], [
          .07,
          .15
        ], [.035, .19], [.05, .22], [.042, .22], [0, .18]], 20)
      }
    }
  },
  OPTICIAN(c, g, r) {
    g.set(PAPER, [1, .98, .92], { ...NO, ex: 99 }).slab(-1.1, 1.1, .031, -.55, 2.1, .036, .001)
    text(g, ' ', -.825, 1.6, .0364, .99, [1, .98, .92], { ink: 1, pad: 0, width: .54 })
    ;['E', 'F P', 'T O Z', 'L P E D', 'P E C F D'].forEach((s, i) =>
      text(g, s, -.825, [1.93, 1.71, 1.55, 1.42, 1.32][i], .037, [.2, .14, .1, .07, .05][i], [1, .98, .92], { ink: 1,
        pad: 0 })
    )
    const spec = (x, y, z, k, t) => {
      g.push().move(x, y, z)
      g.set(CERAMIC, t, C2)
      for (const s of [-1, 1]) {
        ring(g, s * .034 * k, .03 * k, 0, .025 * k, .0026 * k, 18)
        g.cyl([s * .058 * k, .038 * k, 0], [s * .062 * k, .038 * k, -.1 * k], .002 * k, .002 * k, 5, false)
      }
      g.tube(curve([[-.01 * k, .034 * k, 0], [0, .04 * k, .002], [.01 * k, .034 * k, 0]], 6), .0022 * k, 5)
      g.pop()
    }
    spec(.45, 1.62, .1, 7, [.6, .12, .08])
    shelf(g, 1.12, .32)
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < 9 - s * 3; i++) {
        const x = (s ? -.32 : -1.04) + i * .26
        const y = s ? 1.12 : Y
        const z = s ? .2 : .42
        g.set(TIMBER, WALNUT, NO).slab(x - .045, y, z - .04, x + .045, y + .07, z + .0, .008)
        spec(x, y + .06, z + .012, 1.15, r.pick([[.1, .08, .08], [.5, .26, .1], [.62, .5, .2], [.3, .1, .12]]))
      }
    }
  },
  REPAIRS(c, g, r) {
    shelf(g, 1.3, .32)
    shelf(g, 1.78, .26)
    // a radio with its back off
    g.push().move(-.8, Y, .34).rotY(.25)
    g.set(TIMBER, WALNUT, NO).slab(-.24, 0, -.12, .24, .02, .14, .003).slab(-.24, .28, -.12, .24, .3, .14, .003).slab(
      -.24,
      .02,
      -.12,
      -.22,
      .28,
      .14,
      .003
    ).slab(.22, .02, -.12, .24, .28, .14, .003)
    g.set(PANEL, [.3, .42, .32], NO).slab(-.2, .03, -.08, .2, .035, .1, .001)
    for (let i = 0; i < 5; i++) {
      const x = -.16 + i * .08
      g.set(GLOW, [.14, .12, .1], C2).lathe(x, .035, r.r(-.05, .06), [[.018, 0], [.02, .05], [.014, .075], [0, .085]],
        12)
      g.set(STEEL, CHROME, NO).cyl([x, .035, 0], [x, .05, 0], .017, .017, 10)
    }
    g.set(RUBBER, [2.6, .5, .3], NO).tube(
      curve([[-.1, .04, .08], [-.02, .09, .16], [.12, .02, .2], [.2, .005, .24]], 12),
      .003,
      5
    )
    g.pop()
    // a fan
    g.push().move(-.12, Y, .36)
    g.set(STEEL, [1.1, 1.1, 1.12], O).lathe(0, 0, 0, [[.09, 0], [.085, .02], [.02, .04], [.015, .16], [0, .16]], 18)
    ring(g, 0, .28, .02, .13, .004, 26)
    ring(g, 0, .28, .02, .08, .002, 20)
    g.set(PANEL, [.35, .5, .5], O)
    for (let i = 0; i < 4; i++) {
      g.push().move(0, .28, 0).rotZ(i * 1.5708).rotY(.45).slab(-.03, .02, -.002, .035, .115, .002, .002).pop()
    }
    g.cyl([0, .28, -.07], [0, .28, .005], .035, .03, 14)
    g.pop()
    g.set(STEEL, CHROME, O).slab(.26, Y, .24, .58, Y + .2, .42, .04)
    g.set(CERAMIC, [.05, .05, .05], C2).slab(.31, Y + .196, .28, .53, Y + .203, .3, 0).slab(.31, Y + .196, .35, .53,
      Y + .203, .37, 0).slab(.58, Y + .1, .31, .61, Y + .125, .35, .004)
    card(g, .42, Y, .5, 'READY', .035)
    g.set(PANEL, [.6, .16, .1], O).slab(.76, Y, .2, 1.1, Y + .15, .42, .012)
    g.set(STEEL, [.7, .7, .7], O).tube(
      curve([[.82, Y + .15, .31], [.84, Y + .21, .31], [1.02, Y + .21, .31], [1.04, Y + .15, .31]], 8),
      .008,
      6
    )
    for (let i = 0; i < 6; i++) {
      const x = -1 + i * .4
      const R = r.r(.07, .11)
      g.set(TIMBER, WALNUT, NO).cyl([x, 1.3 + R, .1], [x, 1.3 + R, .17], R, R, 24)
      g.set(CERAMIC, [1, .96, .85], C2).cyl([x, 1.3 + R, .17], [x, 1.3 + R, .173], R * .86, R * .86, 24)
      const a = r.r(0, 6)
      const b = r.r(0, 6)
      g.set(CERAMIC, [.05, .05, .06], C2).cyl([x, 1.3 + R, .175], [x + Math.sin(a) * R * .5,
        1.3 + R + Math.cos(a) * R * .5, .175], .004, .003, 4).cyl([x, 1.3 + R, .176], [x + Math.sin(b) * R * .75,
          1.3 + R + Math.cos(b) * R * .75, .176], .003, .002, 4)
    }
    for (let x = -1.1; x < 1; x += .3) {
      g.set(PAPER, r.pick([[.8, .66, .45], [.7, .6, .45]]), NO).slab(x, 1.78, .05, x + .26, 1.78 + r.r(.12, .26), .24,
        .005)
      card(g, x + .13, 1.8, .243, String(r.i(100, 999)), .04)
    }
  },
  SWEETS(c, g, r) {
    const jar = (x, y, z, h, R) => {
      const t = r.pick([[.85, .12, .1], [.95, .7, .1], [.3, .65, .25], [.9, .45, .6], [.95, .92, .85], [.45, .22, .12]])
      const u = r.chance(.4) ? [.95, .9, .85] : t
      const f = r.r(.8, .96)
      let n = 0
      for (let q = .025; q < h * f; q += .036) {
        for (let i = 0; i < 9; i++) {
          const a = i * .698 + q * 20
          g.set(CERAMIC, n++ % 3 ? t : u, C2).blob(x + Math.cos(a) * (R - .022), y + q, z + Math.sin(a) * (R - .022),
            .021, .019, .021, 6, 0)
        }
      }
      g.set(CERAMIC, u, C2).cyl([x, y + h * f - .02, z], [x, y + h * f - .005, z], R - .03, R - .03, 12)
      g.set(STEEL, [1.2, 1.3, 1.3], NO)
      ring(g, x, y + .006, z, R, .004, 20, 1)
      ring(g, x, y + h, z, R * .85, .006, 20, 1)
      g.set(STEEL, r.pick([BRASS, [1.2, .3, .2]]), O).lathe(x, y + h, z, [[R * .9, 0], [R * .9, .025], [R * .3, .04], [
        .012,
        .045
      ], [.018, .065], [0, .07]], 18)
    }
    shelf(g, 1.15, .32)
    shelf(g, 1.68, .28)
    for (let i = 0; i < 7; i++) jar(-1.02 + i * .34, 1.15, .18, r.r(.2, .28), .085)
    for (let i = 0; i < 6; i++) jar(-.95 + i * .38, 1.68, .16, r.r(.2, .3), .08)
    for (let i = 0; i < 4; i++) {
      const x = -.9 + i * .36
      g.set(TIMBER, [1.2, .82, .5], O).slab(x - .15, Y, .3, x + .15, Y + .05, .6, .006)
      for (let j = 0; j < 20; j++) {
        g.set(PAPER, [[.85, .2, .15], [.95, .75, .2], [.4, .6, .3], [.6, .4, .7]][(i + (j % 5 === 0)) % 4], NO).blob(
          x + r.r(-.12, .12),
          Y + .06,
          .45 + r.r(-.12, .12),
          .02,
          .014,
          .014,
          6,
          .1
        )
      }
    }
    g.set(PANEL, [.6, .14, .1], O).slab(.66, Y, .3, 1.02, Y + .12, .56, .03)
    g.set(STEEL, BRASS, O).cyl([.84, Y + .12, .43], [.84, Y + .34, .43], .014, .014, 8).slab(.64, Y + .33, .42, 1.04,
      Y + .345, .44, .003)
    for (const s of [-1, 1]) {
      g.lathe(.84 + s * .19, Y + .2, .43, [[0, 0], [.07, .008], [.085, .03], [.08, .03], [0, .012]], 20).cyl([
        .84 + s * .19,
        Y + .22,
        .43
      ], [.84 + s * .19, Y + .33, .43], .002, .002, 4, false)
    }
  },
  TOYS(c, g, r) {
    shelf(g, 1.2, .32)
    shelf(g, 1.72, .28)
    const bear = (x, y, z, k, t) => {
      g.push().move(x, y, z).rotY(r.r(-.4, .4))
      g.set(FABRIC, t, NO).blob(0, .12 * k, 0, .085 * k, .1 * k, .075 * k, 14, .02).blob(0, .265 * k, .01, .07 * k,
        .065 * k, .062 * k, 14, .02)
      for (const s of [-1, 1]) {
        g.blob(s * .052 * k, .322 * k, 0, .026 * k, .026 * k, .014 * k, 9, 0).blob(s * .09 * k, .16 * k, .03 * k,
          .028 * k, .065 * k, .03 * k, 10, 0).blob(s * .06 * k, .032 * k, .085 * k, .034 * k, .034 * k, .07 * k, 10, 0)
      }
      g.set(FABRIC, t.map(v => Math.min(1.3, v * 1.5)), NO).blob(0, .248 * k, .06 * k, .03 * k, .025 * k, .025 * k, 10,
        0)
      g.set(CERAMIC, [.03, .025, .02], C2).blob(0, .258 * k, .084 * k, .009 * k, .007 * k, .006 * k, 7, 0)
      for (const s of [-1, 1]) {
        g.blob(s * .026 * k, .285 * k, .064 * k, .007 * k, .008 * k, .005 * k, 7, 0)
      }
      g.pop()
    }
    bear(-.9, Y, .36, 1.35, [.72, .46, .24])
    bear(-.5, Y, .4, .9, [.55, .52, .48])
    for (let i = 0; i < 6; i++) {
      const y = Y + (i > 3 ? .16 : i > 1 ? .08 : 0) + (i === 5 ? .08 : 0)
      const x = .02 + (i % 2) * .09 + (i > 3 ? .03 : 0) - (i > 1 && i < 4 ? .01 : 0)
      g.set(TIMBER, [[1.5, .4, .25], [.4, .75, 1.1], [1.5, 1.1, .3], [.6, 1, .45]][i % 4], NO).slab(x - .038, y, .38,
        x + .038, y + .076, .456, .004)
      text(g, 'ABCDEF'[i], x, y + .038, .457, .05, [1, .95, .85], { ink: 1, pad: .02 })
    }
    g.push().move(.68, Y, .4)
    ring(g, 0, .008, 0, .4 * .8, .004, 30, 1)
    g.set(PANEL, [.62, .12, .08], NO).slab(-.2, .05, .28, .02, .13, .36, .008).cyl([-.12, .13, .32], [.02, .13, .32],
      .034, .034, 14)
    g.set(CERAMIC, [.1, .1, .1], C2).cyl([0, .15, .32], [0, .22, .32], .012, .018, 10)
    for (const x of [-.16, -.06, .0]) {
      for (const s of [.275, .365]) {
        g.cyl([x, .035, s - .004], [x, .035, s + .004], .03, .03, 14)
      }
    }
    g.set(PANEL, [.2, .4, .3], NO).slab(.06, .05, .28, .24, .12, .36, .008)
    g.pop()
    for (let i = 0; i < 5; i++) {
      const x = -.95 + i * .46
      const k = r.i(0, 3)
      const t = r.pick([[.85, .2, .14], [.2, .5, .75], [.95, .75, .2], [.4, .7, .4]])
      if (k === 0) {
        bear(x, 1.2, .16, .85, r.pick([[.6, .38, .2], [.85, .78, .66]]))
      } else if (k === 1) {
        g.set(CERAMIC, t, C2).blob(x, 1.31, .16, .11, .11, .11, 18, 0)
        g.set(CERAMIC, [1, .97, .9], C2)
        ring(g, x, 1.31, .16, .11, .005, 24, 1)
      } else if (k === 2) {
        g.set(TIMBER, [1.4, 1, .6], NO).lathe(x, 1.2, .16, [[.05, 0], [.052, .01], [.012, .02], [.012, .2], [0, .2]],
          14)
        for (let j = 0; j < 5; j++) {
          g.set(CERAMIC, [[.85, .2, .14], [.95, .6, .15], [.95, .85, .25], [.4, .7, .35], [.25, .45, .75]][j], C2).cyl([
            x,
            1.222 + j * .032,
            .16
          ], [x, 1.25 + j * .032, .16], .075 - j * .009, .073 - j * .009, 18)
        }
      } else {
        g.set(PANEL, t, NO).slab(x - .13, 1.235, .1, x + .13, 1.3, .22, .02).slab(x - .06, 1.3, .11, x + .08, 1.36, .21,
          .02)
        g.set(CERAMIC, [.08, .08, .08], C2)
        for (const q of [-.08, .08]) {
          for (const s of [.095, .225]) {
            g.cyl([x + q, 1.232, s - .008], [x + q, 1.232, s + .008], .032, .032, 14)
          }
        }
      }
    }
    for (let x = -1.1; x < 1; x += .32) {
      const h = r.r(.14, .3)
      const t = r.pick([[.85, .3, .2], [.25, .5, .7], [.95, .8, .35]])
      g.set(PAPER, t, NO).slab(x, 1.72, .05, x + .27, 1.72 + h, .22, .004)
      g.set(PAPER, [1, .95, .85], { ...NO, ex: r.i(8, 15) }).slab(x + .03, 1.74, .22, x + .24, 1.7 + h, .222, 0)
    }
  },
  RECORDS(c, g, r) {
    for (const y of [Y + .02, 1.14, 1.72]) {
      if (y > .6) shelf(g, y, .2)
      for (let i = 0; i < 6; i++) {
        if (r.chance(.15) || y < .6 && i > 3) continue
        const x = -1 + i * .4
        g.push().move(x, y, y < .6 ? .34 : .13).rotX(-.16)
        g.set(PAPER, r.pick([[.85, .35, .2], [.2, .4, .5], [.9, .78, .4], [.3, .28, .34], [.92, .88, .78]]), NO).slab(
          -.155,
          0,
          0,
          .155,
          .31,
          .006,
          .001
        )
        g.set(PAPER, [1, .95, .86], { ...NO, ex: r.i(8, 15) }).slab(-.13, .05, .006, .13, .29, .0075, 0)
        if (r.chance(.35)) {
          g.set(CERAMIC, [.03, .03, .035], C2).cyl([.09, .16, -.004], [.09, .16, -.001], .15, .15, 30)
          g.set(PAPER, [.8, .2, .12], NO).cyl([.09, .16, -.001], [.09, .16, 0], .05, .05, 16)
        }
        g.pop()
      }
    }
    g.push().move(.82, Y, .4)
    g.set(TIMBER, WALNUT, NO).slab(-.2, 0, -.18, .2, .13, .18, .012)
    g.set(CERAMIC, [.03, .03, .035], C2).cyl([0, .135, .02], [0, .142, .02], .15, .15, 30)
    g.set(PAPER, [.8, .2, .12], NO).cyl([0, .142, .02], [0, .143, .02], .05, .05, 16)
    g.set(STEEL, BRASS, O).tube(curve([[.05, .16, .06], [.17, .2, -.02], [.17, .3, -.12], [.05, .42, -.1]], 12), .012,
      8)
    g.push().move(.05, .42, -.1).rotX(1.1).lathe(0, 0, 0, [[.014, 0], [.03, .1], [.07, .18], [.16, .25], [.2, .262], [
      .156,
      .245
    ], [.064, .17], [.024, .1]], 24).pop()
    g.pop()
  },
  BOOKS(c, g, r) {
    for (const y of [1.08, 1.5, 1.92]) {
      shelf(g, y, .26)
      for (let x = -1.14; x < 1.08;) {
        const w = r.r(.02, .055)
        const h = r.r(.2, .31)
        g.set(PAPER,
          r.pick([[.55, .14, .1], [.16, .3, .32], [.75, .62, .35], [.2, .22, .34], [.38, .4, .24], [.85, .8, .68]]), {
          ...NO,
          ex: 99
        }).slab(x, y, .05, x + w - .002, y + h, .05 + h * .7, .003)
        if (w > .035) {
          g.set(STEEL, BRASS, NO).slab(x + .004, y + h * .72, .05 + h * .7, x + w - .006, y + h * .76, .051 + h * .7, 0)
        }
        x += r.chance(.05) ? w + .16 : w
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = -.92 + i * .46
      const t = r.pick([[.62, .16, .12], [.18, .36, .4], [.8, .66, .34], [.26, .26, .4]])
      g.push().move(x, Y, .44).rotX(-.3)
      g.set(PAPER, [1, .97, .86], NO).slab(-.095, .005, -.02, .1, .285, .006, .001)
      g.set(PAPER, t, { ...NO, ex: 99 }).slab(-.1, 0, .006, .102, .29, .01, .001)
      g.set(PAPER, [1, .95, .85], { ...NO, ex: r.i(8, 15) }).slab(-.07, .07, .01, .07, .25, .0112, 0)
      g.pop()
    }
    for (let i = 0; i < 6; i++) {
      g.set(PAPER, r.pick([[.55, .14, .1], [.2, .3, .4], [.8, .7, .5]]), { ...NO, ex: 99 }).slab(-.16 + r.r(-.01, .01),
        Y + i * .035, .56, .08, Y + .033 + i * .035, .72, .003)
    }
  },
  CLOCKS(c, g, r) {
    shelf(g, 1.02, .3)
    const t0 = r.r(0, 12)
    const face = (x, y, z, R) => {
      const t = r.chance(.6) ? t0 : r.r(0, 12)
      const a = t / 12 * 6.28319
      const b = t % 1 * 6.28319
      g.set(CERAMIC, [1, .97, .88], C2).cyl([x, y, z], [x, y, z + .004], R, R, 28)
      g.set(CERAMIC, [.05, .05, .06], C2)
      for (let i = 0; i < 12; i++) {
        const q = i * .5236
        g.push().move(x + Math.sin(q) * R * .82, y + Math.cos(q) * R * .82, z + .004).rotZ(-q).slab(-R * .02, -R * .08,
          0, R * .02, R * .08, .001, 0).pop()
      }
      g.cyl([x, y, z + .007], [x + Math.sin(a) * R * .5, y + Math.cos(a) * R * .5, z + .007], R * .035, R * .02, 4).cyl(
        [x, y, z + .009],
        [x + Math.sin(b) * R * .78, y + Math.cos(b) * R * .78, z + .009],
        R * .025,
        R * .015,
        4
      )
    }
    for (const [x, y] of [[-.95, 1.8], [-.5, 1.62], [-.05, 1.86], [.42, 1.6], [.9, 1.82], [-.98, 1.36], [.02, 1.38], [
      .92,
      1.36
    ]]) {
      const R = r.r(.11, .17)
      const k = r.i(0, 2)
      const w = r.pick([WALNUT, [1.3, .9, .55], [.5, .3, .2]])
      if (k === 0) {
        g.set(TIMBER, w, NO).cyl([x, y, .03], [x, y, .08], R * 1.15, R * 1.15, 28)
        g.set(STEEL, BRASS, NO)
        ring(g, x, y, .083, R * 1.02, .007, 28)
      } else if (k === 1) {
        g.set(TIMBER, w, NO)
        g.push().move(x, y, .055)
        for (let i = 0; i < 2; i++) {
          g.push().rotZ(i * .7854).slab(-R, -R, -.025, R, R, .025, .006).pop()
        }
        g.pop()
      } else {
        g.set(STEEL, CHROME, NO).cyl([x, y, .03], [x, y, .08], R * 1.08, R * 1.08, 28)
      }
      face(x, y, .08, R)
    }
    for (let i = 0; i < 4; i++) {
      const x = -.9 + i * .6
      if (i & 1) {
        g.set(TIMBER, WALNUT, NO).slab(x - .2, Y, .3, x + .2, Y + .05, .5, .01).slab(x - .13, Y + .05, .32, x + .13,
          Y + .26, .48, .04)
        face(x, Y + .16, .48, .08)
      } else {
        g.set(STEEL, BRASS, NO).cyl([x, Y + .11, .38], [x, Y + .11, .44], .075, .075, 22)
        for (const s of [-1, 1]) {
          g.cyl([x + s * .04, Y, .41], [x + s * .05, Y + .05, .41], .007, .007, 6).blob(x + s * .045, Y + .195, .41,
            .032, .025, .032, 12, 0)
        }
        face(x, Y + .11, .44, .066)
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = -.9 + i * .45
      g.set(FABRIC, [.2, .1, .1], NO).slab(x - .05, 1.02, .12, x + .05, 1.06, .24, .015)
      g.set(STEEL, i & 1 ? CHROME : BRASS, NO).cyl([x, 1.062, .18], [x, 1.07, .18], .024, .024, 16)
      ring(g, x, 1.066, .212, .008, .002, 10, 1)
    }
  },
  FLOWERS(c, g, r) {
    for (let s = 0; s < 3; s++) {
      const y = Y + s * .26
      const z = .56 - s * .2
      if (s) g.set(TIMBER, [1.15, .78, .48], O).slab(-1.18, Y, .04, 1.18, y, z + .09, .006)
      for (let i = 0; i < 6; i++) {
        const x = -1 + i * .4 + r.r(-.05, .05)
        const R = r.r(.055, .08)
        const dead = r.chance(.45)
        g.set(CERAMIC, r.pick([[.8, .4, .22], [.75, .36, .2], [.4, .5, .5]]), O).lathe(x, y, z, [[R * .7, 0], [R,
          R * 1.7], [R * 1.12, R * 1.7], [R * 1.12, R * 2.05], [R * .95, R * 2.05], [R * .9, R * 1.8], [0, R * 1.8]],
          18)
        g.set(DIRT, [1, 1, 1], NO).cyl([x, y + R * 1.8, z], [x, y + R * 1.84, z], R * .9, R * .9, 14)
        if (!dead) {
          c.plant([x, y + R * 1.8, z], r.r(.14, .24))
        } else {
          g.set(M.BARK, [1.4, 1.1, .7], NO)
          for (let j = 0; j < 4; j++) {
            const a = r.r(0, 6.28)
            const l = r.r(.06, .16)
            g.tube(
              curve([[x, y + R * 1.8, z], [x + Math.cos(a) * l * .4, y + R * 1.8 + l, z + Math.sin(a) * l * .4], [
                x + Math.cos(a) * l,
                y + R * 1.8 + l * .7,
                z + Math.sin(a) * l
              ]], 6),
              q => .003 - q * .002,
              4
            )
          }
        }
      }
    }
    g.set(STEEL, [.9, 1.05, 1], O).lathe(.95, 1.5, .3, [[.07, 0], [.075, .17], [.065, .18], [.06, .02], [0, .02]], 18)
      .cyl([1.02, 1.54, .3], [1.14, 1.7, .3], .01, .012, 8)
  },
  SEEDS(c, g, r) {
    shelf(g, 1.16, .24)
    shelf(g, 1.62, .22)
    const K = ['BEAN', 'PEA', 'OAT', 'BEET', 'LEEK', 'DILL', 'KALE', 'CORN']
    for (const y of [1.16, 1.62]) {
      for (let i = 0; i < 9; i++) {
        if (r.chance(.25)) continue
        const x = -1.04 + i * .26
        const t = r.pick([[.9, .84, .66], [.75, .82, .6], [.95, .75, .5]])
        const s = r.pick(K)
        for (let j = r.i(1, 3); j--;) {
          g.push().move(x + j * .008, y, .14 - j * .02).rotX(-.14)
          g.set(PAPER, t, { ...NO, ex: 99 }).slab(-.07, 0, 0, .07, .21, .005, .001)
          if (!j) {
            text(g, s, 0, .175, .0055, .035, t, { ink: 1, pad: 0 })
            g.set(PAPER, [.35, .55, .25], NO).leaf([0, .05, .008], [.1, 1, .02], .09, .05, .1, 3, 0).leaf([0, .05,
              .008], [-.6, 1, .02], .07, .04, .1, 3, 0)
          }
          g.pop()
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = -.95 + i * .47
      const t = r.pick([[1.1, .8, .45], [.55, .35, .2], [1, .95, .8], [.6, .62, .3]])
      g.set(FABRIC, [.72, .6, .4], NO)
      body(g, x, Y, .4, [[0, .13, .13], [.06, .17, .16], [.2, .165, .155], [.27, .175, .165], [.29, .165, .155], [.26,
        .145, .135]], 18)
      g.set(DIRT, t.map(v => v * 3), NO).blob(x, Y + .235, .4, .145, .05, .135, 14, .06, true)
      card(g, x, Y + .28, .42, r.pick(K), .035)
    }
  }
}

export function shopWindow(c, r, name) {
  const { g } = c
  const was = [g.solid, c.r]
  g.solid = false
  c.r = r
  SHOP[name](c, g, r)
  ;[g.solid, c.r] = was
}

// A pressure suit hanging from its rack: hard chest, bellows at the joints, metal rings where the gloves, boots and
// helmet lock on. Feet at the origin
export function helmet(g) { // its neck ring at 1.5, where a suit has it
  const RINGS = [1.3, 1.3, 1.32]
  const S = { rust: .25, grow: .06 }
  g.set(STEEL, RINGS, S).cyl([0, 1.5, 0], [0, 1.545, 0], .137, .137, 28)
  g.set(CERAMIC, [.95, .95, .92], { rust: .1, grow: .1, ex: 4 }).blob(0, 1.68, -.012, .158, .172, .165, 26, 0)
  g.set(CERAMIC, [.07, .075, .085], C2).blob(0, 1.69, .03, .13, .122, .142, 24, 0)
  g.set(GLOW, [.03, .022, .008], NO).blob(0, 1.69, .0365, .1275, .117, .1385, 24, 0)
  g.set(CERAMIC, [.85, .85, .82], C2).tube(Array.from({ length: 29 }, (_, i) => {
    const a = i * .2244
    return [Math.cos(a) * .134, 1.69 + Math.sin(a) * .124, .085 - .035 * Math.abs(Math.cos(a))]
  }), .009, 7)
  for (const s of [-1, 1]) {
    g.set(CERAMIC, [.3, .31, .33], C2).slab(s * .165 - .022, 1.7, -.02, s * .165 + .022, 1.77, .07, .012)
    g.set(GLOW, [.5, .5, .45], NO).cyl([s * .165, 1.735, .07], [s * .165, 1.735, .073], .017, .017, 12)
  }
}

export function suit(g, r, t) {
  const o = { rust: 0, grow: .1 }
  const RINGS = [1.3, 1.3, 1.32]
  const S = { rust: .25, grow: .06 }
  const band = r.pick([[.75, .1, .07], [.1, .25, .5], [.85, .5, .1], null])
  const pleat = (a, b, k, n) => q => q > a && q < b ? k * (.5 + .5 * Math.cos((q - a) / (b - a) * n * 6.28319)) : 0
  g.set(FABRIC, t, o)
  body(g, 0, .8, 0, [[0, .115, .1], [.05, .175, .135], [.14, .195, .145], [.22, .18, .135], [.235, .17, .13]], 24)
  const knee = pleat(.42, .66, .011, 5)
  const ankle = pleat(.84, .95, .008, 3)
  const elbow = pleat(.38, .62, .009, 5)
  const shd = pleat(.06, .24, .01, 3)
  for (const s of [-1, 1]) {
    const b = r.r(-.02, .03)
    g.set(FABRIC, t, o).tube(
      curve([[s * .085, .95, 0], [s * .1, .72, .01], [s * .112, .46, .035 + b], [s * .118, .2, .01]], 40),
      q => .102 - q * .026 + knee(q) + ankle(q),
      16
    )
    if (band) {
      g.set(FABRIC, band, o).cyl([s * .1, .69, .012], [s * .102, .64, .016], .095, .094, 18, false)
    }
    g.set(STEEL, RINGS, S).cyl([s * .118, .2, .01], [s * .118, .225, .01], .082, .082, 20)
    g.set(FABRIC, t.map(v => v * .82), o)
    body(g, s * .118, .02, .01, [[0, .058, .13, .045], [.05, .062, .13, .045], [.09, .062, .105, .025], [.13, .066,
      .078, 0], [.185, .073, .073]], 18)
    g.set(RUBBER, [.9, .9, .92], o)
    body(g, s * .118, 0, .01, [[0, .06, .134, .045], [.02, .067, .14, .045], [.032, .066, .138, .045], [.033, .05, .11,
      .045]], 18)
    const A = curve([[s * .17, 1.36, 0], [s * .27, 1.28, .015], [s * .325, 1.05, .03 + b], [s * .305, .82, .1]], 40)
    g.set(FABRIC, t, o).tube(A, q => .088 - q * .03 + elbow(q) + shd(q), 14)
    if (band) {
      const p = A[13]
      const q = A[15]
      g.set(FABRIC, band, o).cyl(p, q, .083, .082, 18, false)
    }
    const e = A[A.length - 1]
    const d = A[A.length - 4]
    const v = e.map((x, i) => (x - d[i]) / Math.hypot(e[0] - d[0], e[1] - d[1], e[2] - d[2]))
    const at = k => e.map((x, i) => x + v[i] * k)
    g.set(STEEL, RINGS, S).cyl(at(-.01), at(.018), .063, .063, 18)
    // gloves with the fingers a little bent
    g.set(FABRIC, [.34, .35, .37], o).tube([at(.015), at(.045), at(.075), at(.115), at(.14)], q =>
      .05 - Math.abs(q - .55) * .022, 12, true)
    for (let f = 0; f < 4; f++) {
      const k = (f - 1.5) * .021
      const a = at(.125)
      const n = at(.175)
      const w = at(.212)
      g.tube(
        curve([[a[0], a[1], a[2] + k], [n[0], n[1], n[2] + k * 1.1 + .006], [w[0] - s * .016, w[1], w[2] + k + .012]],
          6),
        .0125,
        7,
        true
      )
    }
    {
      const a = at(.06)
      const n = at(.11)
      const w = at(.145)
      g.tube(
        curve([[a[0] - s * .02, a[1], a[2] + .035], [n[0] - s * .03, n[1], n[2] + .058], [w[0] - s * .03, w[1],
          w[2] + .056]], 6),
        .0135,
        7,
        true
      )
    }
  }
  g.set(STEEL, RINGS, S)
  for (const [y, a, b] of [[1.035, .176, .134]]) {
    g.tube(Array.from({ length: 29 }, (_, i) => [Math.cos(i * .2244) * a, y, Math.sin(i * .2244) * b]), .013, 8)
  }
  g.set(CERAMIC, [t[0] * .72, t[1] * .72, t[2] * .72].map(v => Math.min(.98, v)), { rust: .1, grow: .12, ex: 4 })
  body(g, 0, 1.045, 0, [[0, .172, .13], [.06, .185, .14], [.2, .225, .16], [.3, .235, .155], [.39, .21, .135], [.45,
    .15, .125], [.475, .125, .12]], 28)
  helmet(g)
  g.set(CERAMIC, [.9, .9, .87], { rust: .2, grow: .12, ex: 4 }).slab(-.2, 1, -.29, .2, 1.58, -.12, .05)
  g.set(PANEL, [.35, .37, .4], S).slab(-.12, 1.13, .13, .12, 1.3, .205, .015)
  g.set(STEEL, RINGS, S).cyl([-.07, 1.25, .205], [-.07, 1.25, .222], .02, .018, 12).cyl([.0, 1.25, .205], [.0, 1.25,
    .216], .014, .012, 10)
  g.set(PAPER, [1, 1, .95], { ...NO, ex: 3 }).cyl([.07, 1.25, .205], [.07, 1.25, .209], .026, .026, 14)
  g.set(CERAMIC, [.75, .1, .07], C2).slab(-.09, 1.155, .205, -.05, 1.185, .215, .003)
  g.set(CERAMIC, [.9, .75, .15], C2).slab(-.03, 1.155, .205, .01, 1.185, .215, .003)
  text(g, 'S' + r.i(10, 99), .06, 1.17, .2065, .03, [.9, .9, .85], { ink: 1, pad: .05 })
  g.set(RUBBER, [1.1, 1.1, 1.15], NO)
  for (const s of [-1, 1]) {
    g.tube(curve([[s * .09, 1.17, .17], [s * .2, 1.13, .2], [s * .245, 1.24, .1], [s * .2, 1.36, -.12]], 16), .0125, 8)
  }
  g.set(FABRIC, [.3, .3, .33], NO)
  for (const s of [-1, 1]) {
    g.tube(curve([[s * .13, 1.055, .125], [s * .15, 1.3, .163], [s * .14, 1.46, .1], [s * .13, 1.5, -.1]], 14), .013, 5)
  }
}
