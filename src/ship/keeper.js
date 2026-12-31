// Round an aquarium: what the fish swam among, a painted chart of who lives in it, and the corner of whoever fed them.
import { M, V, curve } from './geo.js'
import { spin } from './shared.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, FABRIC, GLOW } = M
const TAU = Math.PI * 2
const WOOD = [1.2, .9, .58]
const N = { rust: 0, grow: .08 }
const S = { rust: .2, grow: .05 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const L4 = { rust: .12, grow: .14, ex: 4 }
const CREAM = [.74, .71, .6]
const INK = { ink: 1, pad: 0, grow: .07 }
export const FISH = ['CARP', 'TETRA', 'BLEAK', 'LOACH', 'MINNOW']

// a branch along pts, thinner towards the end; it may not run straight up
function limb(g, pts, r0, r1) {
  const L = curve(pts, 24)
  const at = v => {
    const q = Math.max(0, Math.min(1, v)) * (L.length - 1)
    const i = Math.min(L.length - 2, Math.floor(q))
    return L[i].map((p, k) => p + (L[i + 1][k] - p) * (q - i))
  }
  g.sheet(10, pts.length * 4, (u, v) => {
    const p = at(v)
    const [a, b] = g.frame(V.sub(at(v + .06), at(v - .06)))
    const w = u * TAU
    const R = (r0 + (r1 - r0) * v) * (1 + .13 * Math.sin(w * 3 + v * 9) + .07 * Math.sin(v * 31))
    const c = Math.cos(w) * R
    const s = Math.sin(w) * R
    return [p[0] + a[0] * c + b[0] * s, p[1] + a[1] * c + b[1] * s, p[2] + a[2] * c + b[2] * s]
  })
}

// The landscape in a tank gone dry: an arch of stones, a bleached root and a small lighthouse for company. sand(a, b):
// how high the ground is
export function scape(g, r, x, z, hx, hz, sand) {
  const k = Math.min(1, hz / .75)
  const s = r.chance(.5) ? 1 : -1
  const put = (a, b, up = 0) => [x + a, sand(a, b) + up, z + b]
  const rock = (p, q, t) => {
    const l = r.r(.55, 1)
    const w = r.r(.92, 1.05)
    g.set(CERAMIC, [t[0] * l, t[1] * l * (1 + w) / 2, t[2] * l * w], { rust: .15, grow: .2, ex: 4 }).blob(p[0], p[1],
      p[2], q * r.r(.9, 1.4), q * r.r(.7, 1), q * r.r(.8, 1.1), 13, .17)
  }
  {
    const a = -s * hx * .5
    const t = [.4, .38, .35]
    const n = 9
    for (let i = 0; i < n; i++) {
      const e = i / (n - 1) * Math.PI
      const q = (.2 - .09 * Math.sin(e)) * (k * .4 + .6)
      rock(put(a + Math.cos(e) * .52, Math.sin(i * 2.4) * hz * .16, .08 + Math.sin(e) * .62), q, t)
    }
    for (let i = 0; i < 6; i++) {
      rock(put(a + r.r(-.95, .95), r.r(-.6, .6) * hz, .03), r.r(.08, .17) * k, t)
    }
  }
  {
    const a = s * hx * .12
    const B = put(a, -.15 * hz, .12)
    g.set(TIMBER, [.72, .64, .53], N)
    limb(g, [put(a - .5, .3 * hz, -.02), B, V.add(B, [.28, .3, .04 * k]), V.add(B, [.62, .52, .16 * k])], .085, .03)
    for (const [d, e, w] of [[[.24, .2, -.2], [.4, .5, -.3], .04], [[-.2, .16, .16], [-.42, .42, .22], .045], [[.18,
      .02, .26], [.42, -.1, .44], .05], [[-.15, .0, -.24], [-.36, -.09, -.42], .045]])
    {
      limb(g, [B, V.add(B, [d[0], d[1], d[2] * k]), V.add(B, [e[0], e[1], e[2] * k])], w, .012)
    }
  }
  {
    const p = put(s * hx * .68, .1 * hz, -.04)
    g.push().move(...p).rotY(r.r(0, 6)).rotZ(.16)
    const R = y => .095 - y * .07
    for (let i = 0; i < 5; i++) {
      g.set(CERAMIC, i % 2 ? [.62, .12, .08] : [.86, .83, .74], L4)
      spin(g, 24, [[R(i * .09), i * .09], [R(i * .09 + .09), i * .09 + .09]])
    }
    g.set(CERAMIC, [.2, .2, .2], L4)
    for (const q of [[[.063, .45], [.088, .462]], [[.088, .462], [.088, .474]], [[.088, .474], [.001, .474]], [[.056,
      .55], [.001, .6]]])
    {
      spin(g, 20, q)
    }
    g.set(GLOW, [.12, .13, .12], { rust: 0, grow: 0, ex: 1 })
    spin(g, 16, [[.04, .474], [.04, .552]])
    g.set(CERAMIC, [.06, .06, .06], C2)
    for (const [y, a] of [[.13, 0], [.27, 2], [.38, 4]]) {
      const q = R(y) + .002
      g.sheet(3, 1, (u, v) => {
        const e = a + (u - .5) * .26
        return [Math.sin(e) * q, y + v * .035, Math.cos(e) * q]
      })
    }
    g.pop()
  }
}

// painted from the side, head to the left; k: how deep the body is
function fish(g, x, y, z, L, k, back, belly, i) {
  const h = u => k * L * (Math.sin(Math.PI * Math.min(1, u) ** .72) ** .75 * (1 - u * .25) + .16 * u * u) * .5
  const X = u => x + (u - .5) * L
  const mix = v => back.map((q, j) => q + (belly[j] - q) * Math.max(0, Math.min(1, 1.25 - v * 1.6)))
  const fin = back.map(q => q * .7 + .12)
  g.set(CERAMIC, fin, C2)
  // tail
  g.sheet(3, 8, (u, v) => {
    const e = Math.abs(v * 2 - 1)
    return [X(.97) + u * L * (.12 + .12 * e), y + (v * 2 - 1) * L * k * (.1 + u * .5), z]
  })
  g.sheet(8, 1, (u, v) => {
    const q = .32 + u * .36
    return [X(q) + v * .04 * L, y + h(q) * .9 + v * k * L * .3 * Math.sin(Math.PI * Math.min(1, u + .12)) ** .6, z]
  })
  g.sheet(5, 1, (u, v) => {
    const q = .6 + u * .2
    return [X(q) + v * .04 * L, y - h(q) * .9 - (1 - v) * k * L * .24 * Math.sin(Math.PI * Math.min(1, u + .1)), z]
  })
  const from = g.n
  g.set(CERAMIC, back, C2).sheet(22, 6, (u, v) => [X(u), y + (v * 2 - 1) * h(u), z + .0008])
  g.paint(from, (u, v) => {
    const c = mix(v)
    const b = i === 3 ? (Math.sin(u * 40) > .3 && v > .35 ? .5 : 1) : i === 1 && Math.abs(v - .55) < .1 ? 0 : 1
    return b ? c.map(q => q * b) : [.15, .55, .8]
  })
  const disc = (a, b, R, t, w) => {
    g.set(CERAMIC, t, C2).sheet(12, 1, (u, v) => {
      const e = -u * TAU
      return [a + Math.cos(e) * R * (v * .99 + .01), b + Math.sin(e) * R * (v * .99 + .01), w]
    })
  }
  disc(X(.12), y + h(.12) * .25, L * .026 + .002, [.85, .75, .4], z + .0014)
  disc(X(.12), y + h(.12) * .25, L * .014 + .001, [.02, .02, .02], z + .002)
}

// who lives here, painted by somebody who had looked at them for a long time
export function fishchart(c) {
  const { g } = c
  const r = diceFor('fish chart', c.seed)
  g.solid = false
  g.set(TIMBER, WOOD.map(v => v * .7), N).slab(-.82, 1.08, .008, .82, 2.02, .03, .005)
  for (let i = 0; i < 9; i++) {
    text(g, ' ', 0, 1.16 + i * .0975, .031, .0975, CREAM, { width: 1.56, pad: 0, grow: .07 })
  }
  text(g, 'WHO LIVES HERE', 0, 1.925, .0318, .05, CREAM, INK)
  const P = [[-.42, 1.7, .5, .42, [.62, .3, .08], [.95, .75, .4]], [.36, 1.74, .22, .36, [.35, .12, .1], [.9, .6, .5]],
    [.42, 1.48, .34, .26, [.2, .34, .4], [.85, .88, .86]], [-.38, 1.3, .44, .16, [.4, .28, .14], [.8, .66, .4]], [.42,
    1.24, .19, .24, [.28, .32, .16], [.85, .8, .55]]]
  // a sixth, added by a child
  P.forEach(([x, y, L, k, a, b], i) => {
    fish(g, x, y, .0325, L, k, a, b, i)
    text(g, FISH[i], x, y - L * k * .5 - .055, .0318, .026, CREAM, INK)
  })
  if (r.chance(.6)) {
    fish(g, .0, 1.5, .0325, .1, .4, r.pick([[.75, .1, .06], [.1, .3, .6]]), [.95, .9, .5], 0)
  }
  g.solid = true
  g.hit(0, 1.55, .02, 1.64, .94, .04)
  c.use('look', [0, 1.5, .1], { what: 'fishchart', label: 'Painted fish' })
}

export function feeding(c) { // food, two nets, a bucket, and the count
  const { g } = c
  const r = diceFor('fish food', c.seed)
  const dice = g.rng
  g.rng = r
  g.solid = false
  g.set(TIMBER, WOOD, N).slab(-.75, 1.4, .01, .15, 1.424, .22, .004)
  g.set(STEEL, [.4, .4, .4], S)
  for (const x of [-.62, .02]) {
    g.slab(x - .012, 1.22, .008, x + .012, 1.4, .014, 0).tube([[x, 1.24, .014], [x, 1.392, .18]], .006, 6)
  }
  const T = r.shuffle([[.7, .5, .16], [.2, .42, .5], [.6, .2, .14]])
  ;['FLAKE', 'WORMS', 'SALT'].forEach((n, i) => {
    if (!r.chance(.9)) return
    const h = r.r(.15, .22)
    const w = .078
    g.push().move(-.6 + i * .24 + r.r(-.02, .02), 1.4245, .115)
    g.set(CERAMIC, T[i], L4)
    spin(g, 26, [[w, 0], [w, h]])
    g.set(STEEL, [1.3, 1.28, 1.2], S)
    spin(g, 26, [[w + .003, h - .014], [w + .003, h + .008]])
    spin(g, 26, [[w + .003, h + .008], [.001, h + .012]])
    text(g, n, 0, h * .5, w + .001, .022, CREAM, { ink: 1, pad: .3 })
    g.pop()
  })
  // two nets, hung up by the handle to drip
  for (const [x, len, R, t] of [[-.42, .42, .1, [.3, .5, .36]], [-.12, .3, .065, [.3, .38, .5]]]) {
    if (!r.chance(.9)) continue
    const y = 1.2
    const b = y - len - R
    g.push().move(x, 0, .03).rotZ(0)
    g.set(STEEL, [1.4, 1.1, .6], S).tube([[0, y + .02, -.02], [0, y + .015, .02], [0, y + .035, .03]], .004, 5)
    g.set(TIMBER, WOOD, N).tube([[0, y + .03, .012], [0, y - len * .8, .012]], .008, 7)
    g.set(STEEL, [1, 1, 1], S).tube([[0, y - len * .8, .012], [0, b + R, .012]], .004, 5).tube(
      Array.from({ length: 21 }, (_, i) => [Math.sin(i / 20 * TAU) * R, b + Math.cos(i / 20 * TAU) * R, .012]),
      .0035,
      5
    )
    for (const f of [1, -1]) {
      const from = g.n
      g.set(FABRIC, t, { rust: .05, grow: .1 }).sheet(24, 7, (u, v) => {
        const a = f * u * TAU
        const k = Math.sin(v * Math.PI * .5)
        return [Math.sin(a) * R * (1 - .62 * v), (b + Math.cos(a) * R) * (1 - v) + (b - R * 2.1) * v,
          .013 - Math.cos(a) * R * .16 * k + .005 * Math.sin(a * 7) * v]
      })
      g.weave(from, 4, 2)
    }
    g.pop()
  }
  // the count: every line put right by hand, always upwards
  {
    const X = .5
    const Y = 1.42
    const z = .0225
    g.set(TIMBER, WOOD.map(v => v * .75), N).slab(X - .19, Y - .27, .008, X + .19, Y + .27, .018, .004)
    for (let i = 0; i < 9; i++) {
      text(g, ' ', X, Y - .22 + i * .052, .0205, .052, CREAM, { width: .34, pad: 0, grow: .07 })
    }
    g.set(STEEL, [1.3, 1.3, 1.25], S).slab(X - .06, Y + .2, .02, X + .06, Y + .25, .034, .004)
    FISH.forEach((n, i) => {
      const y = Y + .13 - i * .068
      let q = r.i(4, 60)
      let x = X - .02
      text(g, n, X - .16 + n.length * .0068, y, .0212, .026, CREAM, INK)
      for (let j = r.i(1, 3); j >= 0; j--) {
        const l = String(q)
        const w = l.length * .0135
        if (x + w > X + .165) break
        text(g, l, x + w / 2, y, .0212, .026, CREAM, INK)
        if (j && x + w + .05 < X + .165) {
          g.set(CERAMIC, [.1, .12, .3], C2).quad([x - .004, y - .006, z], [x + w + .004, y + .003, z], [x + w + .004,
            y + .006, z], [x - .004, y - .003, z], [0, 0, 1])
        } else {
          break
        }
        x += w + .02
        q += r.i(1, 9)
      }
    })
    g.set(CERAMIC, [.7, .15, .1], C2).tube([[X + .15, Y - .2, .03], [X + .1, Y - .12, .034]], .004, 6)
  }
  // the bucket, with the scraper in it
  {
    const B = r.pick([[.16, .3, .5], [.55, .14, .1], [.7, .68, .6]])
    g.push().move(-.5, 0, .27)
    g.set(CERAMIC, B, L4)
    for (const q of [[[.105, .002], [.14, .27]], [[.14, .27], [.148, .272]], [[.148, .272], [.148, .286]], [[.148,
      .286], [.134, .286]], [[.134, .286], [.1, .02]], [[.1, .02], [.001, .02]]])
    {
      spin(g, 28, q)
    }
    g.set(STEEL, [1, 1, 1], S).tube(Array.from({ length: 13 }, (_, i) => {
      const a = i / 12 * Math.PI
      return [Math.cos(a) * .15, .265 - Math.sin(a) * .035, Math.sin(a) * .15]
    }), .004, 5)
    g.set(TIMBER, WOOD, N).tube([[.05, .04, .04], [-.1, .78, -.14]], .011, 8)
    g.pop()
  }
  g.rng = dice
  g.solid = true
  g.hit(-.3, 1.5, .12, .92, .5, .22)
  g.hit(.5, 1.42, .02, .4, .56, .03)
  g.hit(-.3, .95, .05, .46, .55, .08)
  g.hit(-.5, .15, .27, .3, .3, .3)
  c.use('look', [.5, 1.42, .1], { what: 'fishcount', label: 'A list with numbers' })
  c.use('look', [-.45, 1.5, .2], { what: 'fishfood', label: 'Fish food' })
}
