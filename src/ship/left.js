// The finer things somebody left along a corridor: rubber boots, a wheelchair, a bust of somebody important, a row of
// waiting chairs.
import { M, curve } from './geo.js'
import { body } from './shops.js'
import { shell } from './seats.js'

const { STEEL, RUBBER, FABRIC } = M
const CHROME = [1.5, 1.52, 1.5]
const DARK = [.6, .6, .62]
const O = { rust: .25, grow: .15 }
const NO = { rust: 0, grow: .1 }
const TAU = Math.PI * 2
const bell = (x, w) => Math.exp(-((x / w) ** 2))

export function boot(g, x, z, h, t, s = 1) { // a rubber boot, open at the top
  g.set(RUBBER, t.map(v => v * .5), NO)
  body(g, x, 0, z,
    [[0, .041, .113, .055], [.016, .043, .116, .055], [.017, .039, .11, .053]].map(q => q.map(v => v * s)), 16)
  g.set(RUBBER, t, NO)
  body(g, x, 0, z, [
    ...[[.014, .039, .11, .053], [.045, .041, .103, .046], [.075, .04, .078, .022], [.1, .04, .058, .002], [.13, .04,
      .051, -.008]].map(q => q.map(v => v * s)).filter(q => q[0] < h - .03),
    [h - .025, .05 * s, .056 * s, -.012 * s],
    [h - .024, .054 * s, .06 * s, -.012 * s],
    [h, .054 * s, .06 * s, -.012 * s],
    [h - .004, .046 * s, .052 * s, -.012 * s],
    [h - .07, .043 * s, .049 * s, -.012 * s]
  ], 16)
}

export function wheelchair(g, r) { // looks along +z
  const ring = (x, y, z, R, w) =>
    g.tube(
      Array.from({ length: g.low ? 19 : 31 },
        (_, i, a = i / (g.low ? 18 : 30) * TAU) => [x, y + Math.sin(a) * R, z + Math.cos(a) * R]),
      w,
      6
    )
  const cloth = f => {
    g.sheet(8, 6, f).sheet(8, 6, (u, v) => {
      const p = f(1 - u, v)
      p[1] -= .003
      p[2] -= .002
      return p
    })
  }
  for (const s of [-1, 1]) {
    const x = s * .19
    const X = s * .235
    g.set(RUBBER, [.7, .7, .7], NO)
    ring(X, .3, -.06, .287, .013)
    g.set(STEEL, CHROME, O)
    ring(X, .3, -.06, .27, .006)
    ring(X + s * .028, .3, -.06, .25, .006)
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU
      g.cyl([X + (i & 1 ? .012 : -.012), .3 + Math.sin(a + .2) * .02, -.06 + Math.cos(a + .2) * .02], [X,
        .3 + Math.sin(a) * .268, -.06 + Math.cos(a) * .268], .0016, .0016, 4, false)
      if (i % 3 === 0) {
        g.cyl([X, .3 + Math.sin(a) * .268, -.06 + Math.cos(a) * .268], [X + s * .028, .3 + Math.sin(a) * .25,
          -.06 + Math.cos(a) * .25], .003, .003, 5, false)
      }
    }
    g.cyl([X - .022, .3, -.06], [X + .022, .3, -.06], .022, .022, 12)
    g.tube(curve([[x, .17, -.2], [x, .47, -.2], [x, .8, -.225], [x, .91, -.25], [x, .925, -.3], [x, .925, -.36]], 14),
      .0105, 7).tube(curve([[x, .47, -.2], [x, .48, .2], [x, .44, .27], [x, .2, .345], [x, .12, .37]], 12), .0105, 7)
      .tube([[x, .2, -.2], [x, .2, .235], [x, .475, .235]], .0105, 7).tube(
        curve([[x, .48, -.17], [x, .64, -.17], [x, .68, -.14], [x, .68, .05], [x, .64, .09], [x, .48, .09]], 12),
        .009,
        7
      ).cyl([x, .3, -.06], [X, .3, -.06], .012, .012, 8)
    g.set(RUBBER, [.3, .3, .31], NO).cyl([x, .925, -.33], [x, .925, -.42], .0165, .0165, 10).slab(x - .025, .685, -.14,
      x + .025, .712, .06, .01)
    const turn = r.r(-.6, .6)
    g.push().move(x, 0, .235).rotY(turn)
    g.set(STEEL, CHROME, O).tube([[0, .2, 0], [0, .155, -.005], [s * .02, .14, -.015], [s * .02, .08, -.035]], .007, 6)
    g.set(RUBBER, [.7, .7, .7], NO).cyl([-.013, .08, -.035], [.013, .08, -.035], .08, .08, g.low ? 12 : 20)
    g.set(STEEL, CHROME, O).cyl([-.015, .08, -.035], [.015, .08, -.035], .04, .04, 12)
    g.pop()
    const up = r.chance(.35)
    g.push().move(x - s * .005, .12, .37).rotZ(up ? -s * 1.35 : 0)
    g.set(STEEL, DARK, O).slab(Math.min(0, -s * .15), -.006, -.02, Math.max(0, -s * .15), .006, .12, .004)
    g.pop()
  }
  g.set(STEEL, CHROME, O).tube([[-.19, .2, -.03], [.19, .47, -.03]], .009, 7).tube([[.19, .2, .01], [-.19, .47, .01]],
    .009, 7)
  g.set(FABRIC, [.2, .22, .26], NO)
  cloth((u,
    v) => [(u - .5) * .38, .485 - .035 * Math.sin(u * Math.PI) * (.5 + .5 * Math.sin(v * Math.PI)), .21 - v * .4]
  )
  const back = (u, v) => [(u - .5) * .38, .5 + v * .36, -.198 - v * .025 - .035 * Math.sin(u * Math.PI)]
  g.sheet(8, 5, back).sheet(8, 5, (u, v) => {
    const p = back(1 - u, v)
    p[2] -= .004
    return p
  })
}

// cast in bronze, from the chest up. The foot is at y = 0, the face towards +z
export function bust(g) {
  g.set(STEEL, [1.75, 1.22, .62], { rust: .08, grow: .15 })
  g.lathe(0, 0, 0, [[0, 0], [.085, 0], [.085, .015], [.05, .03], [.045, .06], [0, .06]], 20)
  body(g, 0, 0, 0, [[.05, .055, .045, 0], [.065, .1, .062, .008], [.1, .148, .082, .014], [.14, .176, .088, .012], [
    .172,
    .183,
    .084,
    .004
  ], [.196, .17, .076, -.004], [.214, .132, .068, -.008], [.228, .092, .062, -.01], [.246, .066, .058, -.008], [.28,
    .055, .056, 0], [.33, .053, .058, .008]], 28)
  g.sheet(g.low ? 34 : 48, g.low ? 30 : 40, (u, v) => {
    const y = 1 - v * 2
    const t = 1 - u * 2
    const e = Math.PI * Math.sign(t) * Math.abs(t) ** 1.8
    const a = e
    const /* most points at the face */ d = Math.abs(e)
    const w = Math.sqrt(Math.max(0, 1 - Math.abs(y) ** 2.3))
    const jaw = y < 0 ? 1 - .3 * (-y) ** 1.3 : 1
    const front = Math.max(0, Math.cos(e))
    const hair = Math.max(1 / (1 + Math.exp(-(y - .5) * 22)),
      1 / (1 + Math.exp(-(d - 1.75) * 12)) / (1 + Math.exp(-(y + .5) * 12)))
    const nose = y < .22 && y > -.24 ? .026 * bell(e, .15) * (y > -.14 ? (.22 - y) / .36 : 1 - (-.14 - y) / .1) : 0
    const f = nose - .011 * bell(d - .4, .17) * bell(y - .12, .11) + .006 * bell(y - .28, .07) * bell(e, .6) +
      .0055 * bell(e, .26) * (bell(y + .4, .04) + bell(y + .5, .045)) - .003 * bell(y + .45, .012) * bell(e, .25) +
      .009 * bell(e, .32) * bell(y + .76, .13) + hair * (.007 + .0025 * Math.sin(e * 19 + y * 9))
    const ear = .018 * bell(d - 1.62, .1) * bell(y + .02, .2)
    return [Math.sin(a) * (.073 * w * jaw + f * (1 - front) + ear + hair * .004), .424 + y * .122, .012 +
      Math.cos(a) * (Math.cos(a) > 0 ? .088 * w ** .8 : .092 * w * (y < 0 ? 1 - .42 * Math.min(1, -y * 1.5) : 1)) +
      f * (Math.cos(a) > 0 ? front : Math.cos(a))]
  })
}

export function chairs(g, n, t) { // pressed shells on one beam
  const w = .5
  for (let i = 0; i < n; i++) {
    g.push().move((i - (n - 1) / 2) * w, .4, .245).basis([.84, 0, 0], [0, .84, 0], [0, 0, .84])
    shell(g, t)
    g.pop()
    g.set(STEEL, DARK, O)
    for (const s of [-.09, .09]) {
      g.slab((i - (n - 1) / 2) * w + s - .012, .35, .13, (i - (n - 1) / 2) * w + s + .012, .372, .33, .002)
    }
  }
  g.set(STEEL, DARK, O).slab(-n * w / 2 + .05, .3, .205, n * w / 2 - .05, .35, .255, .006)
  for (const x of [-n * w * .32, n * w * .32]) {
    g.slab(x - .02, .03, .21, x + .02, .3, .25, .004)
    g.tube(curve([[x, .012, .06], [x, .04, .16], [x, .045, .23], [x, .04, .3], [x, .012, .4]], 8), .016, 7)
    g.set(RUBBER, [.3, .3, .3], NO)
    for (const z of [.06, .4]) g.cyl([x, 0, z], [x, .012, z], .024, .022, 10)
    g.set(STEEL, DARK, O)
  }
}
