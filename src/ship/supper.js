// The table in a shared galley: laid for a meal, somebody halfway through the potatoes, or the chairs up because the
// floor was next.
import { M, curve } from './geo.js'
import { chair } from './household.js'
import { leg } from './turner.js'
import { spin } from './shared.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, TIMBER, CERAMIC, FABRIC } = M
const TAU = Math.PI * 2
const N = { rust: 0, grow: .05 }
const C2 = { rust: 0, grow: .06, ex: 2 }
const L4 = { rust: .12, grow: .1, ex: 4 }
const S = { rust: .15, grow: .03 }
const WOOD = [[1.25, .92, .6], [.8, .52, .33], [1.0, .68, .42]]

const CHECK = [[[.62, .13, .1], [.9, .86, .74]], [[.16, .32, .5], [.88, .88, .82]], [[.2, .42, .26], [.9, .87, .74]], [[
  .78,
  .52,
  .14
], [.92, .88, .76]]]

const GLAZE = [[.75, .2, .13], [.16, .4, .52], [.85, .6, .14], [.25, .45, .22], [.9, .87, .78]]
const A = .78
const B = .36
const TOP = .768

// Where there is room to walk all the way round it: [along, across], or null. C: the colliders, F: floor that must stay
// free
export function spot(L, Q, X, C, F, a, b) {
  const at = (u, v, m) => {
    const x0 = (X ? u - a : v - b) - m
    const x1 = (X ? u + a : v + b) + m
    const z0 = (X ? v - b : u - a) - m
    const z1 = (X ? v + b : u + a) + m
    const hit = (P, i) =>
      P[i + 1] < 1.8 && P[i + 4] > .06 && P[i] < x1 && P[i + 3] > x0 && P[i + 2] < z1 && P[i + 5] > z0
    for (let i = 0; i < C.length; i += 6) {
      if (hit(C, i)) return false
    }
    return !F.some(f => hit(f, 0))
  }
  for (const m of [.75, .62]) {
    let best = null
    let d = 1e9
    for (let u = 1.2; u < L - 1.2; u += .1) {
      for (let v = 1; v < Q - .99; v += .1) {
        const e = Math.abs(u - L / 2) + Math.abs(v - Q / 2) * .6
        if (e < d && at(u, v, m)) {
          best = [u, v]
          d = e
        }
      }
    }
    if (best) return best
  }
  return null
}

// oilcloth in checks of six centimetres, hanging a hand's breadth over the edge
function cloth(g, r) {
  const [p, q] = r.pick(CHECK)
  const s = .06
  const nx = 32
  const ny = 18
  const worn = [r.r(-.5, .5), r.r(-.2, .2)]
  const ph = r.r(0, 6)
  const P = (i, j) => {
    const x = (i - nx / 2) * s
    const z = (j - ny / 2) * s
    const ox = Math.max(0, Math.abs(x) - A - .004)
    const oz = Math.max(0, Math.abs(z) - B - .004)
    const o = Math.max(ox, oz)
    const w = .01 * Math.sin((ox ? z : x) * 13 + ph) * Math.min(1, o * 9)
    return [Math.sign(x) * (Math.min(Math.abs(x), A + .004) + (ox ? .008 + ox * .1 + w : 0)), TOP + .002 - o,
      Math.sign(z) * (Math.min(Math.abs(z), B + .004) + (oz ? .008 + oz * .1 + w : 0))]
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = P(i, j + 1)
      const b = P(i + 1, j + 1)
      const c = P(i + 1, j)
      const d = P(i, j)
      const u = [b[0] - d[0], b[1] - d[1], b[2] - d[2]]
      const v = [a[0] - c[0], a[1] - c[1], a[2] - c[2]]
      const n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]
      const l = Math.hypot(...n)
      if (l < 1e-6) continue
      const m = [(a[0] + c[0]) / 2, (a[2] + c[2]) / 2]
      const f = Math.exp(-(((m[0] - worn[0]) / .24) ** 2 + ((m[1] - worn[1]) / .16) ** 2)) * .45
      const t = (i + j) % 2 ? p : q
      g.set(CERAMIC, t.map((k, o) => k + ([.78, .74, .62][o] - k) * f), C2).quad(a, b, c, d, n.map(k => k / l))
    }
  }
}

function bowl(g, x, z, t, y = TOP + .003) {
  g.push().move(x, y, z)
  g.set(CERAMIC, t, C2)
  const O = [[.0004, .001], [.036, 0], [.04, .008], [.066, .032], [.078, .056]]
  const I = [[.078, .056], [.074, .056], [.062, .034], [.034, .012], [.0004, .01]]
  for (const Q of [O, I]) {
    for (let i = 0; i < 4; i++) spin(g, 24, [Q[i], Q[i + 1]])
  }
  g.pop()
}

function spoon(g, x, z, a) {
  g.push().move(x, TOP + .004, z).rotY(a)
  g.set(STEEL, [1.4, 1.38, 1.3], S).slab(-.004, 0, -.02, .004, .003, .1, .001).slab(-.007, 0, .09, .007, .003, .125,
    .001).blob(0, .003, -.04, .016, .004, .024, 12, 0)
  g.pop()
}

function pot(g, r, t) { // enamel, the lid a little to one side, the ladle left in
  g.set(TIMBER, [.6, .4, .25], N).cyl([0, TOP + .002, 0], [0, TOP + .018, 0], .11, .11, 22)
  g.push().move(0, TOP + .018, 0)
  g.set(CERAMIC, t, L4).lathe(0, 0, 0, [[0, 0], [.115, 0], [.128, .012], [.13, .15]], 30)
  g.set(CERAMIC, [.1, .1, .11], C2).lathe(0, 0, 0, [[.13, .15], [.134, .154], [.13, .158], [.126, .154]], 30)
  g.set(CERAMIC, [.72, .7, .64], L4).lathe(0, 0, 0, [[.126, .154], [.124, .02], [0, .016]], 30)
  g.set(CERAMIC, [.16, .1, .06], L4).cyl([0, .05, 0], [0, .056, 0], .123, .123, 26)
  for (const s of [-1, 1]) {
    g.set(CERAMIC, [.1, .1, .11], C2).tube(
      curve([[s * .128, .12, -.035], [s * .16, .125, -.03], [s * .168, .125, 0], [s * .16, .125, .03], [s * .128, .12,
        .035]], 9),
      .007,
      7
    )
  }
  g.push().move(.035, .163, .025).rotZ(-.1).rotX(.06)
  g.set(CERAMIC, t, L4).lathe(0, 0, 0, [[.133, 0], [.133, .005], [.09, .02], [.02, .028], [0, .028]], 30)
  g.set(CERAMIC, [.1, .1, .11], C2).lathe(0, .028, 0, [[.008, 0], [.008, .01], [.018, .017], [.014, .027], [0, .029]],
    16)
  g.pop()
  g.set(STEEL, [1.35, 1.32, 1.25], S).tube(
    curve([[-.05, .06, -.05], [-.092, .16, -.088], [-.13, .27, -.12], [-.15, .285, -.135], [-.158, .27, -.14]], 11),
    .005,
    7
  )
  g.pop()
}

function loaf(g, r, x, z) { // on its board, with the knife. It has been there a very long time
  g.push().move(x, TOP + .003, z).rotY(r.r(-.4, .4))
  g.set(TIMBER, [1.1, .78, .48], N).slab(-.17, 0, -.1, .17, .018, .1, .008)
  g.set(CERAMIC, [.3, .19, .1], { rust: 0, grow: .22, ex: 4 }).sheet(26, 14, (u, v) => {
    const a = u * TAU
    const h = v * Math.PI / 2
    const k = Math.cos(h) ** .6
    const cut = .006 * Math.cos(v * 3) * Math.sin(Math.cos(a) * 14)
    return [-.045 + Math.cos(a) * .1 * k, .018 + Math.sin(h) * .07 + cut * k, -Math.sin(a) * .055 * k]
  })
  for (let i = 0; i < 2; i++) {
    g.push().move(.085 + i * .03, .021 + i * .008, .012 - i * .01).rotY(.2 + i * .4)
    g.set(CERAMIC, [.42, .32, .18], { rust: 0, grow: .18, ex: 4 }).slab(-.04, 0, -.045, .04, .011, .045, .005)
    g.pop()
  }
  g.set(STEEL, [1.35, 1.33, 1.28], S).slab(-.12, .019, .073, .06, .021, .092, .001)
  g.set(TIMBER, [.35, .2, .12], N).slab(.06, .018, .071, .16, .031, .09, .005)
  g.pop()
}

const jug = (g, x, z, t) => {
  g.set(CERAMIC, t, C2).lathe(x, TOP + .003, z, [[0, 0], [.048, 0], [.062, .03], [.06, .09], [.04, .15], [.046, .185], [
    .042,
    .185
  ], [.036, .15], [.054, .09], [0, .02]], 24).tube(
    curve([[x + .04, TOP + .165, z], [x + .085, TOP + .16, z], [x + .095, TOP + .11, z], [x + .058, TOP + .06, z]], 9),
    .0065,
    7
  )
}

function high(c, r, t) { // the smallest one's own chair, with a tray, looking along +z
  const { g } = c
  const h = .56
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      g.set(TIMBER, t, N).cyl([x * .23, 0, z * .22], [x * .15, h, z * .13], .015, .017, 9)
    }
    g.cyl([x * .21, .2, -.19], [x * .21, .2, .19], .009, .009, 7).cyl([x * .145, h, -.13], [x * .15, h + .4, -.19],
      .014, .012, 8).cyl([x * .148, h, .1], [x * .152, h + .19, .12], .01, .01, 7).slab(x * .155 - .014, h + .19, -.16,
        x * .155 + .014, h + .208, .2, .004)
  }
  g.slab(-.21, .2, .185, .21, .215, .24, .004).slab(-.17, h, -.15, .17, h + .02, .15, .006)
  for (const y of [.12, .24, .34]) {
    g.slab(-.15, h + y, -.158 - y * .1, .15, h + y + .05, -.146 - y * .1, .003)
  }
  g.set(CERAMIC, r.pick(GLAZE), C2).slab(-.2, h + .208, .06, .2, h + .22, .3, .01)
  g.set(CERAMIC, [.92, .88, .78], C2)
  g.push().move(.03, 0, .18)
  bowl(g, 0, 0, [.92, .88, .78], h + .221)
  g.pop()
  g.hit(0, .45, .02, .48, .9, .5)
}

// Drawn round the middle of the table, its long side along x. big: there is room for the high chair at +x
export function supper(c, seed, big) {
  const { g } = c
  const r = diceFor('supper table', seed)
  g.own(r, c)
  const t = r.pick(WOOD)
  const roll = r.weighted({ laid: 3, peeling: 2, mopping: 2 })
  const kind = roll === 'mopping' && !big ? 'laid' : roll
  const seats = [[-.38, 1], [.38, 1], [-.38, -1], [.38, -1]]
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      g.push().move(x * (A - .08), .74, z * (B - .07)).rotZ(-Math.PI / 2)
      g.set(TIMBER, t, N)
      leg(g)
      g.pop()
    }
  }
  g.set(TIMBER, t, N).slab(-A + .08, .64, -B + .06, A - .08, .738, -B + .08, .003).slab(-A + .08, .64, B - .08, A - .08,
    .738, B - .06, .003).slab(-A + .07, .64, -B + .08, -A + .09, .738, B - .08, .003).slab(A - .09, .64, -B + .08,
      A - .07, .738, B - .08, .003).slab(-A, .738, -B, A, TOP, B, .004)
  g.hit(0, .38, 0, A * 2, .77, B * 2)
  if (kind !== 'mopping') {
    cloth(g, r)
    seats.forEach(([x, s]) => {
      const out = r.chance(.3) ? r.r(.1, .15) : r.r(.02, .06)
      g.push().move(x + r.r(-.04, .04), 0, s * (B + .05 + out)).rotY(
        (s > 0 ? Math.PI : 0) + (out > .09 ? r.r(-.3, .3) : r.r(-.05, .05))
      )
      chair(g, r, t)
      g.hit(0, .44, 0, .36, .88, .36)
      g.pop()
    })
  }
  if (kind === 'laid') {
    const q = r.pick(GLAZE)
    g.push().rotY(r.r(-.5, .5))
    pot(g, r, r.pick(GLAZE))
    g.pop()
    for (const [x, s] of seats) {
      const e = r.r(-.02, .02)
      bowl(g, x + e, s * (B - .11), r.chance(.8) ? q : r.pick(GLAZE))
      spoon(g, x + e + .115, s * (B - .11), (s > 0 ? 0 : Math.PI) + r.r(-.15, .15))
    }
    loaf(g, r, .5, 0)
    jug(g, -.42, .02, r.pick(GLAZE))
    c.use('look', [0, .95, 0], { what: 'laid', label: 'The table' })
  }
  if (kind === 'peeling') { // a basin, a heap of peel, and the ones not done yet
    const x = -.32
    const z = .1
    g.set(CERAMIC, [.86, .85, .78], L4).lathe(x, TOP + .003, z, [[0, 0], [.12, 0], [.17, .08], [.185, .084], [.18,
      .088], [.165, .08], [.115, .008], [0, .008]], 30)
    g.set(CERAMIC, [.12, .22, .4], C2).lathe(x, TOP + .003, z, [[.183, .083], [.188, .086], [.183, .089]], 30)
    const spud = (px, py, pz, pale) => {
      g.push().move(px, py, pz).rotY(r.r(0, 6))
      g.set(CERAMIC, (pale ? [.5, .42, .24] : [.3, .2, .12]).map(v => v * r.r(.85, 1.1)), { rust: 0, grow: .15, ex: 4 })
        .blob(0, 0, 0, r.r(.026, .034), r.r(.02, .025), r.r(.022, .027), 11, .16)
      g.pop()
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const q = i < 6 ? .075 : .03
      spud(x + Math.cos(a) * q, TOP + (i < 6 ? .038 : .07), z + Math.sin(a) * q, 1)
    }
    for (let i = 0; i < 7; i++) {
      spud(.36 + (i % 3) * .068 + r.r(-.012, .012), TOP + .025, -.12 + (i / 3 | 0) * .07 + r.r(-.01, .01), 0)
    }
    for (let i = 0; i < 30; i++) {
      const a = r.r(0, 6.28)
      const d = Math.sqrt(r.f()) * .09
      const l = r.r(.02, .04)
      const w = r.r(.005, .008)
      const bend = r.r(8, 22)
      const q = r.r(0, 6.28)
      const y = TOP + .005 + (.09 - d) * .22 * r.f()
      g.push().move(.06 + Math.cos(a) * d, y, .1 + Math.sin(a) * d * .8).rotY(q)
      const f = (u, v) => {
        const s = (u - .5) * 2 * l
        return [Math.sin(s * bend) / bend, (1 - Math.cos(s * bend)) / bend + .001, (.5 - v) * 2 * w + s * .3]
      }
      g.set(CERAMIC, r.chance(.6) ? [.27, .17, .09] : [.5, .4, .22], { rust: 0, grow: .1, ex: 4 }).sheet(5, 1, f, .5)
        .sheet(5, 1, (u, v) => f(1 - u, v), .5)
      g.pop()
    }
    g.push().move(.2, TOP + .003, .22).rotY(1.2)
    g.set(STEEL, [1.35, 1.33, 1.28], S).slab(0, .002, -.007, .075, .0035, .007, .001)
    g.set(TIMBER, [.4, .22, .13], N).slab(-.085, 0, -.008, 0, .013, .008, .004)
    g.pop()
    jug(g, .62, .16, r.pick(GLAZE))
    c.use('look', [0, .92, .05], { what: 'peeling', label: 'Potatoes' })
  }
  if (kind === 'mopping') { // chairs up, seats on the table, and the bucket beside it
    for (const [x, s] of seats) {
      g.push().move(x + r.r(-.03, .03), TOP + .457, s * (B - .02))
      if (s < 0) g.rotY(Math.PI)
      g.rotX(Math.PI).rotY(r.r(-.05, .05))
      chair(g, r, t)
      g.pop()
    }
    g.hit(0, .98, 0, 1.2, .44, B * 2 + .3)
    const x = -A - .24
    const z = B - .1
    g.set(STEEL, [1.05, 1.08, 1.1], { rust: .3, grow: .05 }).lathe(x, 0, z, [[0, .004], [.105, 0], [.11, .01], [.145,
      .27], [.151, .275], [.145, .28], [.138, .27], [.104, .02], [0, .02]], 28).tube(
        curve([[x - .145, .26, z], [x - .13, .19, z + .09], [x, .15, z + .15], [x + .13, .19, z + .09], [x + .145, .26,
          z]], 13),
        .004,
        6
      )
    g.set(CERAMIC, [.13, .12, .1], L4).cyl([x, .05, z], [x, .056, z], .11, .11, 22)
    g.set(TIMBER, [1.15, .82, .5], N).cyl([x + .01, .1, z - .02], [x + .2, 1.26, z - .16], .012, .012, 10)
    g.set(FABRIC, [.9, .86, .74], N)
    for (let i = 0; i < 14; i++) {
      const a = i * TAU / 14
      const q = .035 + .05 * r.f()
      g.tube(
        curve([[x + .014, .17, z - .024], [x + Math.cos(a) * q * .7, .13, z + Math.sin(a) * q * .7], [
          x + Math.cos(a) * q,
          .06,
          z + Math.sin(a) * q
        ]], 6),
        .009,
        6
      )
    }
    g.hit(x, .16, z, .3, .32, .3)
    c.use('look', [x, .5, z], { what: 'mopping', label: 'Bucket and mop' })
  } else if (big && r.chance(.55)) {
    g.push().move(A + .36, 0, r.r(-.05, .05)).rotY(-Math.PI / 2 + r.r(-.2, .2))
    high(c, r, r.pick(WOOD))
    g.pop()
  }
  g.back()
  if (kind !== 'mopping') c.surf([-A + .13, TOP + .006, -.3])
}
