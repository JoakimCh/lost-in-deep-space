// The robots' own bay: docks where they charge, shells, wheels and brushes on the wall, and a low table where the arm
// on the rail mends one of them
// (game/railarm.js). The ship's own tech, so white and orderly; the rust comes from the condition of the room. The plan
// puts one on every deck.
import { M, curve } from './geo.js'
import { PROPS } from './props.js'
import { scrubber, gardener, collector } from './bots.js'
import { text } from './signs.js'

const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC } = M
const SHELL = [.92, .92, .89]
const S2 = { rust: .06, grow: .04, ex: 2 }
const BLACK = [.035, .038, .042]
const O = { rust: .3, grow: .05 }
const light = (g, on, col) =>
  g.set(on ? LAMP : GLOW, on ? col : col.map(v => v * .06), { ex: on ? 1 : 0, rust: 0, grow: 0 })
const robot = (g, k, on) =>
  k === 0 ? scrubber(g, on) : k === 1 ? gardener(g, undefined, undefined, on) : collector(g, undefined, on)

Object.assign(PROPS, {
  dock(c) { // three berths side by side under one white hood, a number over each
    const { g, r } = c
    const live = !c.cut
    const W = 1.32
    const n = 3
    const w = W * 2 / n
    const was = g.solid
    g.solid = false
    g.set(CERAMIC, SHELL, S2).slab(-W, 0, .02, W, 1.15, .09, .02).slab(-W, 1.03, .05, W, 1.15, .34, .03)
    g.set(RUBBER, [.3, .31, .32], O).slab(-W, 0, .08, W, .022, .98, .006)
    for (let i = 0; i <= n; i++) {
      g.set(CERAMIC, SHELL, S2).slab(-W + i * w - .03, 0, .05, -W + i * w + .03, 1.05, .3, .02)
    }
    for (let i = 0; i < n; i++) {
      const x = -W + (i + .5) * w
      const state = r.f()
      const kind = r.i(0, 2)
      const here = state < .62
      const on = live && state < .45 ? 1 : 0
      // the two contacts
      g.set(CERAMIC, BLACK, S2).slab(x - .3, .1, .085, x + .3, .44, .1, .006)
      g.set(STEEL, [1.5, 1.15, .6], { rust: .1, grow: 0 })
      for (const s of [-1, 1]) {
        g.slab(x + s * .09 - .035, .15, .1, x + s * .09 + .035, .19, .125, .004)
      }
      g.set(CERAMIC, [.9, .5, .08], S2).slab(x - .3, .0225, .93, x + .3, .024, .965, 0)
      text(g, String(i + 1), x - .22, 1.09, .342, .08, [.1, .11, .11], { ink: 1, pad: 0 })
      light(g, live, on ? [.25, .95, .45] : here ? [1, .5, .12] : [.35, .6, .7]).slab(x - .06, 1.08, .34, x + .24, 1.1,
        .343, .001)
      if (here) {
        g.push().move(x + r.r(-.02, .02), .022, .46).rotY(r.r(-.04, .04))
        robot(g, kind, on)
        g.pop()
      } // a cable nobody hung up
      else if (r.chance(.4)) {
        g.set(RUBBER, [.16, .16, .17], O).tube(
          curve([[x, .7, .1], [x + .05, .42, .2], [x - .1, .06, .36], [x + .12, .035, .52]], 14),
          .012,
          7
        )
      }
      g.set(RUBBER, [.16, .16, .17], O).tube(
        curve([[x + .2, 1.03, .13], [x + .23, .85, .13], [x + .14, .6, .11], [x + .1, .3, .1]], 12),
        .013,
        7
      )
    }
    g.solid = was
    g.hit(0, .575, .2, W * 2, 1.15, .3)
    g.hit(0, .15, .5, W * 2, .3, .56)
    if (live) c.lamp([0, .85, .7], [.12, .36, .2], 1, 3)
    c.use('look', [0, .6, .8], { what: 'dock', label: 'Charging docks' })
    c.front(0, .98, 2, .5)
  },
  // what they are made of, each on its own hook, with an outline behind it so that a missing piece is missed
  botparts(c) {
    const { g, r } = c
    const W = 1.25
    const was = g.solid
    g.solid = false
    g.set(CERAMIC, SHELL, S2).slab(-W, .92, .015, W, 2.12, .045, .012).slab(-W, 0, .02, W, .84, .5, .02)
    g.set(CERAMIC, SHELL.map(v => v * .86), S2).slab(-W - .02, .84, .01, W + .02, .88, .54, .01)
    for (let i = 0; i < 4; i++) {
      const x = -W + .02 + i * (W * 2 - .04) / 4
      const x1 = x + (W * 2 - .04) / 4 - .012
      for (const [y0, y1] of [[.06, .42], [.435, .82]]) {
        const id = c.part([(x + x1) / 2, (y0 + y1) / 2, .5], 'slide', () => {
          g.set(CERAMIC, SHELL.map(v => v * r.r(.93, 1)), S2).slab(x, y0, .5, x1, y1, .516, .006)
          g.set(CERAMIC, BLACK, S2).slab(x + .08, y1 - .07, .515, x1 - .08, y1 - .045, .519, .001)
        }, { mv: [0, 0, .28], at: [(x + x1) / 2, (y0 + y1) / 2, .53], name: 'drawer', open: r.chance(.08) ? 1 : 0 })
        if (y0 > .4 && i & 1) c.stash([(x + x1) / 2, y0 + .02, .38], id)
      }
    }
    const hung = (x, y, w, h, f) => {
      g.set(PANEL, [.6, .64, .66], { rust: .1, grow: 0 }).slab(x - w, y - h, .0445, x + w, y + h, .0465, 0)
      if (r.chance(.78)) {
        g.push().move(x, y, .05)
        f()
        g.pop()
      } else {
        g.set(STEEL, [1, 1, 1], O).cyl([x, y + h * .5, .045], [x, y + h * .5, .085], .006, .006, 7)
      }
    }
    // lids of scrubbers
    for (const x of [-.95, -.35]) {
      hung(x, 1.78, .27, .27, () => {
        g.push().rotX(Math.PI / 2)
        g.set(CERAMIC, SHELL, S2).lathe(0, 0, 0, [[.25, 0], [.264, .02], [.25, .09], [.2, .125], [0, .138]], 32)
        g.pop()
      })
    }
    // wheels
    for (const x of [.22, .56, .9]) {
      hung(x, 1.86, .14, .14, () => {
        g.set(RUBBER, [.2, .2, .21], O).cyl([0, 0, 0], [0, 0, .05], .12, .12, 26)
        g.set(CERAMIC, SHELL, S2).cyl([0, 0, .05], [0, 0, .056], .07, .065, 22)
      })
    }
    // brushes
    for (const x of [-1, -.66, -.32]) {
      hung(x, 1.2, .14, .16, () => {
        g.set(M.FABRIC, [.5, .52, .5], O).cyl([0, 0, .01], [0, 0, .06], .13, .115, 24, false)
        g.set(CERAMIC, BLACK, S2).cyl([0, 0, .06], [0, 0, .075], .1, .1, 24)
      })
    }
    // the leg of a welder
    hung(.36, 1.32, .22, .2, () => {
      g.set(CERAMIC, SHELL, S2).tube([[-.16, -.12, .03], [-.02, .12, .04], [.16, .02, .03]], .024, 10)
      for (const p of [[-.16, -.12, .03], [-.02, .12, .04], [.16, .02, .03]]) {
        g.set(CERAMIC, BLACK, S2).blob(...p, .034, .034, .03, 12, 0)
      }
    })
    hung(.92, 1.32, .2, .2, () => {
      g.set(CERAMIC, SHELL, S2).slab(-.15, -.13, 0, .15, .13, .08, .02)
      light(g, 0, [.4, 1, .6]).cyl([0, .02, .08], [0, .02, .084], .045, .045, 20)
    })
    g.solid = was
    g.hit(0, .44, .27, W * 2 + .04, .88, .54)
    g.hit(0, 1.5, .06, W * 2, 1.2, .1)
    c.surf([r.r(-.9, .9), .885, .28])
    c.use('look', [0, 1.4, .3], { what: 'botparts', label: 'Spare parts' })
  }
})

// in the middle of the floor. c.mend tells the arm where its work is
export function mendTable(k) {
  const { c, g, r } = k
  const on = !c.cut
  const was = g.solid
  const x = .1
  g.solid = false
  g.set(CERAMIC, SHELL, S2).cyl([0, 0, 0], [0, .03, 0], .42, .4, 36).cyl([0, .03, 0], [0, .56, 0], .13, .11, 28, false)
    .slab(-.72, .56, -.44, .72, .63, .44, .03)
  g.set(RUBBER, [.25, .27, .28], O).slab(-.66, .629, -.38, .66, .636, .38, .003)
  g.set(CERAMIC, [.9, .5, .08], S2).slab(-.725, .585, -.3, .725, .605, .3, .002)
  light(g, on, [.8, .86, .9]).slab(-.6, .632, -.425, .6, .637, -.41, .001)
  // on its side, its lid off beside it
  g.push().move(-.3, .74, .02).rotZ(1.32).move(0, -.14, 0)
  scrubber(g, 0)
  g.pop()
  g.push().move(.42, .637, -.16).rotY(.4)
  g.set(CERAMIC, SHELL, S2).lathe(0, 0, 0, [[.25, 0], [.264, .02], [.25, .09], [.2, .125], [0, .138]], 32)
  g.pop()
  for (let i = 0; i < 5; i++) {
    const a = r.r(-.5, .6)
    const b = r.r(.18, .34)
    if (i & 1) {
      g.set(STEEL, [1.2, 1.2, 1.2], O).cyl([a, .637, b], [a, .65, b], .016, .016, 10)
    } else {
      g.set(CERAMIC, BLACK, S2).slab(a, .637, b, a + .05, .652, b + .03, .003)
    }
  }
  g.set(RUBBER, [.55, .2, .08], O).tube(curve([[-.3, .8, .1], [-.05, .9, .16], [.1, .66, .24], [.3, .645, .2]], 14),
    .006, 6)
  g.set(RUBBER, [.12, .3, .5], O).tube(curve([[-.3, .82, .04], [0, .86, .1], [.12, .655, .1], [.2, .645, .02]], 14),
    .005, 6)
  g.solid = was
  g.hit(0, .32, 0, 1.44, .64, .88)
  g.hit(-.25, .78, 0, .5, .3, .5)
  c.mend = g.pt([-.12, .84, 0])
  c.job = 'bots'
  c.use('look', [0, .7, 0], { what: 'mending', label: 'A robot being mended' })
  if (on) c.lamp([0, 2.3, 0], [.62, .68, .72], 1, 5)
}
