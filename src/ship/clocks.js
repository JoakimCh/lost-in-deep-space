// Every clock that was ever taken off a wall. Each is drawn round its own middle (x, y) with its back at z = 0.
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, CERAMIC, TIMBER } = M
const TAU = Math.PI * 2
const N = { rust: .1, grow: .05 }
const W = { rust: 0, grow: .05 }
const C = { rust: .05, grow: .05, ex: 4 }
const BRASS = [2.1, 1.45, .6]
const INK = [.04, .035, .03]
const WOOD = [[.62, .36, .19], [.36, .19, .1], [.85, .56, .3], [.24, .14, .09]]
const FACE = [[1.3, 1.24, 1.08], [1.2, 1.2, 1.15], [1.15, 1.02, .76]]
const PAINT = [[.5, .1, .06], [.13, .32, .3], [.62, .5, .16], [.7, .68, .6], [.16, .24, .36]]

// a stroke from the middle outwards, clockwise from twelve
const bar = (g, x, y, z, a, r0, r1, w0, w1) => {
  const s = Math.sin(a)
  const c = Math.cos(a)
  const P = (r, w) => [x + s * r + c * w, y + c * r - s * w, z]
  g.quad(P(r0, -w0), P(r0, w0), P(r1, w1), P(r1, -w1), [0, 0, 1])
}

export function dial(g, r, x, y, z, R, h, m, { face = r.pick(FACE), ink = INK } = {}) {
  g.set(CERAMIC, face, { rust: 0, grow: 0, ex: 2 }).cyl([x, y, z - .004], [x, y, z], R, R, 28)
  g.set(CERAMIC, ink, { rust: 0, grow: 0, ex: 2 })
  const style = r.i(0, 2)
  for (let i = 0; i < 60; i++) {
    const a = i * TAU / 60
    const q = i % 5 === 0
    const big = i % 15 === 0
    if (!q && (R < .12 || style === 2)) continue
    bar(g, x, y, z + .0008, a, R * (big ? .7 : q ? .78 : .87), R * .92, R * (big ? .035 : q ? .022 : .007),
      R * (big ? .035 : q ? .022 : .007))
  }
  for (const [a, l, w, k] of [[(h + m / 60) * TAU / 12, .5, .045, 1], [m * TAU / 60, .8, .03, 2]]) {
    bar(g, x, y, z + .0025 * k, a, -R * .14, R * l * .75, R * w * .7, R * w)
    bar(g, x, y, z + .0025 * k, a, R * l * .75, R * l, R * w, R * .004)
  }
  g.set(STEEL, BRASS, N).cyl([x, y, z], [x, y, z + .008], R * .05, R * .04, 9)
}

const bezel = (g, x, y, z, R, w, d, n = 30) => {
  g.push().move(x, y, z).rotX(Math.PI / 2)
  g.lathe(0, 0, 0, [[R + w, 0], [R + w, d * .6], [R + w * .6, d], [R + w * .15, d * .95], [R, d * .55]], n)
  g.pop()
}

const pendulum = (c, x, y, z, L, R) => {
  const { g } = c
  const n = [...g.pt([0, 0, 0])]
  c.swung = (c.swung || 0) + 1
  const draw = () => {
    g.set(STEEL, BRASS, N).cyl([x, y, z], [x, y - L, z], .003, .003, 5, false).cyl([x, y - L, z - .004], [x, y - L,
      z + .006], R, R * .85, 18)
  }
  if (c.swung < 5) {
    c.turning([x, y, z], draw, 'z', 'swing')
  } else {
    draw()
  }
}

// kind: [half width, how far up, how far down, chance, draw(c, r, x, y, h, m)]
export const CLOCKS = {
  office: [.17, .17, .17, 3, ({ g }, r, x, y, h, m) => {
    const t = r.pick([[.12, .12, .12], [.62, .6, .55], [.4, .4, .38]])
    g.set(CERAMIC, t, C)
    bezel(g, x, y, 0, .148, .022, .055)
    dial(g, r, x, y, .03, .15, h, m)
  }],
  station: [.31, .31, .31, 1.2, ({ g }, r, x, y, h, m) => {
    g.set(CERAMIC, r.pick(PAINT), C)
    bezel(g, x, y, 0, .272, .036, .08)
    dial(g, r, x, y, .045, .275, h, m)
  }],
  small: [.105, .105, .105, 2, ({ g }, r, x, y, h, m) => {
    g.set(CERAMIC, r.pick(PAINT), C)
    bezel(g, x, y, 0, .086, .018, .045, 24)
    dial(g, r, x, y, .025, .088, h, m)
  }],
  kitchen: [.15, .15, .15, 2, ({ g }, r, x, y, h, m) => {
    const t = r.pick(PAINT)
    g.set(CERAMIC, t, C).slab(x - .145, y - .145, 0, x + .145, y + .145, .05, .022)
    g.set(CERAMIC, t.map(v => v * .6), C)
    bezel(g, x, y, .049, .108, .009, .012)
    dial(g, r, x, y, .056, .11, h, m)
  }],
  sun: [.33, .33, .33, 1.4, ({ g }, r, x, y, h, m) => {
    const n = 24
    const wood = r.chance(.5)
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n
      const L = i % 2 ? .25 : .325
      g.push().move(x, y, .02).rotZ(-a)
      if (i % 2 && wood) {
        g.set(TIMBER, WOOD[0], W).slab(-.008, .1, -.006, .008, L, .006, .003)
      } else {
        g.set(STEEL, BRASS, N).slab(-.005, .1, -.004, .005, L, .004, .002)
      }
      g.pop()
    }
    g.set(STEEL, BRASS, N)
    bezel(g, x, y, 0, .118, .016, .045)
    dial(g, r, x, y, .03, .12, h, m, { face: [1.2, 1.1, .85] })
  }],
  // glass-fronted, for watching the seconds go
  regulator: [.17, .34, .52, 1.8, (c, r, x, y, h, m) => {
    const { g } = c
    const t = r.pick(WOOD)
    const o = t.map(v => v * .75)
    g.set(TIMBER, t, W).slab(x - .15, y - .5, 0, x + .15, y + .2, .03, .004)
    for (const s of [-1, 1]) {
      g.slab(x + s * .135 - .015, y - .5, .03, x + s * .135 + .015, y + .2, .13, .004)
    }
    g.slab(x - .15, y + .185, .03, x + .15, y + .215, .14, .005).slab(x - .165, y + .215, 0, x + .165, y + .235, .15,
      .006).slab(x - .165, y - .515, 0, x + .165, y - .49, .15, .006).slab(x - .12, y - .165, .03, x + .12, y - .145,
        .125, .003)
    g.set(TIMBER, o, W)
    g.sheet(16, 1, (u, v) => {
      const a = u * Math.PI
      return [x + Math.cos(a) * .13, y + .235 + Math.sin(a) * .085 * (1 - v), .1]
    })
    for (const s of [-1, 1]) {
      g.lathe(x + s * .14, y + .235, .1, [[.014, 0], [.02, .02], [.008, .035], [.016, .055], [0, .08]], 10)
    }
    g.set(CERAMIC, INK, C).quad([x - .12, y - .49, .032], [x + .12, y - .49, .032], [x + .12, y + .185, .032], [x - .12,
      y + .185, .032], [0, 0, 1])
    g.set(STEEL, BRASS, N)
    bezel(g, x, y + .02, .06, .108, .01, .02)
    dial(g, r, x, y + .02, .07, .11, h, m)
    pendulum(c, x, y - .07, .055, .33, .05)
  }],
  // carved leaves, a door that has stayed shut, and two iron cones on chains
  cuckoo: [.19, .27, .62, 1.6, (c, r, x, y, h, m) => {
    const { g } = c
    const t = r.pick(WOOD)
    const leaf = t.map((v, i) => v * [.6, .62, .6][i])
    g.set(TIMBER, t, W).slab(x - .12, y - .15, 0, x + .12, y + .14, .12, .005)
    g.tri(g.v([x - .12, y + .14, .12], [0, 0, 1], 0, 0), g.v([x + .12, y + .14, .12], [0, 0, 1], .24, 0),
      g.v([x, y + .24, .12], [0, 0, 1], .12, .1))
    for (const s of [-1, 1]) {
      g.push().move(x, y + .25, .075).rotZ(s * -.695)
      g.set(TIMBER, leaf, W).slab(s > 0 ? -.005 : -.205, -.012, -.075, s > 0 ? .205 : .005, .006, .085, .004)
      g.pop()
    }
    for (let i = 0; i < 9; i++) {
      const a = -2.5 + i * .625 - 1.571 + 1.571
      const L = .055 + (i % 2) * .018
      const p = [x + Math.sin(a) * .115, y - .01 + Math.cos(a) * -.115]
      g.set(TIMBER, leaf.map(v => v * r.r(.85, 1.2)), W).push().move(p[0], p[1], .122).rotZ(Math.PI - -a)
      g.sheet(6, 4,
        (u,
          v) => [(u - .5) * 2 * .024 * Math.sin(Math.min(1, v * 1.05) * Math.PI) ** .7, v * L,
          .012 * Math.sin(v * Math.PI) - Math.abs(u - .5) * .008])
      g.pop()
    }
    g.set(TIMBER, leaf, W).slab(x - .03, y + .1, .12, x + .03, y + .165, .127, .003)
    g.set(STEEL, BRASS, N).cyl([x + .02, y + .13, .127], [x + .02, y + .13, .132], .004, .004, 6)
    dial(g, r, x, y - .01, .13, .072, h, m, { face: r.pick([[.2, .12, .07], [1.1, 1, .8]]), ink: undefined })
    for (const [s, L] of [[-1, r.r(.25, .4)], [1, r.r(.3, .46)]]) {
      g.set(STEEL, [.8, .7, .5], N).cyl([x + s * .05, y - .15, .06], [x + s * .05, y - .15 - L, .06], .0028, .0028, 5,
        false)
      g.set(CERAMIC, [.07, .06, .055], C).lathe(x + s * .05, y - .15 - L - .085, .06, [[0, 0], [.009, .012], [.019,
        .045], [.02, .07], [.008, .085], [0, .088]], 10)
    }
    pendulum(c, x, y - .15, .03, .2, .024)
  }],
  // the hour and the minute on little plates that fall over
  flap: [.17, .09, .09, 1.5, ({ g }, r, x, y, h, m) => {
    // hours and minutes go out together
    const t = r.pick(PAINT)
    g.set(CERAMIC, t, C).slab(x - .165, y - .085, 0, x + .165, y + .085, .09, .018)
    const i0 = g.ni
    const n0 = g.n
    for (const [s, q] of [[-1, String(h || 12).padStart(2, '0')], [1, String(m % 60).padStart(2, '0')]]) {
      text(g, q, x + s * .073, y, .0905, .105, [.035, .035, .04], { ink: 2, pad: .06 })
      g.set(CERAMIC, [.002, .002, .002], C).quad([x + s * .073 - .06, y - .0012, .0912], [x + s * .073 + .06, y - .0012,
        .0912], [x + s * .073 + .06, y + .0012, .0912], [x + s * .073 - .06, y + .0012, .0912], [0, 0, 1])
    }
    g.lit(M.SIGN, i0, n0)
  }],
  ship: [.2, .2, .2, 1.4, ({ g }, r, x, y, h, m) => {
    g.set(STEEL, BRASS, { rust: .25, grow: .05 })
    bezel(g, x, y, 0, .13, .062, .05)
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6
      g.cyl([x + Math.cos(a) * .168, y + Math.sin(a) * .168, .025], [x + Math.cos(a) * .168, y + Math.sin(a) * .168,
        .046], .012, .01, 6)
    }
    bezel(g, x, y, .03, .118, .016, .045)
    dial(g, r, x, y, .05, .12, h, m, { face: [1.15, 1.13, 1.05] })
  }],
  // on its own small shelf, two bells on its head
  alarm: [.13, .16, .12, 1.4, ({ g }, r, x, y, h, m) => {
    const t = r.pick(PAINT)
    g.set(TIMBER, r.pick(WOOD), W).slab(x - .12, y - .11, 0, x + .12, y - .092, .13, .004)
    for (const s of [-1, 1]) {
      g.slab(x + s * .085 - .006, y - .16, 0, x + s * .085 + .006, y - .11, .08, .003)
    }
    g.set(CERAMIC, t, C)
    bezel(g, x, y - .005, .03, .064, .011, .065, 24)
    g.cyl([x, y - .005, .028], [x, y - .005, .032], .074, .074, 20)
    dial(g, r, x, y - .005, .08, .066, h, m)
    g.set(STEEL, BRASS, N)
    for (const s of [-1, 1]) {
      g.push().move(x + s * .042, y + .062, .06).rotZ(-s * .5).lathe(0, 0, 0, [[.03, 0], [.027, .013], [.014, .023], [0,
        .026]], 14).pop()
      g.cyl([x + s * .04, y - .055, .06], [x + s * .058, y - .092, .06], .005, .005, 6)
    }
  }]
}

// as many as the wall takes, side by side and never over each other
export function wallOf(c, L, H, h, m, wrong, i) {
  const { g } = c
  const r = diceFor('clock wall', c.seed, i)
  const used = []
  const chance = Object.fromEntries(Object.entries(CLOCKS).map(([k, v]) => [k, v[3]]))
  g.own(r)
  let odd = null
  for (let t = 0; t < 90 && used.length < 13; t++) {
    const k = r.weighted(chance)
    const [w, up, dn, , draw] = CLOCKS[k]
    const x = r.r(-L + w, L - w)
    const y = r.r(.98 + dn, H - .35 - up)
    if (y - dn < .95 ||
      used.some(q => x - w < q[1] + .035 && x + w > q[0] - .035 && y - dn < q[3] + .035 && y + up > q[2] - .035))
    {
      continue
    }
    used.push([x - w, x + w, y - dn, y + up])
    if (k === 'alarm' || k === 'cuckoo' || k === 'sun') chance[k] *= .3
    const bad = wrong && !odd && y > 1.25 && y < 1.75 && (k === 'office' || k === 'kitchen' || k === 'ship')
    if (bad) odd = [x, y]
    g.hit(x, y + (up - dn) / 2, .04, w * 2, up + dn, .08)
    draw(c, r, x, y, bad ? (h + 5) % 12 : h, bad ? (m + 21) % 60 : m)
  }
  g.back()
  return odd
}

export function tall(c, h, m) { // taller than he is, standing on the floor, its back to z = 0
  const { g } = c
  const r = diceFor('clock case', c.seed)
  const t = r.pick(WOOD)
  const o = t.map(v => v * .8)
  const z = .3
  g.own(r)
  g.set(TIMBER, o, W).slab(-.27, 0, 0, .27, .1, z + .03, .012)
  g.set(TIMBER, t, W).slab(-.24, .1, 0, .24, .52, z, .008)
  g.set(TIMBER, o, W).slab(-.17, .16, z, .17, .46, z + .012, .008).slab(-.26, .52, 0, .26, .56, z + .02, .012)
  g.set(TIMBER, t, W).slab(-.19, .56, 0, .19, 1.52, .03, .004)
  for (const s of [-1, 1]) {
    g.slab(s * .175 - .02, .56, .03, s * .175 + .02, 1.52, z - .03, .006)
  }
  g.set(CERAMIC, INK, C).quad([-.155, .57, .032], [.155, .57, .032], [.155, 1.52, .032], [-.155, 1.52, .032], [0, 0, 1])
  g.set(TIMBER, o, W).slab(-.27, 1.52, 0, .27, 1.565, z + .02, .012)
  g.set(TIMBER, t, W).slab(-.24, 1.565, 0, .24, 2.04, z - .01, .006).slab(-.27, 2.04, 0, .27, 2.075, z + .02, .012)
  for (const s of [-1, 1]) {
    g.set(TIMBER, o, W).lathe(s * .215, 1.57, z + .005, [[.022, 0], [.022, .03], [.013, .05], [.017, .23], [.013, .41],
      [.022, .43], [.022, .465]], 12)
    g.push().move(s * .015, 2.075, 0)
    const n = 14
    g.sheet(n, 1, (u, v) => {
      const q = s > 0 ? u : 1 - u
      const X = s * .25 * q
      const Y = .05 + .13 * Math.sin(q * 2.2) ** 2 * (1 - q * .55)
      return [X, Y * (1 - v), z - .02]
    })
    g.pop()
  }
  g.set(STEEL, BRASS, N).lathe(0, 2.1, z - .02, [[.018, 0], [.03, .03], [.012, .06], [.02, .09], [0, .15]], 12)
  bezel(g, 0, 1.8, z - .01, .172, .018, .022)
  dial(g, r, 0, 1.8, z + .004, .174, h, m)
  g.set(STEEL, BRASS, N)
  for (const x of [-.075, .075]) {
    const y = r.r(.75, 1.05)
    g.cyl([x, y + .2, .13], [x, 1.5, .13], .003, .003, 5, false).cyl([x, y, .13], [x, y + .2, .13], .027, .027, 14)
  }
  pendulum(c, 0, 1.45, .085, .62, .07)
  g.back()
  g.hit(0, 1, z / 2, .54, 2.1, z)
}
