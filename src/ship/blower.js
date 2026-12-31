// What a fan room is for: the blower that feeds the small ducts, and the filters everything has to pass. Drawn round
// the middle of the room, long along x.
import { made } from './made.js'
import { M } from './geo.js'
import { Dice } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, FABRIC, PAPER, TIMBER } = M
const BARE = [1.05, 1.03, .98]
const DARK = [.45, .45, .47]
const OK = { rust: .25, grow: .1 }
const TAU = 6.2832

// the inlet looks towards +z, the outlet goes up through the ceiling at -x
function blower(c, g, r, H) {
  // a snail: the wall draws away from the wheel all the way round
  const col = r.pick([[.5, .62, .58], [.86, .66, .24], [.6, .66, .74]])
  const y = 1.08
  const w = .36
  const skin = { rust: .35, grow: .12 }
  const R = a => .52 + .34 * a / TAU
  const n = g.low ? 26 : 44
  const at = a => [Math.cos(Math.PI - a) * R(a), y + Math.sin(Math.PI - a) * R(a)]
  g.set(PANEL, col, skin)
  const P = Array.from({ length: n + 1 }, (_, i) => at(TAU - i / n * TAU))
  for (let i = 0; i < n; i++) {
    const [a, b] = [P[i], P[i + 1]]
    const q = Math.hypot(b[0] - a[0], b[1] - a[1])
    const N = [(a[1] - b[1]) / q, (b[0] - a[0]) / q]
    const s = N[0] * (a[0]) + N[1] * (a[1] - y) < 0 ? -1 : 1
    const nn = [N[0] * s, N[1] * s, 0]
    const k = i * .1
    const A = [a[0], a[1], w]
    const B = [b[0], b[1], w]
    const C = [b[0], b[1], -w]
    const D = [a[0], a[1], -w]
    s > 0
      ? g.quad(A, B, C, D, nn, [k, 0, k + .1, 0, k + .1, .72, k, .72])
      : g.quad(D, C, B, A, nn, [k, 0, k + .1, 0, k + .1, .72, k, .72])
  }
  for (const s of [-1, 1]) {
    const hole = s > 0 ? .36 : .05
    g.sheet(n, 1, (u, v) => {
      const a = (s > 0 ? u : 1 - u) * TAU
      const [X, Y] = at(a)
      const q = v
      const hx = Math.cos(Math.PI - a) * hole
      const hy = y + Math.sin(Math.PI - a) * hole
      return [hx + (X - hx) * q, hy + (Y - hy) * q, s * w]
    })
  }
  // the seams
  g.set(STEEL, BARE, OK)
  for (const s of [-1, 1]) g.tube(P.map(p => [p[0], p[1], s * w]), .018, 6)
  // the cloth joint that keeps the shaking out of the ducts
  const x1 = -.86
  const d = .3
  g.set(PANEL, col, skin).slab(x1, y - .05, -w, x1 + .46, y + .75, w, .015).slab(x1 + .02, y + .75, -d, x1 + .44, H, d,
    .012)
  g.set(STEEL, BARE, OK).slab(x1 - .05, y + .72, -w - .05, x1 + .51, y + .78, w + .05, .006).slab(x1 - .03, H - .06,
    -d - .05, x1 + .49, H, d + .05, .006)
  g.set(FABRIC, [.3, .29, .27], { rust: 0, grow: .1 })
  for (let i = 0; i < 4; i++) {
    g.slab(x1 + .005, y + .95 + i * .06, -d - .015, x1 + .455, y + 1 + i * .06, d + .015, .02)
  }
  g.push().move(0, y, w)
  g.set(STEEL, BARE, OK).push().rotX(Math.PI / 2).lathe(0, 0, 0, [[.36, -.1], [.36, 0], [.42, .07], [.45, .075], [.45,
    .06], [.39, 0]], n).pop()
  g.set(STEEL, [.05, .05, .05], OK).cyl([0, 0, -.6], [0, 0, -.58], .5, .5, 24)
  c.turning([0, 0, 0], () => {
    const own = g.rng
    g.rng = new Dice(7)
    g.set(STEEL, [.8, .78, .72], { rust: .3, grow: 0 })
    const m = g.low ? 14 : 26
    for (let i = 0; i < m; i++) {
      g.push().rotZ(i / m * TAU).move(0, .31, -.2).rotY(.5)
      g.slab(-.004, -.045, -.16, .004, .045, .16, .002)
      g.pop()
    }
    g.cyl([0, 0, -.38], [0, 0, -.36], .36, .36, 26).cyl([0, 0, -.36], [0, 0, -.1], .05, .035, 12)
    for (let i = 0; i < 3; i++) {
      g.push().rotZ(i * TAU / 3)
      g.slab(-.014, 0, -.06, .014, .34, -.045, .003)
      g.pop()
    }
    g.rng = own
  }, 'z')
  g.set(STEEL, BARE, OK)
  for (const q of [.1, .2, .3, .4]) {
    g.tube(Array.from({ length: 29 }, (_, i) => [Math.cos(i / 28 * TAU) * q, Math.sin(i / 28 * TAU) * q, .085]), .0045,
      4)
  }
  for (let i = 0; i < 4; i++) {
    g.cyl([Math.cos(i * .785) * .42, Math.sin(i * .785) * .42, .085], [-Math.cos(i * .785) * .42,
      -Math.sin(i * .785) * .42, .085], .006, .006, 5)
  }
  g.pop()
  // the frame on springs, and the motor that drives it through a belt
  g.set(STEEL, DARK, { rust: .45, grow: .1 })
  for (const s of [-1, 1]) g.slab(-.85, .1, s * .36 - .04, 1.55, .19, s * .36 + .04, .006)
  for (const x of [-.75, .35, 1.45]) {
    g.slab(x - .04, .1, -.36, x + .04, .18, .36, .005)
    for (const s of [-1, 1]) {
      g.cyl([x, 0, s * .36], [x, .02, s * .36], .07, .07, 10)
      g.tube(
        Array.from({ length: 22 },
          (_, i) => [x + Math.cos(i * 1.1) * .035, .02 + i * .0038, s * .36 + Math.sin(i * 1.1) * .035]),
        .006,
        4
      )
    }
  }
  g.slab(-.1, .19, -.33, .1, .34, .33, .01)
  g.set(PANEL, [.28, .36, .46], OK).push().move(1.15, .47, .1).rotX(Math.PI / 2)
  g.lathe(0, -.28, 0, [[0, 0], [.13, 0], [.19, .03], [.2, .07], [.2, .46], [.19, .5], [.1, .53], [0, .53]], 24)
  g.pop()
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12
    g.push().move(1.15, .47, 0).rotZ(a)
    g.slab(-.006, .19, -.12, .006, .225, .3, .002)
    g.pop()
  }
  g.slab(.98, .19, -.16, 1.32, .27, .34, .01).slab(1.07, .66, -.02, 1.23, .76, .16, .01)
  const zb = -.52
  const pulley = (x, Y, q) =>
    g.set(STEEL, [.75, .74, .7], OK).cyl([x, Y, zb - .035], [x, Y, zb + .035], q, q, 26).cyl([x, Y, zb - .045], [x, Y,
      -.3], .025, .025, 10)
  pulley(0, y, .3)
  pulley(1.15, .47, .1)
  {
    const a = Math.atan2(.47 - y, 1.15)
    const D = Math.hypot(1.15, .47 - y)
    const t = Math.asin(.2 / D)
    g.set(RUBBER, [.35, .35, .35], { rust: 0, grow: 0 })
    for (const s of [-1, 1]) {
      const k = a + s * (Math.PI / 2 - t)
      g.push()
      const p = [Math.cos(k) * .3, y + Math.sin(k) * .3]
      const q = [1.15 + Math.cos(k) * .1, .47 + Math.sin(k) * .1]
      for (const e of [-.017, .017]) {
        g.cyl([p[0], p[1], zb + e], [q[0], q[1], zb + e], .011, .011, 6, false)
      }
      g.pop()
    }
  }
  g.set(PANEL, [1.05, .78, .15], { rust: .5, grow: .05 }).slab(-.36, y - .02, zb - .075, .36, y + .02, zb - .068, .003)
    .slab(1.0, .45, zb - .075, 1.3, .49, zb - .068, .003)
  g.set(STEEL, BARE, OK).tube([[1.15, .76, .07], [1.15, .95, .07], [1.35, 1.0, .07], [1.6, .6, .07], [1.6, .02, .07]],
    .014, 6)
  g.hit(-.05, .95, 0, 1.7, 1.9, 1)
  g.hit(-.63, H / 2, 0, .5, H, .66)
  g.hit(1.15, .4, 0, .75, .8, 1)
}

// a cassette: paper folded in and out in a frame. dirt: 0 as delivered, 1 no air gets through any more
function pleats(g, r, x, y, z, w, h, dirt, face) {
  const m = g.low ? 9 : 15
  const n0 = g.n
  const ph = r.r(0, 6)
  g.set(FABRIC, [1, 1, 1], { rust: 0, grow: .05 }).sheet(m * 2, 6, (u, v) => {
    const k = Math.round(u * m * 2)
    const X = (u - .5) * w * .92
    return [x + (face > 0 ? X : -X), y + (v - .5) * h * .92,
      z + face * ((k & 1 ? .028 : .062) + .004 * Math.sin(v * 9 + ph + k))]
  }).paint(n0, (u, v) => {
    const k = Math.round(u * m * 2) & 1
    const d = Math.min(1, dirt * (.65 + .5 * v + .25 * Math.sin(u * 5 + ph)))
    return [0, 1, 2].map(i => (1.15 - i * .05) * (1 - d) * (k ? .7 : 1) + [.06, .052, .045][i] * d)
  })
}

const cassette = (g, r, x, y, z, w, h, dirt) => {
  g.set(TIMBER, [1.3, 1, .7], { rust: 0, grow: .05 }).slab(x - w / 2, y - h / 2, z - .07, x + w / 2, y - h / 2 + .025,
    z + .07, .004).slab(x - w / 2, y + h / 2 - .025, z - .07, x + w / 2, y + h / 2, z + .07, .004).slab(x - w / 2,
      y - h / 2, z - .07, x - w / 2 + .025, y + h / 2, z + .07, .004).slab(x + w / 2 - .025, y - h / 2, z - .07,
      x + w / 2, y + h / 2, z + .07, .004)
  for (const s of [-1, 1]) pleats(g, r, x, y, z, w, h, s > 0 ? dirt : dirt * .55, s)
}

export function fanroom(...a) {
  return made('iron', fanroom_, a)
}

function fanroom_({ c, g, r }, H, A) {
  const own = g.rng
  g.rng = new Dice(r.i(0, 1e9))
  g.push().move(-A + 1.1, 0, 0)
  blower(c, g, r, H)
  g.pop()
  // the wall of filters: three across, two high, and somebody was half way through changing them
  const x = Math.min(A - 1.35, 1.7)
  const w = .72
  const h = .84
  g.push().move(x, 0, 0)
  g.set(STEEL, DARK, { rust: .35, grow: .1 })
  for (const q of [-1.5, -.5, .5, 1.5]) {
    g.slab(q * (w + .05) - .022, 0, -.09, q * (w + .05) + .022, 1.98, .09, .005)
  }
  for (const y of [.12, 1.02, 1.93]) g.slab(-1.18, y - .03, -.09, 1.18, y + .03, .09, .005)
  for (const s of [-1, 1]) g.slab(s * 1.155 - .05, 0, -.36, s * 1.155 + .05, .05, .36, .006)
  const gone = r.i(0, 5)
  const fresh = r.i(0, 5)
  for (let i = 0; i < 6; i++) {
    const X = (i % 3 - 1) * (w + .05)
    const Y = .58 + (i / 3 | 0) * .9
    if (i === gone) continue
    cassette(g, r, X, Y, 0, w, h, i < fresh ? r.r(.05, .2) : r.r(.8, 1))
    g.solid = false
    g.set(PAPER, [1, .95, .8], { rust: 0, ex: 99 }).slab(X - .09, Y - h / 2 + .002, .071, X + .09, Y - h / 2 + .024,
      .073, 0)
    g.solid = true
  }
  g.hit(0, 1, 0, 2.4, 2, .2)
  // the one that came out, leaning against the rest
  g.push().move(r.r(.2, .5), 0, .5).rotX(-.26)
  cassette(g, r, 0, .44, 0, w, h, 1)
  g.pop()
  g.hit(.35, .4, .45, .75, .8, .3)
  g.push().move(-.75, 0, .75).rotY(r.r(-.3, .3))
  for (let i = 0, m = r.i(1, 3); i < m; i++) {
    g.push().move(r.r(-.02, .02), .08 + i * .15, 0).rotX(Math.PI / 2)
    cassette(g, r, 0, 0, 0, w, h * .9, 0)
    g.pop()
  }
  g.hit(0, .2, 0, .74, .4, .78)
  g.pop()
  g.pop()
  g.rng = own
  c.use('look', [x, 1.3, .15], { what: 'filters', label: 'The filters' })
}
