// The middle of a bigger cabin, where a family lived: a table with a jigsaw nobody finished, a den made of two chairs
// and a blanket, washing on a line.
import { M, curve } from './geo.js'
import { MIDDLE, rug, pendant } from './middle.js'
import { cable } from './props.js'
import { chair } from './household.js'
import { rabbit, picturebook } from './playroom.js'
import { leg } from './turner.js'
import { cushion } from './cushion.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, FABRIC } = M
const TAU = Math.PI * 2
const N = { rust: 0, grow: .05 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const WOOD = [[1.25, .92, .6], [.8, .52, .33], [1.0, .68, .42]]
const GAY = [[.75, .18, .12], [.2, .36, .5], [.85, .65, .2], [.3, .45, .25], [.8, .42, .18]]
const WOOL = [[.5, .16, .12], [.2, .3, .42], [.55, .42, .2], [.3, .38, .26]]
const WASH = [[1.45, 1.4, 1.25], [.85, 1.05, 1.2], [1.2, .8, .6], [1.1, 1.0, .7], [.7, .9, .72]]

const ss = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const both = (g, a, b, f) => {
  g.sheet(a, b, f)
  g.sheet(a, b, (u, v) => f(1 - u, v))
}

// 11 by 8 pieces of 32 mm: sky, hill, house. The gaps are where the last seven go
function jigsaw(g, r) {
  const s = .032
  const nx = 11
  const ny = 8
  const gone = new Set()
  while (gone.size < 7) gone.add(r.i(2, 7) + r.i(2, 5) * nx)
  const at = (x, y) => {
    const h = 3 + Math.sin(x * .55) * .8
    if (y > h + 2 && Math.hypot(x - 8.6, y - 6.2) < 1) return [.95, .82, .4]
    if (x > 2.6 && x < 5.5 && y > h - .6 && y < h + 1.4) {
      return Math.abs(x - 4.5) < .5 && y < h + .8 ? [.3, .2, .16] : [.9, .85, .72]
    }
    if (y >= h + 1.2 && y < h + 2.4 && Math.abs(x - 4) < 2.1 - (y - h - 1.2) * 1.3) {
      return [.62, .2, .13]
    }
    return y > h ? [.42 + y * .02, .6, .74] : [.24 + y * .03, .42 + y * .02, .17]
  }
  g.set(CERAMIC, [.25, .2, .15], N).slab(-.21, 0, -.16, .21, .004, .16, .001)
  const bit = (i, j, y) => {
    const q = s / 2 - .0008
    const x = (i - nx / 2 + .5) * s
    const z = -(j - ny / 2 + .5) * s
    const w = (a, b) => [x + a * q, y, z + b * q]
    g.set(CERAMIC, at(i, j), C2).quad(w(-1, 1), w(1, 1), w(1, -1), w(-1, -1), [0, 1, 0])
    const k = .0055
    if ((i + j) % 2) {
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const X = x + a * (q + k * .5)
        const Z = z + b * (q + k * .5)
        g.quad([X - k, y + .0002, Z + k], [X + k, y + .0002, Z + k], [X + k, y + .0002, Z - k], [X - k, y + .0002,
          Z - k], [0, 1, 0])
      }
    }
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      if (!gone.has(i + j * nx)) bit(i, j, .0058)
    }
  }
  for (const q of gone) {
    const a = r.r(-.8, .9)
    const R = r.r(.27, .36)
    g.push().move(Math.cos(a) * R, -.003, Math.sin(a) * R * .75).rotY(r.r(0, 6))
    g.move(-((q % nx) - nx / 2 + .5) * s, 0, ((q / nx | 0) - ny / 2 + .5) * s)
    bit(q % nx, q / nx | 0, .0058)
    g.pop()
  }
}

function table(k, r, t) {
  const { c, g } = k
  const a = .82
  const b = .47
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      g.push().move(x * (a - .1), .74, z * (b - .09)).rotZ(-Math.PI / 2)
      g.set(TIMBER, t, N)
      leg(g)
      g.pop()
    }
  }
  g.set(TIMBER, t, N).slab(-a + .1, .64, -b + .08, a - .1, .735, -b + .1, .003).slab(-a + .1, .64, b - .1, a - .1, .735,
    b - .08, .003).slab(-a + .09, .64, -b + .1, -a + .11, .735, b - .1, .003).slab(a - .11, .64, -b + .1, a - .09, .735,
      b - .1, .003)
  for (let i = 0; i < 5; i++) {
    const w = b * 2 / 5
    g.set(TIMBER, t.map(v => v * [.94, 1.04, .98, 1.07, .92][i]), N).slab(-a, .735, -b + i * w + .0006, a, .765,
      -b + (i + 1) * w - .0006, .004)
  }
  // one of them sat on a cushion to reach
  g.hit(0, .38, 0, a * 2, .77, b * 2)
  const small = r.i(0, 3)
  for (let i = 0; i < 4; i++) {
    const s = i < 2 ? 1 : -1
    const x = (i % 2 ? .4 : -.4) + r.r(-.05, .05)
    const out = r.chance(.3) ? r.r(.25, .4) : r.r(0, .1)
    g.push().move(x, 0, s * (b + .1 + out)).rotY(s > 0 ? Math.PI : 0).rotY(out > .2 ? r.r(-.5, .5) : r.r(-.06, .06))
    chair(g, r, t)
    g.hit(0, .44, 0, .38, .88, .38)
    if (i === small) {
      g.move(0, .452, .01)
      g.set(FABRIC, r.pick(WOOL), N)
      cushion(g, r, .34, .09, .33)
    }
    g.pop()
  }
  g.push().move(-.2, .7655, .06).rotY(r.r(-.1, .1))
  jigsaw(g, r)
  g.pop()
  for (const [x, z] of [[.5, -.2], [.28, .33]]) {
    const q = r.pick(GAY)
    g.set(CERAMIC, q, C2).lathe(x, .765, z, [[0, 0], [.03, 0], [.038, .085], [.034, .085], [.027, .008], [0, .008]], 16)
      .tube(curve([[x + .036, .833, z], [x + .062, .82, z], [x + .056, .791, z], [x + .033, .787, z]], 7), .005, 6)
  }
  // the lid of its box
  g.push().move(.56, .765, .14).rotY(.3)
  g.set(CERAMIC, [.16, .3, .42], C2).slab(-.13, 0, -.1, .13, .034, .1, .002)
  g.set(CERAMIC, [.42, .6, .72], C2).slab(-.11, .034, -.08, .11, .0346, .08, 0)
  g.set(CERAMIC, [.24, .42, .17], C2).slab(-.11, .0346, .01, .11, .0352, .08, 0)
  g.pop()
  c.surf([.62, .775, -.3])
  c.use('look', [-.2, .8, .06], { what: 'jigsaw', label: 'The jigsaw' })
  pendant(k, 0, 0, 1.75, [1, .74, .42])
}

function den(k, r, t) { // two chairs back to back with a blanket over, open in front
  const { c, g } = k
  const w = r.pick(WOOL)
  const X = .62
  const h = .95
  for (const s of [-1, 1]) {
    g.push().move(s * (X + .2), 0, 0).rotY(s * Math.PI / 2)
    chair(g, r, t)
    g.hit(0, .44, 0, .38, .88, .38)
    g.pop()
  }
  const ph = r.r(0, 6)
  const f = (u, v) => {
    const x = (u - .5) * 2 * (X + .12)
    const q = v * 2 - 1
    const top = h - .13 * Math.cos(Math.min(1, Math.abs(x) / X) * Math.PI / 2) ** 1.4
    const l = ss(.4, 1, Math.abs(q))
    const end = q > 0 ? .42 + .2 * ss(-.5, .6, x) : .012
    const fold = .022 * Math.sin(x * 15 + ph) * l
    return [x * (1 + .05 * l), top + (end - top) * Math.max(0, (Math.abs(q) - .4) / .6) + .012 * (1 - l),
      Math.sign(q) * (Math.min(.4, Math.abs(q)) * .45 + l * (q > 0 ? .19 : .4) + fold)]
  }
  // two pale stripes
  const m = g.n
  g.set(FABRIC, w, N)
  both(g, 34, 26, f)
  g.weave(m, 4.5, 4.5)
  const band = v0 => {
    const n = g.n
    g.set(FABRIC, [1.2, 1.1, .85], N).sheet(34, 2, (u, v) => {
      const p = f(1 - u, v0 + v * .035)
      return [p[0], p[1] + .0035, p[2] + (v0 > .5 ? .0035 : -.0035)]
    })
    g.weave(n, 4.5, .3)
  }
  band(.86)
  band(.92)
  g.set(FABRIC, r.pick(WOOL), N)
  g.push().move(-.12, .004, .02).rotY(.2)
  cushion(g, r, .62, .1, .46)
  g.pop()
  g.push().move(-.2, .09, -.06).rotY(.25)
  rabbit(g, r, r.pick([[.8, .7, .55], [.62, .6, .62], [.75, .5, .42]]))
  g.pop()
  g.push().move(.24, .02, -.06).rotY(-.2)
  picturebook(g, r, 0, 0, 0)
  g.pop()
  // the torch, long flat
  g.push().move(.16, .031, .36).rotY(-.7)
  g.set(CERAMIC, [.75, .16, .1], C2).cyl([-.08, 0, 0], [.05, 0, 0], .017, .017, 14).cyl([.05, 0, 0], [.085, 0, 0], .018,
    .03, 16)
  g.set(STEEL, [1.3, 1.3, 1.25], N).cyl([.0852, 0, 0], [.087, 0, 0], .027, .027, 16)
  g.pop()
  g.hit(0, .45, -.08, X * 2, .9, .6)
  c.use('look', [0, .5, .3], { what: 'den', label: 'Under the blanket' })
}

function train(k, r) { // on its wooden loop, waiting
  const { g } = k
  const R = .72
  const on = (a, f) => {
    g.push().move(Math.cos(a) * R, .02, Math.sin(a) * R * .8).rotY(-a + Math.PI / 2)
    f()
    g.pop()
  }
  g.set(TIMBER, [1.25, .92, .6], N)
  for (let i = 0; i < 20; i++) {
    on(i * TAU / 20, () =>
      g.slab(-.115, 0, -.04, .115, .012, -.026, .002).slab(-.115, 0, .026, .115, .012, .04, .002).slab(-.115, 0, -.03,
        .115, .006, .03, 0))
  }
  for (let i = 0; i < 4; i++) {
    on(1 + i * .26, () => {
      g.move(0, .028, 0)
      g.set(CERAMIC, GAY[i], C2).slab(-.075, 0, -.03, .075, i ? .045 : .03, .03, .006)
      if (!i) {
        g.cyl([-.06, .05, 0], [.05, .05, 0], .024, .024, 16).slab(-.075, .03, -.03, -.03, .1, .03, .005)
        g.set(CERAMIC, [.1, .1, .1], C2).cyl([.03, .07, 0], [.03, .105, 0], .009, .013, 12)
      }
      g.set(TIMBER, [.7, .45, .28], N)
      for (const x of [-.045, .045]) {
        for (const s of [-1, 1]) g.cyl([x, 0, s * .03], [x, 0, s * .037], .016, .016, 14)
      }
    })
  }
  const P = []
  for (let i = 0; i < 11; i++) {
    const t = r.pick(GAY)
    const n = i > 7 ? P[i - 8] : null
    const p = n
      ? [n[0] + r.r(-.008, .008), n[1] + .055, n[2] + r.r(-.008, .008)]
      : [-.34 + (i % 4) * .2 + r.r(-.05, .05), .018, (i < 4 ? -.18 : .14) + r.r(-.06, .06)]
    P.push(p)
    g.push().move(...p).rotY(r.r(0, 3))
    g.set(CERAMIC, t, C2).slab(-.027, 0, -.027, .027, .055, .027, .005)
    g.pop()
  }
}

function washing(k, r, A) { // a line across the room, a hundred years dry
  const { c, g, H } = k
  const a = Math.min(A + 1, 2.7)
  const y = 1.98
  cable(c, [-a, y + .1, -.2], [a, y + .1, .2], .12, .005, [3, 3, 2.6])
  g.solid = false
  for (const s of [-1, 1]) {
    g.set(STEEL, [.6, .6, .62], N).cyl([s * a, y + .08, s * .2], [s * a, H, s * .2], .008, .008, 7).cyl([s * a,
      H - .012, s * .2], [s * a, H, s * .2], .035, .035, 14)
  }
  for (let x = -a + .42; x < a - .35;) {
    const kind = r.weighted({ towel: 2, shirt: 3, small: 2 })
    const S = kind === 'small' ? .58 : 1
    const t = r.pick(WASH)
    const w = kind === 'towel' ? r.r(.2, .27) : .235 * S
    const h = kind === 'towel' ? r.r(.6, .85) : .66 * S
    const y0 = y - .025 + .1 * (x / a) ** 2
    const z = x / a * .2
    const ph = r.r(0, 6)
    const W = v => kind === 'towel' ? w : w + .17 * S * (1 - ss(.24, .36, v)) * ss(-.12, .16, v)
    const f = (u, v) => {
      const q = (u - .5) * 2
      const neck = kind === 'towel' ? 0 : .07 * S * Math.exp(-((q * 3.6) ** 4)) * (1 - v)
      const arm = kind === 'towel' ? 0 : .1 * S * ss(.45, 1, Math.abs(q)) * (1 - ss(.24, .36, v))
      return [x + q * W(v), y0 - v * h - neck - arm,
        z + .02 * Math.sin(q * 5 + ph) * (.3 + v) + .012 * Math.sin(q * 11 + ph * 2) * v]
    }
    const m = g.n
    g.set(FABRIC, t, N)
    both(g, 22, 18, f)
    g.weave(m, 2.4 * S, 2.6 * S)
    g.set(TIMBER, [1.1, .8, .52], N)
    for (const s of [-1, 1]) {
      g.slab(x + s * w * .7 - .006, y0 - .05, z - .012, x + s * w * .7 + .006, y0 + .045, z + .012, .002)
    }
    x += w * 2 + (kind === 'towel' ? .1 : .42 * S) + r.r(.02, .16)
  }
}

MIDDLE.quarters = (k, A) => {
  const { c, g } = k
  const r = diceFor('family table', c.seed)
  const t = r.pick(WOOD)
  const q = r.f()
  const K = { ...k, r }
  g.own(r, c)
  const at = (x, f) => {
    g.push().move(x, 0, 0)
    g.solid = false
    f()
    g.pop()
  }
  if (q < .45) {
    rug(K, 0, 0, 2.6, 2.1)
    g.solid = false
    table(K, r, t)
  } else if (q < .7) {
    washing(K, r, A)
  } else if (q < .87) {
    rug(K, 0, 0, 2.3, 1.8)
    g.solid = false
    den(K, r, t)
  } else {
    rug(K, 0, 0, 2.2, 1.9)
    g.solid = false
    train(K, r)
  }
  g.back()
}
