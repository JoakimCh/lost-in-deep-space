// Chapels, laundries and workshops: what people made with their hands, or lit, or hung up to dry.
// Wall pieces: origin at the wall, z out into the room. Middle pieces: origin on the floor in the middle, the long side
// along x.
import { M, V, curve, plank } from './geo.js'
import { PROPS } from './props.js'
import { MIDDLE } from './middle.js'
import { horse, post } from './carve.js'
import { turner } from './turner.js'
import { folding, cart } from './folding.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, FABRIC, LAMP, CERAMIC, TIMBER, GLOW } = M
const NO = { rust: 0, grow: 0 }
const C2 = { rust: 0, grow: 0, ex: 4 }
const O = { rust: .35, grow: .2 }
const DARK = [.5, .5, .52]
const WOOD = [1.35, 1.05, .72]
const BRASS = [2.1, 1.55, .7]
const CLOTH = [[.95, .92, .84], [.62, .74, .8], [.85, .5, .36], [.4, .5, .42], [.92, .8, .5], [.72, .62, .72]]

// ---- the glass: small pieces in rings, each coloured by asking a picture what is there. x, y from -1 to 1
const GOLD = [1, .62, .16]
const NIGHT = [.05, .1, .42]
const WHITE = [.9, .88, .75]

const GLASS = [
  // a star
  (x, y, a, q) => {
    const w = Math.abs(((a / 6.28318 * 8 % 1) + 1) % 1 - .5) * 2
    return q < .2
      ? WHITE
      : q < .28 + w * .62
      ? (w > .5 ? GOLD : [1, .34, .1])
      : q > .88
      ? [.5, .06, .08]
      : w > .3 && w < .55
      ? [.12, .4, .7]
      : NIGHT
  },
  // a sun going down into water
  (x, y) => {
    const s = Math.hypot(x - .1, y - .22)
    const w = y + .1 + Math.sin(x * 7) * .05
    return s < .26
      ? [1, .8, .4]
      : w > 0
      ? (s < .5 ? [1, .5, .14] : y > .62 ? [.24, .2, .5] : [.85, .3, .2])
      : w > -.13
      ? [.25, .7, .62]
      : Math.abs(x - .1) < .13 - w * .1 && Math.sin(y * 40) > 0
      ? GOLD
      : w > -.42
      ? [.06, .4, .5]
      : [.03, .16, .4]
  },
  // a tree with fruit
  (x, y) => {
    const c = Math.hypot(x, (y - .24) * 1.15)
    if (Math.abs(x - Math.sin(y * 4) * .06) < .085 + Math.max(0, -.5 - y) * .7 && y < .2) {
      return [.5, .2, .06]
    }
    if (c < .56) {
      return Math.sin(x * 23 + 1) * Math.sin(y * 19) > .62
        ? [1, .16, .07]
        : Math.sin(x * 9 + y * 13) > 0
        ? [.16, .55, .12]
        : [.35, .68, .16]
    }
    return y < -.62 ? [.2, .36, .08] : y > .1 ? [.35, .62, .85] : [.62, .78, .8]
  },
  // the ship, on its way to something green
  (x, y, a, q, r) => {
    const u = x * .8 + y * .6
    const v = y * .8 - x * .6
    if (Math.abs(v) < .1 && u > -.42 && u < .5) return Math.abs(v) < .035 ? GOLD : WHITE
    if (Math.abs(v) < .2 && u > -.56 && u < -.3) return [.8, .3, .16]
    if (Math.abs(v) < .07 + (-.56 - u) * .28 && u < -.56) return [1, .4, .1]
    if (Math.hypot(x - .5, y - .52) < .17) return [.5, .85, .7]
    return r.f() < .07 ? WHITE : y > .2 ? NIGHT : [.1, .07, .34]
  }
]

function rose(c, y, R, on) {
  const { g } = c
  const r = c.r
  const pic = GLASS[c.who[1] % 4]
  const N = 11
  g.solid = false
  g.set(STEEL, [.09, .09, .1], { rust: .1, grow: 0 }).cyl([0, y, .005], [0, y, .035], R * 1.03, R * 1.03, 40)
  for (let j = 0; j < N; j++) {
    const r0 = j ? (j / N) * R + .004 : .001
    const r1 = (j + 1) / N * R - .004
    const n = [8, 12, 18, 24, 30, 36, 40, 44, 48, 52, 56][j]
    for (let i = 0; i < n; i++) {
      const w = 6.28318 / n
      const a0 = (i + (j & 1) * .5) * w
      const a = a0 + w / 2
      const q = (r0 + r1) / 2 / R
      const p = .005
      const col = pic(Math.cos(a) * q, Math.sin(a) * q, a, q, r)
      const k = r.r(.62, 1.1) * (on ? .26 : .07)
      const P = (rr, t, s) => [Math.cos(t + s * p / rr) * rr, y + Math.sin(t + s * p / rr) * rr, .04]
      g.set(on ? LAMP : GLOW, col.map(v => v ** 1.4 * k), { ...NO, ex: on ? 1 : 0 }).quad(P(Math.max(r0, .02), a0, 1),
        P(r1, a0, 1), P(r1, a0 + w, -1), P(Math.max(r0, .02), a0 + w, -1), [0, 0, 1])
    }
  } // nothing else of the ship's on that piece of wall

  ;(c.keep ||= []).push(g.aabb(0, y, .1, R * 2.2, R * 2.2, .3))
  g.set(STEEL, BRASS, { rust: .25, grow: .1 }).tube(
    Array.from({ length: 41 }, (_, i) => [Math.cos(i * .15708) * R * 1.05, y + Math.sin(i * .15708) * R * 1.05, .04]),
    .032,
    7
  )
  g.solid = true
}

// Cloth, seen from both sides. f(s, t) gives points, s along the line, t down
export function drape(g, n, m, f) {
  for (const side of [1, -1]) {
    const base = g.n
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        const s = i / n
        const t = j / m
        const e = .02
        const N = V.norm(V.cross(V.sub(f(s, t + e), f(s, t - e)), V.sub(f(s + e, t), f(s - e, t))))
        g.v(f(s, t), V.mul(N, side), s * 2, t * 2)
      }
    }
    for (let j = 0; j < m; j++) {
      for (let i = 0; i < n; i++) {
        const a = base + j * (n + 1) + i
        const b = a + 1
        const c = a + n + 1
        const d = c + 1
        if (side > 0) {
          g.tri(a, c, d)
          g.tri(a, d, b)
        } else {
          g.tri(a, d, c)
          g.tri(a, b, d)
        }
      }
    }
  }
}

const hang = (g, x0, x1, y, h, z, ph, w = .018) =>
  drape(g, g.low ? 6 : 10, 4,
    (s,
      t) => [x0 + (x1 - x0) * (s + (s - .5) * -.06 * t), y - h * t - Math.sin(s * 3.14159) * .012,
      z + Math.sin(s * 9 + ph) * w * (.25 + t) + Math.sin(t * 3 + ph) * .012])

Object.assign(PROPS, {
  // the wall everybody faced: a round window with a light behind it, a table, and a stand of small flames
  candles(c) {
    const { g, r } = c
    const on = c.lampState(.8)
    const some = r.chance(.6)
    const R = Math.min(1, (c.H - 1.2) / 2 - .06)
    const y = 1.12 + R
    rose(c, y, R, on)
    if (on) {
      const t = [[1, .6, .3], [1, .5, .3], [.5, .8, .4], [.45, .6, 1]][c.who[1] % 4]
      c.lamp([0, y, .7], t.map(v => v * 1.5), on, 8)
    }
    g.set(TIMBER, [1.32, 1.16, .96], O).slab(-1.1, 0, .08, 1.1, .9, .6, .03)
    g.set(FABRIC, r.pick([[.5, .1, .08], [.12, .2, .4], [.7, .62, .45]]), NO).slab(-.5, .88, .06, .5, .915, .63, .01)
      .slab(-.5, .5, .6, .5, .91, .615, .004)
    g.hit(0, .48, .34, 2.2, .95, .55)
    for (let i = 0; i < 9; i++) {
      const x = -.95 + i * .238
      const h = r.r(.04, .17)
      const z = r.r(.2, .5)
      g.set(CERAMIC, [1.1, 1, .75], NO).cyl([x, .9, z], [x, .92 + h, z], .024, .022, 9)
      const lit = r.chance(.5)
      g.set(some && lit ? LAMP : CERAMIC, some && lit ? [1, .55, .2] : [.1, .08, .07], { ...NO,
        ex: some && lit ? 1 : 0 }).blob(x, .94 + h, z, .007, .018, .007, 6, 0)
    }
    if (some) c.lamp([0, 1.2, .6], [.7, .36, .13], 60, 5)
    c.surf([.7, .93, .3])
    { // three steps of glass cups on an iron stand
      const X = .74
      const Z = .8
      const cups = []
      g.push().move(X, 0, Z).rotY(-.35)
      g.set(STEEL, DARK, O)
      for (const x of [-.34, .34]) {
        g.slab(x - .015, 0, -.16, x + .015, .98, -.13, .003).slab(x - .015, 0, .1, x + .015, .76, .13, .003)
      }
      for (let j = 0; j < 3; j++) {
        const y = .76 + j * .1
        const z = .1 - j * .115
        g.set(STEEL, DARK, O).slab(-.37, y - .012, z - .055, .37, y, z + .055, .003)
        for (let i = 0; i < 4; i++) {
          const x = -.27 + i * .18
          g.set(CERAMIC, [[.85, .22, .12], [.8, .6, .25], [.25, .45, .6]][(i + j) % 3], { ...NO, ex: 2 }).lathe(x, y, z,
            [[0, 0], [.03, 0], [.036, .055], [.032, .055], [.028, .012], [0, .012]], 12)
          g.set(CERAMIC, [1.1, 1.05, .9], NO).cyl([x, y + .01, z], [x, y + .036, z], .026, .026, 10)
          cups.push(g.pt([x, y + .06, z]))
        }
      }
      g.hit(0, .45, 0, .74, .9, .3)
      const at = g.pt([0, .98, .1])
      g.pop()
      c.use('wick', [X, 1, Z], { cups, f: [0, 0, -1] })
    }
  }
})

Object.assign(PROPS, {
  plates(c) { // everybody who lived here and died old, in brass
    const { g, r } = c
    g.set(TIMBER, [.8, .52, .36], O).slab(-1.2, .95, 0, 1.2, 2.25, .035, .012)
    g.solid = false
    for (let j = 0; j < 9; j++) {
      for (let i = 0; i < 7; i++) {
        if (j > 6 && r.f() < .5 + (j - 7) * .4) continue
        const x = -1.02 + i * .34
        const y = 2.12 - j * .13
        g.set(STEEL, BRASS.map(v => v * r.r(.75, 1.05)), { rust: .1, grow: 0 }).slab(x - .145, y - .045, .035, x + .145,
          y + .045, .041, .002)
        g.set(CERAMIC, [.09, .07, .05], { ...NO, ex: 2 }).slab(x - .11, y + .006, .0405, x - .11 + r.r(.12, .22),
          y + .02, .0418, 0).slab(x - .06, y - .026, .0405, x + .06, y - .016, .0418, 0)
      }
    }
    g.solid = true
    g.set(TIMBER, [.8, .52, .36], O).slab(-1.2, .86, 0, 1.2, .9, .16, .008)
    if (r.chance(.6)) {
      g.set(CERAMIC, [.5, .62, .6], NO).lathe(.6, .9, .09, [[0, 0], [.035, 0], [.045, .06], [.028, .11], [.034, .13], [
        0,
        .125
      ]], 14)
      for (let i = 0; i < 4; i++) {
        g.set(TIMBER, [.9, .75, .45], NO).cyl([.6, 1, .09], [.6 + r.r(-.07, .07), 1.22, .09 + r.r(-.03, .06)], .0025,
          .0015, 4)
      }
    }
    c.use('look', [0, 1.6, .1], { what: 'plates', label: 'Names', f: [0, 0, -1] })
  }
})

const plain = { workshop: MIDDLE.workshop }

Object.assign(MIDDLE, {
  laundry(k, A, B) { // two lines over the folding table, and what was on them
    const { c, g, r, H } = k
    folding(c, Math.min(A, 1.5))
    {
      const q = diceFor('laundry lines', c.seed)
      g.own(q)
      g.push()
      A > 2.5
        ? g.move((q.chance(.5) ? 1 : -1) * (A - .4), 0, q.r(-.2, .2)).rotY(q.r(-.5, .5))
        : g.move(q.r(-.6, .6), 0, q.chance(.5) ? 1.02 : -1.02).rotY(q.r(-.2, .2))
      cart(c, q)
      g.pop()
      g.back()
    }
    const a = Math.min(A + .5, 2.1)
    const y = Math.min(2.28, H - .5)
    g.solid = false
    for (const z of [-.32, .3]) {
      const at = x => y - .1 * (1 - (x / a) ** 2)
      g.set(FABRIC, [1, .98, .9], NO).tube(Array.from({ length: 13 }, (_, i) => {
        const x = -a + i / 6 * a
        return [x, at(x), z]
      }), .005, 4)
      g.set(STEEL, [1.2, 1.2, 1.2], O)
      for (const s of [-a, a]) g.cyl([s, y, z], [s, H, z], .006, .006, 5)
      let x = -a + .15
      while (x < a - .3) {
        const what = r.f()
        const t = r.pick(CLOTH)
        const ph = r.r(0, 6)
        const gap = r.r(.03, .22)
        let w = .2
        g.set(FABRIC, t.map(v => v * r.r(.85, 1.05)), { ...NO, ex: 3 })
        // a towel, a pillowcase
        if (what < .34) {
          w = r.r(.55, .8)
          if (x + w > a - .1) break
          hang(g, x, x + w, at(x + w / 2), r.r(.62, .95), z, ph, .03)
        } else if (what < .66) { // a shirt, by its hem
          w = .5
          if (x + w > a - .1) break
          const Y = at(x + w / 2)
          const L = .62
          drape(g, g.low ? 8 : 14, 5, (s, t) => {
            const q = Math.abs(s - .5) * 2
            return [x + .03 + (w - .06) * s,
              Y - (L - (q < .32 ? .05 * (1 - (q / .32) ** 2) : .07 * (q - .32))) * t - Math.sin(s * 3.14159) * .012,
              z + Math.sin(s * 9 + ph) * .022 * (.25 + t) + Math.sin(t * 3 + ph) * .012]
          })
          for (const s of [0, 1]) {
            const u = s ? x + w - .05 : x + .05
            const q = s ? 1 : -1
            drape(g, 4, 2,
              (p,
                m) => [u - q * .045 + q * m * .1 + (p - .5) * (.15 - .05 * m), Y - L * .74 - m * .44,
                z + Math.sin(p * 5 + ph) * .014 * (1 + m)])
          }
        } // one sock. Never two
        else if (what < .86) {
          w = .13
          const Y = at(x + .06)
          hang(g, x, x + .11, Y, .26, z, ph, .01)
          g.blob(x + .075, Y - .27, z + .01, .075, .04, .045, 9, .05)
        }
        g.set(TIMBER, [1.6, 1.25, .85], NO)
        for (const s of [.03, w - .03]) {
          g.slab(x + s - .006, at(x + s) - .035, z - .012, x + s + .006, at(x + s) + .03, z + .012, .002)
        }
        x += w + gap
      }
    }
    g.solid = true
    c.use('look', [0, 1.7, 0], { what: 'washing', label: 'The washing', f: [0, 0, -1] })
  },
  workshop(k, A, B) {
    const kind = k.r.i(0, 4)
    const { c, g, r } = k
    if (kind === 0) return plain.workshop(k, A, B)
    const lamp = (x, y, z) => {
      g.set(STEEL, DARK, O).cyl([x, y + .2, z], [x, k.H, z], .008, .008, 6).lathe(x, y, z, [[.24, 0], [.2, .1], [.05,
        .2], [0, .21]], 20)
      const on = c.lampState(.85)
      g.set(LAMP, on ? [1, .84, .6] : [.1, .09, .08], { ex: on }).blob(x, y + .04, z, .045, .045, .045, 10, 0)
      if (on) c.lamp([x, y - .25, z], [1.7, 1.3, .85], on, 7)
    }
    if (kind === 1) { // a rowing boat, planked up to the third strake
      const L = Math.min(A + .7, 1.75)
      const W = .56
      const h = .5
      const y = .62
      const at = (t, s) => {
        const w = Math.pow(Math.max(0, 1 - Math.abs(t) ** 2.6), .62)
        const k = s * s
        return [t * L,
          y + h * (s < .02 ? 0 : s ** 1.7) + .2 * t * t * s + (Math.abs(t) > .9 ? (Math.abs(t) - .9) * .9 : 0),
          W * w * Math.sin(Math.min(1, s * 1.05) * 1.5708)]
      }
      g.set(TIMBER, WOOD, O)
      for (const x of [-L * .55, L * .55]) {
        g.slab(x - .04, .5, -.45, x + .04, .58, .45, .008)
        for (const z of [-.38, .38]) g.slab(x - .03, 0, z - .03, x + .03, .5, z + .03, .006)
      }
      g.hit(0, .55, 0, L * 2, 1.1, 1.06)
      g.set(TIMBER, [1.7, 1.25, .8], NO).slab(-L * .96, y - .03, -.025, L * .96, y + .03, .025, .006)
      g.solid = false
      for (const s of [-1, 1]) {
        g.tube(curve([[s * L * .95, y, 0], [s * L, y + .28, 0], [s * L * 1.03, y + .78, 0]], 8), .028, 7)
      }
      g.set(TIMBER, [1.9, 1.5, 1], NO)
      for (let i = -4; i <= 4; i++) {
        const t = i * .19
        for (const s of [-1, 1]) {
          g.tube(Array.from({ length: 9 }, (_, j) => {
            const p = at(t, j / 8)
            return [p[0], p[1], p[2] * s]
          }), .013, 5)
        }
      }
      const up = [r.i(3, 6), r.i(3, 6)]
      ;[1, -1].forEach((s, si) => {
        for (let j = 0; j < up[si]; j++) {
          const s0 = j / 6.6 + .012
          const s1 = (j + 1.12) / 6.6
          g.set(TIMBER, plank(r, [1.45, 1.02, .62], .86, 1.1), { rust: 0, grow: .1 })
          const n = g.low ? 14 : 24
          const P = (i, q, o) => {
            const p = at(-.97 + i / n * 1.94, q)
            return [p[0], p[1], (p[2] + o) * s]
          }
          for (let i = 0; i < n; i++) {
            const a = P(i, s0, .014)
            const b = P(i + 1, s0, .014)
            const d = P(i + 1, s1, .02)
            const e = P(i, s1, .02)
            if (s > 0) {
              g.quad(a, b, d, e)
              g.quad(b, a, e, d)
            } else {
              g.quad(b, a, e, d)
              g.quad(a, b, d, e)
            }
          }
        }
      })
      g.set(TIMBER, [1.5, 1.05, .65], NO).slab(-.13, y + .3, -W * .84, .13, y + .325, W * .84, .006)
      g.solid = true
      for (let i = 0; i < 7; i++) {
        g.set(TIMBER, [1.9, 1.5, 1], NO).push().move(r.r(-L, L), .004, r.r(-.9, .9)).rotY(r.r(0, 6)).tube(
          Array.from({ length: 8 }, (_, j) => [Math.cos(j * .9) * .025, .012 + Math.sin(j * .9) * .012, j * .012]),
          .004,
          3
        ).pop()
      }
      lamp(0, 2.05, 0)
      c.surf([.02, y + .33, 0])
      c.use('look', [0, 1.05, 0], { what: 'madeboat', label: 'A boat' })
    } else if (kind === 2) { // a horse for a carousel, half of it painted
      const t = r.pick([[.55, .07, .05], [.06, .2, .36], [.62, .42, .1]])
      const COAT = [.8, .77, .7]
      g.set(TIMBER, WOOD, O).lathe(0, 0, 0, [[0, 0], [.55, 0], [.555, .015], [.55, .1], [.535, .125], [.5, .14], [0,
        .14]], 32)
      g.hit(0, .7, 0, 1.5, 1.4, .5)
      g.solid = false
      post(g, 2.02)
      horse(g, diceFor('rocking horse', c.seed), t)
      // flattened cartons under the part still to be painted
      for (let i = 0; i < 4; i++) {
        g.set(CERAMIC, [.3, .2, .115].map(v => v * r.r(.8, 1.1)), C2).push().move(-.75 + (i % 2) * .42 - .21,
          .002 + i * .0012, (i >> 1) * .5 - .25).rotY(r.r(-.3, .3)).slab(-.27, 0, -.32, .27, .002, .32, 0).pop()
      }
      for (let i = 0; i < 4; i++) {
        const a = 2.25 + i * .42
        const x = Math.cos(a) * .86
        const z = Math.sin(a) * .86
        const q = [t, COAT, [.05, .05, .05], [.62, .46, .14]][i]
        const R = i === 1 ? .085 : .055
        const h = R * 2.1
        g.set(STEEL, [1, 1, 1], O).lathe(x, 0, z, [[0, .003], [R, 0], [R + .003, .005], [R, .01], [R, h - .008], [
          R + .003,
          h - .003
        ], [R, h], [R - .008, h], [R - .009, h - .02]], 18)
        g.set(CERAMIC, q, { ...NO, ex: 2 }).cyl([x, h - .024, z], [x, h - .02, z], R - .007, R - .007, 16)
        for (let j = 0; j < 3; j++) {
          const b = r.r(0, 6)
          const l = r.r(.03, h * .8)
          g.tube([[x + Math.cos(b) * R, h, z + Math.sin(b) * R], [x + Math.cos(b) * (R + .002), h - l,
            z + Math.sin(b) * (R + .002)]], .004, 5)
        }
        if (i === 1) {
          g.push().move(x, h, z).rotZ(.9).rotX(.2)
          g.set(TIMBER, [1.2, .7, .4], NO).cyl([0, -.02, 0], [0, .15, 0], .008, .011, 8)
          g.set(STEEL, [1.2, 1.1, .8], NO).slab(-.02, -.05, -.007, .02, -.015, .007, .002)
          g.set(CERAMIC, COAT, C2).slab(-.02, -.1, -.006, .02, -.05, .006, .003)
          g.pop()
        }
      }
      g.solid = true
      lamp(-.1, 2.3, .5)
      c.use('look', [.1, 1.25, .1], { what: 'horse', label: 'A wooden horse' })
    } else {
      turner(c)
      lamp(-.1, 2.05, .12)
    } // a lathe with the work still in it, turning when there is power
    if (A > 3) {
      g.push().move(-A + .4, 0, 0)
      PROPS.crates?.({ ...c })
      g.pop()
    }
  }
})
