// Small things people live with: clothes on their hangers, shoes, wash basins, the common desk chair, school chairs and
// a globe.
import { made } from './made.js'
import { M, curve } from './geo.js'
import { cushion } from './cushion.js'
import { shell } from './seats.js'
import { body } from './shops.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, FABRIC, CERAMIC, RUBBER } = M
const TAU = Math.PI * 2
const NO = { rust: 0, grow: .06 }
const L4 = { rust: .2, grow: .14, ex: 4 }

// seen from the side: it hangs from a rail along x at height y, its shoulders along z
export function garment(g, r, x, y, z, t, len) {
  const kind = r.weighted({ shirt: 4, coat: 2, trousers: 2 })
  const top = y - .1
  const th = kind === 'coat' ? .05 : .034
  const ph = r.r(0, 6)
  const lean = r.r(-.03, .03)
  g.set(STEEL, [1.3, 1.3, 1.3], NO).tube(
    curve([[x, y - .09, z], [x, y - .02, z], [x, y + .015, z - .014], [x, y + .018, z + .012], [x, y - .002, z + .017]],
      10),
    .0028,
    5
  )
  if (kind === 'trousers') {
    g.tube([[x, y - .09, z], [x, y - .14, z - .19], [x, y - .14, z + .19], [x, y - .09, z]], .003, 5)
    g.set(FABRIC, t, NO)
    for (const s of [-1, 1]) {
      g.sheet(6, 8, (u, v) => {
        const a = (.5 - u) * s
        return [x + s * (.006 + .02 * Math.sin(v * 3) + .003 * Math.sin(u * 9 + ph)), y - .135 - v * Math.min(.62, len),
          z + a * .24 * (1 + v * .06)]
      }, 2.5)
    }
    return
  }
  const hw = v => .035 + .175 * Math.min(1, v * 9) ** .55 + .02 * v
  const P = (u, v) => {
    const a = -u * TAU
    const w = Math.min(1, v * 7 + .15)
    return [x + lean * v + Math.sin(a) * th * w * (.7 + .3 * v) + .009 * v * Math.sin(Math.cos(a) * 11 + ph),
      top - .055 * Math.min(1, v * 9) - v * len, z + Math.cos(a) * hw(v)]
  }
  g.set(FABRIC, t, NO).sheet(26, 14, P, 3)
  for (const s of [-1, 1]) {
    const L = Math.min(len * .95, .58)
    g.tube(
      curve([[x, top - .06, z + s * .165], [x + lean * .3, top - .11, z + s * .215], [x + lean + .012, top - .35,
        z + s * .228], [x + lean + .01, top - .1 - L, z + s * .205]], 12),
      q => .046 - q * .014,
      9
    )
  }
  if (kind === 'coat') {
    g.set(FABRIC, t.map(v => v * .6), NO).tube([[x, top + .005, z - .06], [x + .02, top + .012, z], [x, top + .005,
      z + .06]], .016, 7)
  }
}

export function shoe(g, x, y, z, t, yaw = 0) {
  g.push().move(x, y, z).rotY(yaw)
  g.set(RUBBER, [.25, .22, .2], NO)
  body(g, 0, 0, 0, [[0, .04, .13, .02], [.004, .043, .135, .02], [.02, .043, .135, .02], [.021, .035, .12, .02]], 18)
  body(g, 0, 0, 0, [[0, .042, .058, .09], [.02, .044, .06, .09], [.021, .03, .04, .09]], 16)
  g.set(CERAMIC, t, { ...L4, rust: 0 })
  body(g, 0, .018, 0, [[0, .041, .056, .089], [.022, .041, .055, .086], [.04, .034, .045, .078], [.05, .018, .026,
    .066], [.052, 0, 0, .06]], 16)
  body(g, 0, .018, 0, [[0, .039, .13, .02], [.03, .039, .122, .014], [.052, .036, .09, -.016], [.075, .034, .062,
    -.042], [.095, .034, .056, -.048], [.096, .026, .046, -.048], [.06, .024, .044, -.046]], 18)
  g.pop()
}

export function basin(...a) {
  return made('china', basin_, a)
}

// half a washstand, .9 wide, pressed in one piece with its bowl; y is the top
function basin_(g, x, y, t) {
  const X = .45
  const Z = .235
  const ROW = [[0, 0, -.128], [0, .45, -.124], [0, .8, -.095], [0, .96, -.03], [0, 1.02, .003], [0, 1.1, .001], [1, .97,
    0], [1, 1, -.012], [1, 1, -.08]]
  const at = (u, v) => {
    const q = (u % 1) * 4
    const s = Math.floor(q)
    const f = (q - s) * 2 - 1
    const [px, pz] = [[-f, 1], [-1, -f], [f, -1], [1, f]][s]
    const l = Math.hypot(px, pz)
    const j = Math.min(ROW.length - 1.0001, Math.max(0, v * (ROW.length - 1)))
    const i = j | 0
    const e = j - i
    const p = ([k, m, h]) => k ? [px * X * m, h, pz * Z * m] : [px / l * .19 * m, h, pz / l * .15 * m]
    const a = p(ROW[i])
    const b = p(ROW[i + 1])
    return [x + a[0] + (b[0] - a[0]) * e, y + a[1] + (b[1] - a[1]) * e, .27 + a[2] + (b[2] - a[2]) * e]
  }
  g.set(CERAMIC, t, { ...L4, grow: .05 }).sheet(40, g.low ? 13 : 8, at, 1.5)
  g.lathe(x, y, .27, [[0, -.14], [.1, -.136], [.17, -.1], [.21, -.075]], 20)
  g.set(STEEL, [1.1, 1.1, 1.1], { rust: .5, grow: 0 }).cyl([x, y - .13, .27], [x, y - .122, .27], .026, .024, 14)
  g.set(CERAMIC, [.03, .03, .03], NO).cyl([x, y - .123, .27], [x, y - .1215, .27], .015, .015, 10)
}

export function deskchair(c) { // foot and top, drawn apart because the top turns
  const { g } = c
  const r = diceFor('desk chair', c.seed, ...c.g.spot())
  const cloth = r.pick([[.36, .28, .22], [.2, .27, .3], [.42, .16, .1], [.27, .3, .2], [.17, .17, .18]])
  const vinyl = r.chance(.4)
  const S = { rust: .45, grow: .1 }
  const pad = (w, h, d, o) => {
    vinyl ? g.set(CERAMIC, cloth, { ...L4, rust: 0 }) : g.set(FABRIC, cloth.map(v => v * 1.2), { rust: 0, grow: .1 })
    cushion(g, r, w, h, d, { nu: 12, nv: 11, split: .12, ...o })
  }
  const foot = () =>
    g.loose(r, () => {
      g.set(STEEL, DARK, S).cyl([0, .075, 0], [0, .14, 0], .034, .03, 12)
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5
        const x = Math.cos(a)
        const z = Math.sin(a)
        g.set(STEEL, DARK, S).tube([[0, .11, 0], [x * .14, .1, z * .14], [x * .265, .072, z * .265]],
          q => .02 - q * .007, 6)
        g.set(RUBBER, [.3, .3, .3], NO)
        for (const s of [-1, 1]) {
          g.cyl([x * .27 - z * s * .006, .027, z * .27 + x * s * .006], [x * .27 - z * s * .024, .027,
            z * .27 + x * s * .024], .027, .025, 10)
        }
      }
    })
  const top = () =>
    g.loose(r, () => {
      g.set(STEEL, [1, 1, 1], { rust: .3, grow: .05 }).cyl([0, .13, 0], [0, .4, 0], .016, .016, 10)
      g.set(STEEL, DARK, S).cyl([0, .13, 0], [0, .28, 0], .026, .026, 10).slab(-.09, .39, -.1, .09, .415, .12, .004)
        .tube([[.09, .4, 0], [.2, .395, 0], [.235, .38, 0]], .007, 6)
      g.set(CERAMIC, [.1, .1, .1], L4).slab(-.225, .412, -.22, .225, .428, .215, .006)
      g.push().move(0, .425, 0)
      pad(.47, .085, .45, { sag: .03, crown: .012 })
      g.pop()
      g.set(STEEL, DARK, S).tube(curve([[0, .402, .1], [0, .402, .225], [0, .45, .272], [0, .72, .265]], 10), .015, 8)
      g.push().move(0, .8, .245).rotX(.1)
      g.set(CERAMIC, [.1, .1, .1], L4).slab(-.2, -.19, 0, .2, .19, .014, .006)
      g.rotX(-Math.PI / 2)
      pad(.42, .075, .4, { sag: .022, crown: .01 })
      g.pop()
    })
  return [foot, top]
}

const DARK = [.45, .45, .45]

export function schoolchair(c, x, z, t) {
  const { g } = c
  g.loose(diceFor('coat stand', c.seed, ...c.g.spot()), () => {
    g.push().move(x, 0, z).rotY(Math.PI)
    g.set(STEEL, DARK, { rust: .5, grow: .1 })
    for (const s of [-1, 1]) {
      g.tube([[s * .175, .01, .19], [s * .14, .325, .13], [s * .14, .325, -.12], [s * .175, .01, -.2]], .0095, 7)
    }
    for (const q of [-.1, .1]) g.cyl([-.14, .325, q], [.14, .325, q], .008, .008, 6)
    g.set(RUBBER, [.3, .3, .3], NO)
    for (const s of [-1, 1]) {
      for (const q of [.19, -.2]) g.cyl([s * .175, 0, q], [s * .174, .025, q], .014, .013, 8)
    }
    g.push().move(0, .355, 0).basis([.74, 0, 0], [0, .74, 0], [0, 0, .74])
    shell(g, t)
    g.pop().pop()
  })
}

// longitude, latitude and half sizes: near enough for a schoolroom
const LAND = [[20, 8, 17, 27], [8, 22, 24, 13], [24, -20, 11, 15], [15, 50, 24, 13], [60, 55, 45, 17], [105, 55, 38,
  20], [105, 33, 19, 13], [78, 20, 9, 14], [45, 24, 12, 11], [103, 14, 7, 12], [-100, 48, 27, 17], [-105, 62, 38, 11], [
  -92,
  33,
  16,
  10
], [-150, 64, 14, 7], [-100, 20, 6, 8], [-61, -8, 17, 17], [-65, -32, 8, 21], [134, -25, 19, 11], [-42, 72, 13, 10], [
  47,
  -19,
  3,
  7
], [115, 0, 7, 5], [140, -5, 8, 4], [138, 37, 3, 6]]

export function globe(g, x, y, z, R) {
  const from = g.n
  g.set(CERAMIC, [.1, .27, .42], { rust: 0, grow: 0, ex: 2 }).sheet(72, 40, (u, v) => {
    const a = u * TAU
    const b = (.5 - v) * Math.PI
    return [x + Math.cos(a) * Math.cos(b) * R, y + Math.sin(b) * R, z + Math.sin(a) * Math.cos(b) * R]
  })
  g.paint(from, (u, v) => {
    const lon = 180 - u * 360
    const lat = 90 - v * 180
    if (lat < -70 || lat > 82) return [.8, .82, .8]
    let q = 9
    for (const [a, b, w, h] of LAND) {
      let d = Math.abs(lon - a)
      if (d > 180) d = 360 - d
      q = Math.min(q, (d / w) ** 2 + ((lat - b) / h) ** 2)
    }
    q += .16 * Math.sin(lon * .31) * Math.sin(lat * .37 + 1)
    if (q > 1) return Math.abs(lat) < 2 ? [.3, .4, .46] : [.1, .28, .4]
    const dry = Math.exp(-(((Math.abs(lat) - 23) / 10) ** 2))
    return [.34 + dry * .3, .38 + dry * .12, .17 + dry * .05]
  })
}
