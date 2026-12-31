// A picture laid in tiles high on the wall of the baths: a whale and her calf under the waves. Some of it has come
// down.
import { M } from './geo.js'
import { diceFor, numberOf } from '../lib/chance.js'

const { CERAMIC } = M
const G = { rust: 0, grow: .1, ex: 4 }
const K = { rust: 0, grow: .05, ex: 2 }

const soft = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const NAVY = [.045, .075, .13]
const BACK = [.07, .12, .19]
const SIDE = [.13, .2, .28]
const CREAM = [.9, .84, .68]
const FOAM = [.95, .95, .88]
const SUN = [.92, .5, .16]
const SAND = [.6, .43, .2]
const WEED = [.2, .42, .24]
const FISH = [.88, .36, .16]
const SEA = [[.14, .42, .48], [.22, .56, .58], [.36, .68, .65], [.56, .8, .72]]

// its colour here, or nothing. Head towards -x, or +x when face is -1
function whale(x, y, cx, cy, s, face) {
  x = (x - cx) / s * face
  y = (y - cy) / s
  const t = x / 5 + .5
  if (t < -.02 || t > 1.16) return null
  const q = Math.max(0, Math.min(1, t))
  const thick = .8 * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - q / .26) ** 2.4)) * (1 - .9 * soft(.34, .98, q))
  const mid = .5 * q ** 3
  const dy = y - mid
  // the flukes
  const dx = x - 2.25
  const a = Math.abs(y - .47)
  if (dx > 0 && a < .06 + dx * 1.15 && dx < .34 + a * .55 && a < .78) return NAVY
  // the fin
  const fx = x + .55 - (y + .72) * -.55
  const fy = y + .85
  if ((fx / .3) ** 2 + (fy / .52) ** 2 < 1 && dy < -.1) return NAVY
  if (t < 0 || t > 1 || Math.abs(dy) > thick) return null
  if (Math.hypot(x + 1.55, dy + .02) < .085) return FOAM
  if (Math.hypot(x + 1.55, dy + .02) < .16) return NAVY
  if (q < .2 && Math.abs(dy + .2 + q * .5) < .045) return NAVY
  if (dy < -.34 * thick - .05 && q < .6) {
    return Math.floor((dy + 2) / .14) & 1 ? CREAM : CREAM.map(v => v * .82)
  }
  return dy > thick * .35 ? BACK : SIDE
}

// on a wall: middle of its lower edge at the origin, looking along +z
export function mosaic(g, seed, W, h) {
  const r = diceFor('mosaic', seed)
  const a = g.low ? .145 : .092
  const nx = Math.floor(W / a)
  const ny = Math.floor(h / a)
  const x0 = -nx * a / 2
  const m = 2
  const side = r.chance(.5) ? 1 : -1
  const p = [r.r(0, 6), r.r(0, 6), r.r(0, 6)]
  const sun = side * W * .3
  const H = ny * a
  const was = g.solid
  g.solid = false
  const shoal = Array.from({ length: 9 }, () => [-side * W * .33 + r.r(-.9, .9), H * .56 + r.r(-.35, .35)])
  const gone = (x, y) =>
    Math.sin(x * 1.3 + p[0]) + Math.sin(y * 2.1 + p[1] + x * .7) + .8 * Math.sin(x * 3.7 - y * 2.9 + p[2]) +
    .5 * Math.sin(x * 9 + y * 7)
  const at = (x, y) => { // the drawing, in metres from the middle of the lower edge
    const top = H - .62 + .07 * Math.sin(x * 2.1) + .05 * Math.sin(x * 4.7 + 1)
    if (y > top + .1) {
      const d = Math.hypot(x - sun, y - (H - .6))
      return d < .34 ? SUN : d < .43 ? CREAM : d < .52 ? SUN.map((v, i) => v * .5 + CREAM[i] * .5) : [.8, .78, .64]
    }
    if (y > top) return FOAM
    const big = whale(x, y, side * W * .08, H * .47, Math.min(1.02, W / 9), side)
    if (big) return big
    const calf = whale(x, y, side * W * -.3, H * .32, Math.min(.36, W / 25), side)
    if (calf) return calf
    for (const [u, v] of shoal) {
      const X = (x - u) * side
      const Y = y - v
      if ((X / .13) ** 2 + (Y / .062) ** 2 < 1 || X > .1 && X < .22 && Math.abs(Y) < (X - .08) * .7) {
        return FISH
      }
    }
    const bed = .34 + .1 * Math.sin(x * 1.1 + p[0])
    if (y < bed) return y > bed - .1 ? CREAM : SAND
    const w = Math.sin(x * 3.3 + p[1]) > .72 && y < bed + .75 + .3 * Math.sin(x * 11) &&
      Math.abs(((x + .06 * Math.sin(y * 6)) * 3.2 % 1 + 1) % 1 - .5) < .24
    if (w) return WEED
    return SEA[Math.max(0, Math.min(3, Math.floor(y / top * 3.6 + .35 * Math.sin(x * 1.7 + y * 2.2) + .1)))]
  }
  g.set(CERAMIC, [.34, .33, .3], G).slab(x0 - .05, -.05, 0, -x0 + .05, H + .05, .022, .004)
  g.set(CERAMIC, [.62, .6, .54], G)
  for (const [a0, b0, a1, b1] of [[x0 - .09, -.09, -x0 + .09, -.04], [x0 - .09, H + .04, -x0 + .09, H + .09], [x0 - .09,
    -.04, x0 - .04, H + .04], [-x0 + .04, -.04, -x0 + .09, H + .04]])
  {
    g.slab(a0, b0, 0, a1, b1, .04, .006)
  }
  let down = 0
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + (i + .5) * a
      const y = (j + .5) * a
      const k = numberOf('mosaic stone', seed, i, j)
      const f = k % 1000 / 1000
      const n = gone(x, y)
      if (n > 2.45 || n > 2.05 && f < .5 || f < .004) {
        down++
        continue
      }
      const rim = Math.min(i, j, nx - 1 - i, ny - 1 - j)
      const c = rim < m ? ((i + j) & 1 ? [.1, .22, .36] : CREAM) : at(x, y)
      const b = .84 + .3 * ((k >>> 10) % 100) / 100
      const e = a * .45
      const z = .0245
      g.set(CERAMIC, c.map(v => v * b), K).quad([x - e, y - e, z], [x + e, y - e, z], [x + e, y + e, z], [x - e, y + e,
        z], [((k >>> 3) % 17 - 8) * .006, ((k >>> 7) % 17 - 8) * .006, 1])
    }
  }
  g.solid = was
  return down
}
