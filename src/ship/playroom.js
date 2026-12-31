// For the smallest at school: a corner to read in, and the alphabet with the board where everybody was measured.
import { M, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { cushion } from './cushion.js'
import { text } from './signs.js'

const { STEEL, TIMBER, CERAMIC, FABRIC } = M
const TAU = Math.PI * 2
const WOOD = [1.25, .98, .66]
const N = { rust: 0, grow: .07 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const GAY = [[.75, .2, .13], [.16, .4, .52], [.85, .6, .14], [.25, .45, .22], [.55, .25, .45], [.85, .42, .18]]
const CREAM = [.98, .95, .84]
const NAMES = ['ANNA', 'IVO', 'MILA', 'TOMAS', 'JUN', 'ELSE', 'OSKAR', 'NADIA', 'PIA', 'LEV', 'RUTH', 'SAMI']

export function rabbit(g, r, t) { // sits, its back at z = 0; darned more than once
  // one eye is a button
  const o = { rust: 0, grow: .1 }
  g.set(FABRIC, t, o).blob(0, .1, .09, .075, .1, .065, 14, .03).blob(0, .245, .1, .06, .058, .055, 14, .02)
  for (const s of [-1, 1]) {
    g.tube(curve([[s * .03, .28, .095], [s * .045, .37, .08], [s * (s > 0 ? .1 : .05), s > 0 ? .4 : .45, .085]], 8),
      .017, 8)
    g.blob(s * .06, .03, .17, .03, .028, .065, 10, .02)
    g.tube(curve([[s * .06, .16, .1], [s * .1, .11, .13], [s * .085, .06, .15]], 7), .019, 8)
  }
  g.set(CERAMIC, [.03, .03, .03], C2)
  g.blob(-.022, .258, .152, .007, .007, .004, 8, 0)
  g.set(STEEL, [1.4, 1.2, .8], { rust: 0, grow: 0 }).blob(.022, .258, .152, .008, .008, .004, 8, 0)
  g.set(FABRIC, t.map((v, i) => v * [1.5, .8, .5][i]), o).quad([-.03, .07, .1565], [.02, .062, .1565], [.024, .112,
    .158], [-.026, .118, .158], [0, 0, 1], [0, 0, .2, 0, .2, .2, 0, .2])
}

// leaning back with its cover to the room, foot at (x, y, z)
export function picturebook(g, r, x, y, z) {
  const w = r.r(.17, .24)
  const h = r.r(.2, .27)
  const t = r.pick(GAY)
  const u = r.pick(GAY.filter(q => q !== t))
  g.push().move(x, y, z).rotX(-.3).rotZ(r.r(-.04, .04))
  g.set(CERAMIC, t, C2).slab(-w / 2, 0, -.012, w / 2, h, 0, .001)
  const q = (P, c, z) => {
    g.set(CERAMIC, c, C2)
    g.quad(...P.map(p => [p[0] * w, p[1] * h, z]), [0, 0, 1])
  }
  const k = r.i(0, 3)
  q([[-.4, .1], [.4, .1], [.4, .68], [-.4, .68]], k === 1 ? [.05, .07, .18] : CREAM, .0008)
  if (k === 0) {
    q([[-.3, .12], [.3, .12], [.3, .2], [-.3, .2]], [.25, .42, .2], .0014)
    g.set(CERAMIC, u, C2).blob(0, h * .42, .001, w * .16, h * .16, .001, 12, 0)
  } else if (k === 1) {
    for (let i = 0; i < 7; i++) {
      g.set(CERAMIC, [.95, .85, .4], C2).blob(r.r(-.34, .34) * w, r.r(.16, .62) * h, .001, .005, .005, .0008, 6, 0)
    }
  } else if (k === 2) {
    q([[-.28, .14], [.18, .14], [.18, .38], [-.28, .38]], u, .0014)
    q([[-.34, .38], [.24, .38], [-.05, .6], [-.05, .6]], t, .0016)
  } else {
    for (let i = 0; i < 3; i++) {
      q([[-.3 + i * .22, .14], [-.14 + i * .22, .14], [-.14 + i * .22, .3 + i * .12], [-.3 + i * .22, .3 + i * .12]],
        GAY[i * 2], .0014)
    }
  }
  q([[-.34, .78], [.3, .78], [.3, .84], [-.34, .84]], CREAM, .0008)
  q([[-.34, .88], [.05, .88], [.05, .91], [-.34, .91]], CREAM, .0008)
  g.pop()
}

Object.assign(PROPS, alone({
  nookbooks(c) {
    const { g, r } = c
    const paint = r.pick([[.42, .56, .5], [.72, .5, .28], [.5, .55, .62]])
    g.solid = false
    // the shelf: three steps, every book showing its face
    g.set(TIMBER, WOOD, N)
    for (const x of [-1.12, -.02]) {
      g.sheet(2, 2, (u, v) => [x, v * .95, .03 + (1 - u) * (.4 - v * .2)]).sheet(2, 2,
        (u, v) => [x + .02, v * .95, .03 + u * (.4 - v * .2)]).quad([x, 0, .43], [x + .02, 0, .43], [x + .02, .95, .23],
          [x, .95, .23], null, [0, 0, .02, 0, .02, 1, 0, 1]).quad([x, .95, .23], [x + .02, .95, .23], [x + .02, .95,
          .03], [x, .95, .03], [0, 1, 0])
    }
    g.slab(-1.1, .02, .02, -.02, .93, .035, 0)
    for (let j = 0; j < 3; j++) {
      const y = .1 + j * .29
      const z = .4 - j * .062
      g.set(TIMBER, WOOD, N).slab(-1.1, y - .012, z - .16, -.02, y, z, .002)
      g.set(CERAMIC, paint, { rust: .05, grow: .08, ex: 4 }).slab(-1.1, y - .03, z, -.02, y + .05, z + .012, .003)
      for (let i = 0; i < 4; i++) {
        if (r.chance(.84)) picturebook(g, r, -.97 + i * .27 + r.r(-.015, .015), y, z - .035)
      }
    }
    // a round rug, plaited in rings
    {
      const X = .5
      const Z = .98
      const R = .72
      const from = g.n
      const a = r.pick(GAY)
      const b = r.pick(GAY.filter(q => q !== a))
      g.set(FABRIC, a, { rust: .1, grow: .2 }).sheet(40, 9,
        (u,
          v) => [X + Math.cos(u * TAU) * R * v, .017 + .003 * Math.sin(v * 9 * Math.PI), Z + Math.sin(u * TAU) * R * v])
      g.paint(from, (u, v) => {
        const k = Math.round(v * 9) % 3
        return (k === 0 ? a : k === 1 ? b : CREAM).map(q => q * .62)
      })
      g.laid(from, 5)
    }
    const seat = (x, z, w, t, a, tilt = 0) => {
      g.push().move(x, .014, z).rotY(a).rotX(tilt)
      g.set(FABRIC, t, { rust: .08, grow: .12 })
      cushion(g, r, w, .16, w, { R: .07, crown: .035, sag: .05, piping: t.map(v => v * .6), split: .15 })
      g.pop()
    }
    const t = r.shuffle([...GAY])
    seat(.42, .62, .56, t[0].map(v => v * .8), r.r(-.3, .3))
    seat(.98, .95, .5, t[1].map(v => v * .8), r.r(-.6, .6))
    g.push().move(1.0, .22, .03).rotX(1.36)
    g.set(FABRIC, t[2].map(v => v * .8), N)
    cushion(g, r, .5, .13, .42, { R: .06, crown: .03, sag: .03 })
    g.pop()
    g.push().move(.4, .15, .52).rotY(r.r(-.3, .5))
    rabbit(g, r, r.pick([[.72, .62, .48], [.5, .5, .52], [.62, .46, .32]]))
    g.pop()
    if (r.chance(.8)) {
      g.push().move(.92, .185, .98).rotY(r.r(-.6, .6)).rotX(-Math.PI / 2 + .3)
      picturebook(g, r, 0, -.1, .02)
      g.pop()
    }
    // planets on threads, under a hoop
    {
      const X = .55
      const Z = .85
      const Y = Math.min(c.H - .75, 2.25)
      const R = .3
      g.set(TIMBER, WOOD, N).tube(
        Array.from({ length: 25 }, (_, i) => [X + Math.cos(i / 24 * TAU) * R, Y, Z + Math.sin(i / 24 * TAU) * R]),
        .007,
        6
      )
      const line = (a, b) => g.set(FABRIC, [.8, .78, .7], N).tube([a, b], .0016, 3)
      for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3
        line([X + Math.cos(a) * R, Y, Z + Math.sin(a) * R], [X, Y + .28, Z])
      }
      line([X, Y + .28, Z], [X, c.H, Z])
      const P = [[.075, [.95, .7, .2]], [.03, [.6, .42, .3]], [.04, [.2, .42, .6]], [.035, [.7, .3, .18]], [.06, [.75,
        .6, .42]], [.05, [.82, .74, .5]]]
      for (const [i, [q, t]] of P.entries()) {
        const a = i * TAU / 5
        const d = i ? R : 0
        const x = X + Math.cos(a) * d
        const z = Z + Math.sin(a) * d
        const y = Y - (i ? r.r(.12, .32) : .05)
        line([x, Y + (i ? 0 : .28), z], [x, y + q, z])
        g.set(CERAMIC, t, C2).blob(x, y, z, q, q, q, 16, .01)
        if (i === 5) {
          g.push().move(x, y, z).rotX(.4).tube(
            Array.from({ length: 19 }, (_, k) => [Math.cos(k / 18 * TAU) * .085, 0, Math.sin(k / 18 * TAU) * .085]),
            .006,
            5
          ).pop()
        }
      }
    }
    c.front?.(.45, .5, 1.5, 1.2)
    g.solid = true
    g.hit(-.56, .47, .22, 1.14, .95, .42)
    g.hit(.42, .08, .62, .5, .14, .5)
    c.surf([.98, .2, .8])
    c.use('look', [-.56, .7, .4], { what: 'picturebooks', label: 'Picture books' })
    c.use('look', [.4, .35, .6], { what: 'rabbit', label: 'A rabbit' })
  },
  letters(c) { // flat on the wall
    const { g, r } = c
    g.solid = false
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const o = r.i(0, 5)
    for (let i = 0; i < 26; i++) {
      if (r.chance(.05)) continue
      const x = -1.2 + (i % 13) * .168
      const y = i < 13 ? 2.02 : 1.79
      const t = GAY[(i * 5 + o) % 6].map(v => v * .8)
      g.push().move(x, y, .008).rotZ(r.r(-.03, .03) + (r.chance(.05) ? .5 : 0))
      g.set(CERAMIC, CREAM, C2).slab(-.074, -.098, -.004, .074, .098, 0, 0)
      text(g, A[i], 0, .012, .0012, .135, t, { ink: 2, pad: .22 })
      g.pop()
    }
    {
      const n = 10
      for (let i = 0; i < n; i++) {
        const x = -1.12 + i * .2
        text(g, String(i), x, 1.56, .004, .09, CREAM, { ink: 1, pad: .35 })
        g.set(CERAMIC, GAY[(i + o) % 6], C2)
        for (let k = 0; k < i; k++) {
          g.push().move(x - .036 + (k % 3) * .036, 1.488 - Math.floor(k / 3) * .034, .002).rotX(Math.PI / 2).cyl([0, 0,
            0], [0, .003, 0], .012, .012, 8).pop()
        }
      }
    }
    // the measuring board: from the floor up, a name at every line
    g.push().move(0, 0, .035)
    {
      const X = 1.18
      const w = .115
      g.set(TIMBER, WOOD, N).slab(X - w, .02, -.035, X + w, 1.98, .02, .004)
      g.set(CERAMIC, [.12, .1, .08], C2)
      for (let i = 5; i < 39; i++) {
        const y = i * .05
        const l = i % 2 ? .025 : i % 10 ? .04 : .07
        g.quad([X - w + .006, y - .0012, .0206], [X - w + .006 + l, y - .0012, .0206], [X - w + .006 + l, y + .0012,
          .0206], [X - w + .006, y + .0012, .0206], [0, 0, 1])
      }
      for (let i = 1; i < 4; i++) {
        text(g, String(i * 50), X - .058, i * .5 + .018, .021, .024, WOOD.map(v => v * .55), { ink: 1, pad: .1 })
      }
      let y = .78
      const who = r.shuffle([...NAMES]).slice(0, 5)
      while (y < 1.78) {
        const n = r.pick(who)
        const t = r.pick([[.4, .08, .05], [.06, .12, .32], [.08, .08, .08]])
        g.set(CERAMIC, t, C2).quad([X - .02, y - .0015, .0208], [X + w - .004, y - .0015, .0208], [X + w - .004,
          y + .0015, .0208], [X - .02, y + .0015, .0208], [0, 0, 1])
        text(g, n, X + .045, y + .015, .021, .022, WOOD.map(v => v * .55), { ink: 1, pad: .1 })
        y += r.r(.034, .1)
      }
    }
    g.pop()
    g.solid = true
    g.hit(0, 1.75, .01, 2.5, .72, .02)
    g.hit(1.18, 1, .012, .24, 1.96, .024)
    c.use('look', [-.3, 1.75, .1], { what: 'alphabet', label: 'The alphabet' })
    c.use('look', [1.18, 1.25, .1], { what: 'heights', label: 'A measuring board' })
  }
}))
