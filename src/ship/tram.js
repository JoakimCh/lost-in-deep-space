// The tram in its tunnel under the great halls. The car is a room of its own; every stop has the very same one, so he
// can be moved from one to the other while the
// door is shut. What goes past outside during a ride (tunnel, rail, lamps, the shut gates of other stops) is drawn here
// too and moved by game/tram.js.
// All of it in the car's own frame: 20 by 4 metres, x along the line, the platform and the door at z = 4, the far wall
// of the tunnel towards -z.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { rose } from './props.js'

const { PANEL, STEEL, RUBBER, FABRIC, CERAMIC, LAMP, GLOW, PAPER } = M
// the middle of the car, and of the rail
export const CAR = { x0: 2.5, x1: 17.5, z0: 1.2, z1: 3.88, mid: 10 }
export const MZ = 2.54
export const TRACK = MZ
const SHELL = { rust: .05, grow: .03, ex: 4 }
const IRON = { rust: .5, grow: .1 }
const CLEAN = { rust: .1, grow: .03 }
const WHITE = [.93, .92, .87]
const SILL = .92
const HEAD = 2.16
const SIDE = [2.62, 5.6, 8.52, 11.48, 14.4, 17.38]

// Panes: [middle, width, height, which way it faces (0: along z, 1: along x)]
export const PANES = [
  ...SIDE.slice(1).map((x,
    i) => [[(x + SIDE[i]) / 2, (SILL + HEAD) / 2, CAR.z0 + .05], x - SIDE[i] - .1, HEAD - SILL, 0]
  ),
  ...[[2.62, 5.6], [5.6, 8.9], [11.1, 14.4], [14.4, 17.38]].map((
    [a, b]
  ) => [[(a + b) / 2, (SILL + HEAD) / 2, CAR.z1 - .05], b - a - .1, HEAD - SILL, 0]),
  ...[CAR.x0 + .05, CAR.x1 - .05].map(x => [[x, (SILL + HEAD) / 2, MZ], CAR.z1 - CAR.z0 - .56, HEAD - SILL, 1])
]

// a long plate from a to b, each [z, y]
const strip = (g, x0, x1, a, b, t) => {
  const dy = b[1] - a[1]
  const dz = b[0] - a[0]
  g.push().move(0, a[1], a[0]).rotX(Math.atan2(-dy, dz)).slab(x0, 0, -.004, x1, t, Math.hypot(dy, dz) + .004, .003)
    .pop()
}

const TEAL = [.1, .5, .52]
const NONE = { rust: 0, grow: 0 }
const LINE = [.42, .72, .75]
const GLASS = [.03, .036, .04]

const along = (C, v) => {
  const t = Math.min(.99999, Math.max(0, v)) * (C.length - 1)
  const i = Math.floor(t)
  const f = t - i
  const a = C[i]
  const b = C[i + 1]
  return a.map((q, k) => q + (b[k] - q) * f)
}

// One smooth moulded surface along the car: its outline as [z, y], drawn from x0 to x1. It faces +z where the outline
// goes up, down where it goes towards +z
const skin = (g, x0, x1, P, n = 14) => {
  const C = curve(P.map(p => [p[0], p[1], 0]), n)
  return g.sheet(Math.max(2, Math.ceil((x1 - x0) / 2.4)), n, (u, v) => {
    const p = along(C, v)
    return [x0 + (x1 - x0) * u, p[1], p[0]]
  })
}

const line = (g, x0, y0, z0, x1, y1, z1, col = LINE) =>
  g.set(GLOW, col, { ...NONE, ex: 1 }).slab(x0, y0, z0, x1, y1, z1, 0)

// A row of n seats in one shell, w long: x from 0 to w, its back against z = 0, looking towards -z. free: its back can
// be seen too
function seats(g, w, n, free) {
  const was = g.solid
  const P = [[.16, 1.07], [.195, .98], [.215, .74], [.245, .55], [.33, .458], [.46, .45], [.575, .462], [.612, .435], [
    .58,
    .395
  ], [.42, .36], [.24, .3], [.1, .16]].map(([d, y]) => [-d, y, 0])
  const C = curve(P, 22)
  const m = [-.3, .42]
  g.solid = false
  const shell = (C, n) => {
    g.set(CERAMIC, WHITE, SHELL).sheet(3, n, (u, v) => {
      const p = along(C, v)
      return [w * u, p[1], p[0]]
    })
    for (const [x, k] of [[0, 1], [w, -1]]) {
      g.sheet(n, 2, (u, v) => {
        const p = along(C, k > 0 ? u : 1 - u)
        return [x, m[1] + (p[1] - m[1]) * (1 - v), m[0] + (p[0] - m[0]) * (1 - v)]
      })
    }
  }
  shell(C, 22)
  if (free) {
    shell(curve([[-.1, .16, 0], [-.05, .3, 0], [-.06, .7, 0], [-.09, 1, 0], [-.12, 1.068, 0], [-.16, 1.07, 0]], 10), 10)
  }
  const q = w / n
  for (let i = 0; i < n; i++) {
    for (const [v0, v1] of [[.05, .27], [.33, .5]]) {
      const from = g.n
      g.set(FABRIC, TEAL, { ...NONE, grow: .04 }).sheet(8, 8, (u, v) => {
        const t = v0 + (v1 - v0) * v
        const p = along(C, t)
        const a = along(C, t - .02)
        const b = along(C, t + .02)
        const dy = b[1] - a[1]
        const dz = b[0] - a[0]
        const l = Math.hypot(dy, dz) || 1
        const X = Math.sin((u - .5) * Math.PI)
        const Y = Math.sin((v - .5) * Math.PI) * .5 + v - .5
        const k = (1 - X ** 6) * (1 - Y ** 6) * (.052 - .02 * Math.exp(-(X * X + Y * Y) * 1.6)) - .004
        const e = Math.max(0, Math.abs(Y) - .7) / .3
        const W = q / 2 - .022 - .06 * (1 - Math.sqrt(Math.max(0, 1 - e * e)))
        return [(i + .5) * q + X * W, p[1] - dz / l * k, p[0] + dy / l * k]
      })
      g.weave(from, 1.4, .9)
    }
  }
  g.solid = was
}

// The ship's own work: white moulded shells without a visible screw, dark glass, lines of light. The people who rode it
// have left only a glove and a paper
export function car(c, g, r) {
  // washed for longer than the rest of the ship
  const { x0, x1, z0, z1, mid } = CAR
  const back = L => L.map(([d, y]) => [z1 - d, y]).reverse()
  const front = L => L.map(([d, y]) => [z0 + d, y])
  const was = [g.kr, g.kg, g.dirt]
  g.solid = true
  g.place({ rust: .15, grow: .12, grime: .22 })
  g.set(CERAMIC, [.2, .215, .225], { rust: .02, grow: .03, ex: 4 }).slab(x0, -.12, z0, x1, 0, z1, .004).slab(mid - .95,
    -.1, z1 - .02, mid + .95, .004, 4.02, .003)
  g.solid = false
  g.set(CERAMIC, [.62, .65, .65], { ...CLEAN, ex: 4 })
  for (const z of [2.36, 3.2]) g.slab(x0 + .56, 0, z - .012, x1 - .56, .002, z + .012, 0)
  line(g, mid - .9, .004, z1 - .05, mid + .9, .007, z1 - .02)
  g.solid = true
  g.hit(mid, -.15, 2, 16, .3, 4.2)
  // the sides: a thin hull outside, one moulded sheet inside, with a line of light under the sill
  const LOW = [[.2, .002], [.17, .05], [.12, .22], [.09, .5], [.1, .72], [.15, .84], [.155, .9], [.1, .93], [0, .932]]
  const HIGH = [[.02, 2.155], [.09, 2.165], [.105, 2.28], [.16, 2.4], [.3, 2.49], [.52, 2.535], [.74, 2.545]]
  const CROWN = [[.8, 2.545], [.85, 2.52], [.96, 2.5], [1.34, 2.49], [1.72, 2.5], [1.83, 2.52], [1.88, 2.545]]
  for (const [a, b, z, s] of [[x0, x1, z0, 1], [x0, mid - .97, z1, -1], [mid + .97, x1, z1, -1]]) {
    const p = Math.min(z, z + s * .06)
    const q = Math.max(z, z + s * .06)
    g.set(CERAMIC, WHITE, SHELL).slab(a, -.02, p, b, SILL, q, .015).slab(a, HEAD, p, b, 2.36, q, .015)
    g.hit((a + b) / 2, 1.25, (p + q) / 2, b - a, 2.5, .12)
    g.solid = false
    g.set(CERAMIC, WHITE, SHELL)
    skin(g, a, b, s > 0 ? front(LOW) : back(LOW), 16)
    {
      const u = z + s * .1
      const v = z + s * .108
      line(g, a + .1, .735, Math.min(u, v), b - .1, .748, Math.max(u, v))
    }
    g.solid = true
  }
  g.set(CERAMIC, WHITE, SHELL).slab(mid - .97, 2.4, z1 - .08, mid + .97, 2.5, 3.96, .008).slab(mid - 1.03, 0, z1 - .13,
    mid - .955, 2.5, 3.96, .03).slab(mid + .955, 0, z1 - .13, mid + 1.03, 2.5, 3.96, .03)
  // the door is framed in light, so it is found in the dark
  {
    const z = z1 - .132
    for (const k of [-1, 1]) {
      line(g, mid + k * .99 - .006, .06, z - .002, mid + k * .99 + .006, 2.39, z + .004)
    }
    line(g, mid - .996, 2.384, z - .002, mid + .996, 2.396, z + .054)
  }
  // windows with round corners
  g.solid = false
  const pane = (o, U, w, h) => {
    const R = .17
    g.set(CERAMIC, WHITE, SHELL)
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      for (const k of [1, -1]) {
        const at = (u, v) => {
          const t = (i * j * k > 0 ? 1 - u : u) * 1.5708
          const a = w / 2 - R + Math.sin(t) * R
          const b = h / 2 - R + Math.cos(t) * R
          const X = i * (a + (w / 2 + .01 - a) * v)
          const Y = j * (b + (h / 2 + .01 - b) * v)
          return [o[0] + (U ? 0 : X) + (U ? k * .022 : 0), o[1] + Y, o[2] + (U ? X : k * .022)]
        }
        g.sheet(6, 2, U ? (u, v) => at(1 - u, v) : at)
      }
    }
  }
  for (const [o, w, h, U] of PANES) pane(o, U, w, h)
  for (const [L, z] of [[SIDE, z0 + .045], [[2.62, 5.6, 8.96, 11.04, 14.4, 17.38], z1 - .045]]) {
    for (const x of L) {
      g.set(CERAMIC, WHITE, SHELL).slab(x - .05, SILL, z - .05, x + .05, HEAD, z + .05, .035)
    }
  }
  // the ceiling: two bands of light the whole way, and a shallow crown between them
  {
    const P = [[z0 + .02, 2.38], [z0 + .1, 2.5], [z0 + .42, 2.6], [MZ, 2.65], [z1 - .42, 2.6], [z1 - .1, 2.5], [
      z1 - .02,
      2.38
    ]]
    g.set(CERAMIC, WHITE, SHELL)
    for (let i = 1; i < P.length; i++) strip(g, x0, x1, P[i - 1], P[i], .05)
    skin(g, x0, x1, front(HIGH), 14)
    skin(g, x0, x1, front(CROWN), 10)
    for (const [a, b] of [[x0, mid - .97], [mid + .97, x1]]) skin(g, a, b, back(HIGH), 14)
    skin(g, mid - .97, mid + .97, back([[.02, 2.4], ...HIGH.slice(3)]), 8)
    for (const z of [z0 + .77, z1 - .77]) {
      g.set(LAMP, [.92, 1, .97], { ex: 1 }).slab(x0 + .12, 2.542, z - .032, x1 - .12, 2.56, z + .032, 0)
    }
  }
  g.solid = true
  g.hit(mid, 2.62, MZ, 15, .1, z1 - z0)
  for (const x of [4.6, 10, 15.4]) c.lamp([x, 2.36, MZ], [1.0, 1.04, .98], 1, 5.6)
  // both ends alike: it never turns round, and nobody drives it. A desk the width of the car, with one dark pane let
  // into it
  for (const [x, s] of [[x0, 1], [x1, -1]]) {
    const p = Math.min(x, x + s * .08)
    const q = Math.max(x, x + s * .08)
    const X = d => x + s * d
    g.solid = true
    g.set(CERAMIC, WHITE, SHELL).slab(p, -.02, z0, q, SILL, z1, .02).slab(p, HEAD, z0, q, 2.6, z1, .02)
    for (const z of [z0 + .05, z1 - .05]) g.slab(p, SILL, z - .05, q, HEAD, z + .05, .035)
    g.hit((p + q) / 2, 1.3, MZ, .12, 2.6, z1 - z0)
    g.hit(X(.27), .44, MZ, .4, .88, z1 - z0 - .16)
    g.solid = false
    const D = curve([[.3, .002, 0], [.25, .1, 0], [.22, .4, 0], [.34, .62, 0], [.49, .76, 0], [.5, .8, 0], [.46, .825,
      0], [.12, .95, 0], [.02, .955, 0]], 18)
    const E = curve([[.02, 2.155, 0], [.1, 2.17, 0], [.13, 2.3, 0], [.2, 2.45, 0], [.3, 2.56, 0]], 8)
    const wide = (C, n) =>
      g.sheet(3, n, (u, v) => {
        const o = along(C, v)
        const t = s > 0 ? 1 - u : u
        return [X(o[0]), o[1], z0 + .09 + (z1 - z0 - .18) * t]
      })
    g.set(CERAMIC, WHITE, SHELL)
    wide(D, 18)
    wide(E, 8)
    const top = (d, z, k = .004) => [X(d), .825 + (.46 - d) * .3677 + k, z]
    const face = (d0, d1, a, b, k, uv) =>
      g.quad(
        ...(s > 0
          ? [top(d1, b, k), top(d1, a, k), top(d0, a, k), top(d0, b, k)]
          : [top(d1, a, k), top(d1, b, k), top(d0, b, k), top(d0, a, k)]),
        [0, 1, 0],
        uv
      )
    g.set(CERAMIC, GLASS, { ...NONE, ex: 2 })
    face(.17, .43, z0 + .3, z1 - .3, .004)
    for (const [a, b, n] of [[z0 + .36, z0 + .84, 82], [MZ - .33, MZ + .33, 83], [z1 - .84, z1 - .36, 81]]) {
      g.set(M.SCREEN, [1, 1, 1], { ...NONE, ex: n })
      face(.2, .4, a, b, .007, [0, 1, 1, 1, 1, 0, 0, 0])
    }
    {
      const u = X(.226)
      const v = X(.234)
      line(g, Math.min(u, v), .4, z0 + .3, Math.max(u, v), .412, z1 - .3)
    }
    g.solid = true
  }
  for (const x of [x0 + .75, x1 - .75]) {
    c.use('look', [x, 1.0, MZ], { what: 'tramdrive', label: 'The controls' })
  }
  // seats: white shells growing out of the walls, nothing under them but light, and a pad for each passenger. A long
  // row on the side of the door, pairs face to face by the windows of the hall
  for (const [a, b] of [[4, 8.3], [11.7, 16]]) {
    g.push().move(a, 0, z1)
    seats(g, b - a, 7)
    g.pop()
    g.solid = false
    line(g, a + .15, .318, z1 - .34, b - .15, .326, z1 - .325)
    g.solid = true
    g.hit((a + b) / 2, .22, z1 - .34, b - a, .46, .5)
    for (const x of [a + .92, b - .92]) {
      c.use('seat', [x, .6, z1 - .34], { what: 'tramseat', f: [0, 0, -1] })
    }
  }
  {
    const w = 1
    const u = z0 + .1
    for (const at of [4.25, 6.05, 12.15, 13.95]) {
      for (const [x, k] of [[at, 1], [at + 1.8, -1]]) {
        g.push().move(x, 0, k > 0 ? u : u + w).rotY(-k * Math.PI / 2)
        seats(g, w, 2, true)
        g.pop()
        g.hit(x + k * .15, .56, u + w / 2, .14, 1.02, w)
        g.hit(x + k * .36, .24, u + w / 2, .46, .46, w)
        c.use('seat', [x + k * .34, .6, u + w - .26], { what: 'tramseat', f: [k, 0, 0] })
      }
    }
  }
  // something to hold on to: two rails out of the ceiling, soft loops on them, a pole on either side of the door, a bar
  // along the windows
  g.solid = false
  const BAR = [1.35, 1.38, 1.4]
  g.set(STEEL, BAR, CLEAN)
  for (const z of [2.2, 3.08]) {
    const A = curve([[x0 + .5, 2.54, z], [x0 + .5, 2.32, z], [x0 + .57, 2.17, z], [x0 + .74, 2.12, z], [x0 + .95, 2.12,
      z]], 14)
    g.tube([...A, ...A.map(p => [2 * mid - p[0], p[1], z]).reverse()], .015, 8)
  }
  for (const z of [2.2, 3.08]) {
    for (const x of [6.8, 13.2]) g.cyl([x, 2.12, z], [x, 2.55, z], .009, .009, 7)
  }
  for (const x of [mid - 1.2, mid + 1.2]) {
    g.cyl([x, 0, 3.2], [x, 2.52, 3.2], .017, .017, 12)
    rose(g, x, .004, 3.2, .001)
    g.set(CERAMIC, WHITE, { ...CLEAN, ex: 2 }).cyl([x, .98, 3.2], [x, 1.62, 3.2], .024, .024, 14)
    line(g, x - .025, 1.63, 3.175, x + .025, 1.638, 3.225)
    g.set(STEEL, BAR, CLEAN)
  }
  g.cyl([8.3, 1.02, z0 + .2], [11.7, 1.02, z0 + .2], .014, .014, 9)
  for (const x of [8.52, 10, 11.48]) {
    g.cyl([x, 1.02, z0 + .08], [x, 1.02, z0 + .2], .009, .009, 7)
  }
  for (let i = 0; i < 16; i++) {
    const x = 3.5 + i * .86
    const z = i & 1 ? 2.2 : 3.08
    if (Math.abs(x - mid) < .8 || r.chance(.12)) continue
    g.push().move(x, 2.12, z).rotX(r.r(-.04, .04))
    g.set(RUBBER, [.45, .47, .48], NONE).slab(-.013, -.13, -.006, .013, .02, .006, .003)
    g.set(CERAMIC, WHITE, { ...NONE, ex: 2 }).tube(Array.from({ length: 17 }, (_, k) => {
      const t = k * .3927
      return [Math.sin(t) * (.052 + .014 * Math.cos(t + 3.1416)), -.185 - Math.cos(t) * .06, 0]
    }), .0085, 6)
    g.pop()
  }
  // over the seats a strip of dark glass: where the line goes, and what the owner of the line has to say
  g.push().move(0, 2.258, z1 - .128).rotY(Math.PI)
  for (const x of [-6.15, -13.85]) {
    g.set(CERAMIC, GLASS, { ...NONE, ex: 2 }).slab(x - 2.1, -.075, -.03, x + 2.1, .075, .006, .02)
  }
  {
    const on = (q, x, w) => text(g, q, x, .027, .0085, .075, [.012, .015, .017], { ink: 2, pad: .1, width: w, grow: 0 })
    on('STERN', -7.87, .42)
    on('EREBOS TRANSIT', -6.15, .95)
    on('BOW', -4.4, .3)
    on('HOLD ON. SHE LEANS.', -13.85, 1.25)
  }
  line(g, -8.05, -.034, .0065, -4.25, -.03, .0075, [.2, .5, .52])
  for (let i = 0; i < 9; i++) {
    g.set(GLOW, i === 4 ? [.75, .8, .7] : LINE, { ...NONE, ex: 1 }).cyl([-8.05 + i * .475, -.032, .0065], [
      -8.05 + i * .475,
      -.032,
      .009
    ], i === 4 ? .02 : .012, i === 4 ? .02 : .012, 14)
  }
  g.pop()
  // by the door: a white tablet on the pole, and a ring to put a thumb in
  g.push().move(mid + 1.2, 1.28, 3.2).rotY(Math.PI)
  g.set(CERAMIC, WHITE, { ...CLEAN, ex: 2 }).slab(-.075, -.19, .012, .075, .19, .06, .022)
  g.set(CERAMIC, GLASS, { ...NONE, ex: 2 }).slab(-.058, -.172, .055, .058, .172, .063, .003)
  text(g, 'STOPS', 0, .115, .0645, .03, [.012, .015, .017], { ink: 2, pad: 0, grow: 0 })
  g.set(GLOW, [.15, .95, .5], { ...NONE, ex: 1 }).tube(
    Array.from({ length: 21 }, (_, k) => [Math.sin(k * .31416) * .034, Math.cos(k * .31416) * .034 - .01, .064]),
    .0035,
    5
  )
  g.set(CERAMIC, [.7, .73, .73], { ...NONE, ex: 2 }).cyl([0, -.01, .06], [0, -.01, .066], .024, .022, 16)
  line(g, -.03, -.115, .0632, .03, -.111, .0645)
  g.pop()
  c.use('tram', [mid + 1.2, 1.28, 3.08])
  // what the last passengers left
  g.push().move(15.3, .487, z1 - .36).rotY(.5)
  g.set(FABRIC, [.5, .1, .09], NONE).slab(-.09, 0, -.045, .05, .022, .045, .01)
  for (let i = 0; i < 4; i++) {
    g.slab(.045, .002, -.045 + i * .023, .115 - Math.abs(i - 1.4) * .012, .02, -.026 + i * .023, .006)
  }
  g.pop()
  g.set(PAPER, [.9, .86, .72], { rust: 0, ex: 8 }).push().move(6.1, .483, z1 - .37).rotY(-.3).slab(-.12, 0, -.17, .12,
    .008, .17, .001).pop()
  g.solid = true
  ;[g.kr, g.kg, g.dirt] = was
}

// under and outside the car, only ever seen on one that comes the other way
export function belly(g) {
  g.place({ rust: .3, grow: .15, grime: .3 })
  g.set(CERAMIC, [.3, .33, .34], SHELL).slab(CAR.x0 + .1, -.5, CAR.z0 + .05, CAR.x1 - .1, -.12, CAR.z1 - .05, .04)
  g.set(STEEL, [.5, .5, .5], IRON)
  for (const x of [4.6, 15.4]) g.slab(x - 1, -.85, TRACK - .7, x + 1, -.4, TRACK + .7, .05)
  // the pointed ends of the other car
  for (const [x, s] of [[CAR.x0, 1], [CAR.x1, -1]]) {
    const nose = (y0, y1, k) => (u, v) => {
      const a = Math.PI * (s > 0 ? u : 1 - u)
      const q = k(v)
      return [x - s * 1.25 * Math.sin(a) ** .8 * q, y0 + (y1 - y0) * v,
        MZ - Math.cos(a) * (CAR.z1 - CAR.z0) / 2 * (.9 + .1 * q)]
    }
    g.set(CERAMIC, WHITE, SHELL).sheet(20, 8, nose(-.5, .95, v => .72 + .28 * Math.sin(v * 1.5708)))
    g.set(CERAMIC, GLASS, { ...NONE, ex: 2 }).sheet(20, 8, nose(.95, 2.62, v => Math.cos(v * 1.4)))
    g.set(GLOW, LINE, { ...NONE, ex: 1 }).sheet(20, 2, (u, v) => {
      const p = nose(.7, .73, () => 1)(u, v)
      p[0] -= s * .012
      return p
    })
  }
}

const hoop = (g, x, w, t) => {
  const Q = [[-.55, -1.1], [-.55, 2.5], [.15, 3.35], [2.15, 3.6], [3.95, 3.35], [4.2, 2.9]]
  for (let i = 1; i < Q.length; i++) strip(g, x - w, x + w, Q[i - 1], Q[i], t)
}

// the tunnel from X0 to X1. At a stop there is a hole for the door
export function tube(g, r, X0 = -10, X1 = 30, stop = true) {
  const O = { rust: .3, grow: .1 }
  g.solid = false
  g.set(STEEL, [.62, .66, .66], O)
  const Q = [[-.6, -1.1], [-.6, 2.5], [.1, 3.42], [2.15, 3.68], [4.05, 3.4]]
  for (let x = X0; x < X1; x += 4) {
    for (let i = 1; i < Q.length; i++) { strip(g, x + .02, x + 3.98, Q[i - 1], Q[i], .06) }
  }
  g.set(PANEL, [.5, .52, .5], O).slab(X0, -1.16, -.6, X1, -1.1, 4.3, .01)
  g.set(STEEL, [.62, .66, .66], O)
  for (let x = X0; x < X1; x += 4) {
    if (!stop || x < 6 || x > 10) g.slab(x + .02, -1.1, 4.06, x + 3.98, 3.42, 4.12, .01)
  }
  if (stop) {
    g.slab(6.02, -1.1, 4.06, 8.98, 3.42, 4.12, .01).slab(11.02, -1.1, 4.06, 13.98, 3.42, 4.12, .01).slab(8.98, 2.46,
      4.06, 11.02, 3.42, 4.12, .01).slab(8.98, -1.1, 4.06, 11.02, -.03, 4.12, .01)
  }
  g.set(STEEL, [.75, .72, .68], { rust: .8, grow: .3 })
  for (let x = X0; x <= X1; x += 4) {
    hoop(g, x, .09, .14)
    if (!stop || Math.abs(x - 10) > 1.2) g.slab(x - .09, -1.1, 3.95, x + .09, 3.4, 4.08, .02)
  }
  for (const x of [X0, X1]) hoop(g, x, .3, .3)
  for (const [y, z, R, t] of [[.1, -.42, .09, [.9, .5, .35]], [.4, -.45, .055, [.55, .6, .6]], [2.75, -.2, .05, [1.2,
    .85, .3]], [3.02, .06, .035, [.4, .4, .4]], [1.32, -.5, .035, [1.1, .3, .16]], [1.46, -.5, .035, [.25, .45, .55]], [
    1.95,
    -.47,
    .06,
    [.8, .8, .76]
  ]]) {
    g.set(STEEL, t, O).cyl([X0, y, z], [X1, y, z], R, R, 10, false)
    for (let x = X0 + 2; x < X1; x += 4) {
      g.cyl([x - .06, y, z], [x + .06, y, z], R + .02, R + .02, 10)
    }
  }
  // the same places as in TUBELAMPS
  for (let x = X0 + 2; x < X1; x += 8) {
    g.set(STEEL, [.8, .8, .8], O).slab(x - .7, 3.05, .25, x + .7, 3.2, .5, .02)
    g.set(LAMP, [1, .72, .4], { ex: 1 }).slab(x - .62, 3.02, .28, x + .62, 3.06, .47, .008)
  }
  for (let i = 0; X0 + 5 + i * 13 < X1; i++) {
    g.push().move(X0 + 5 + i * 13, 1.68, -.52)
    text(g, 'KEEP INSIDE', 0, 0, .01, .22, [.85, .82, .7], { ink: 1 })
    g.pop()
  }
}

export function hatch(g) { // the door at either end of the tube, lifted out of the way for a car
  g.solid = false
  g.set(PANEL, [.5, .53, .52], { rust: .5, grow: .1 }).slab(-.12, -1.1, -.55, .12, 3.6, 4.08, .02)
  g.set(STEEL, [.8, .8, .78], { rust: .5, grow: .1 })
  for (const y of [-.7, .5, 1.7, 2.9]) g.slab(-.24, y - .1, -.5, .24, y + .1, 4.04, .03)
  for (const z of [.6, 3]) g.slab(-.2, -1, z - .09, .2, 3.5, z + .09, .02)
  for (let i = 0; i < 16; i++) {
    g.set(PANEL, i & 1 ? [.1, .1, .1] : [1.3, .9, .18], { rust: .4, grow: 0 }).slab(-.13, -1.12, -.5 + i * .284, .13,
      -.86, -.5 + (i + 1) * .284, .003)
  }
}

// where tube() hangs them
export const lampsAlong = (X0, X1) => {
  const L = []
  for (let x = X0 + 2; x < X1; x += 8) L.push([x, 2.8, .4])
  return L
}

export function rail(g, X0, X1) { // the beam it rides on
  g.solid = false
  g.set(PANEL, [.42, .45, .45], { rust: .7, grow: .2 }).slab(X0, -1.5, TRACK - .42, X1, -1.1, TRACK + .42, .02).slab(X0,
    -1.1, TRACK - .16, X1, -.86, TRACK + .16, .01)
  g.set(STEEL, [1.3, 1.25, 1.2], { rust: .3, grow: 0 }).slab(X0, -.86, TRACK - .2, X1, -.82, TRACK + .2, .005)
  g.set(STEEL, [.7, .5, .35], IRON)
  for (let x = X0 + .5; x < X1; x += 1) {
    g.slab(x - .08, -1.12, TRACK - .5, x + .08, -1.04, TRACK + .5, .008)
  }
}

// the shut gate of a stop he does not get off at: two leaves with a window each, light behind them, the name above
export function stopGate(g, name) {
  g.solid = false
  g.set(CERAMIC, WHITE, SHELL).slab(8.9, -.03, 4.14, 11.1, 2.5, 4.18, .006)
  for (const x of [9.12, 10.12]) {
    g.set(GLOW, [.16, .11, .06], { ...NONE, ex: 1 }).slab(x, SILL, 4.13, x + .76, HEAD, 4.145, .01)
  }
  g.set(CERAMIC, TEAL, { ...CLEAN, ex: 4 }).slab(8.98, .7, 4.125, 11.02, .8, 4.14, .003)
  g.set(RUBBER, [.3, .3, .3], NONE).slab(9.985, 0, 4.125, 10.015, 2.46, 4.14, .002)
  g.push().move(10, 2.82, 4.05).rotY(Math.PI)
  text(g, name, 0, 0, 0, .34, [.1, .5, .52], { ink: 2, width: 3 })
  g.pop()
}

export function gate(g, k) { // the car's own sliding door: white, two panes, a rubber edge
  const a = k.w / 2
  const h = k.h
  g.place({ rust: .2, grow: .12, grime: .28 })
  g.set(CERAMIC, WHITE, SHELL).slab(-a, 0, -.035, a, SILL, .035, .012).slab(-a, HEAD, -.035, a, h, .035, .012)
  for (const x of [-a, -.07, a - .14]) g.slab(x, SILL, -.035, x + .14, HEAD, .035, .012)
  g.set(CERAMIC, TEAL, { ...CLEAN, ex: 4 }).slab(-a, .7, -.04, a, .8, .04, .003)
  g.set(STEEL, [1.3, 1.3, 1.25], CLEAN)
  for (const z of [-1, 1]) {
    for (const x of [-.13, .13]) {
      g.cyl([x, .95, z * .065], [x, 1.35, z * .065], .012, .012, 8).cyl([x, .97, 0], [x, .97, z * .065], .008, .008, 6)
        .cyl([x, 1.33, 0], [x, 1.33, z * .065], .008, .008, 6)
    }
  }
  g.set(RUBBER, [.3, .3, .3], NONE)
  for (const x of [-a, a - .02]) g.slab(x, 0, -.04, x + .02, h, .04, .004)
}
