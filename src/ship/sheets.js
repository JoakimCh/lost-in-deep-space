// A poster as it hangs there now: the clean picture, worn down by the seed. Its edge, round corners and tears are cut
// out of the sheet itself, so they stay sharp
// and the wall shows behind them; folds, fading, stains and rubbed spots go into its own small texture. Runs in the
// worker.
import { Geo, M } from './geo.js'
import { SHEET } from './posters.js'
import { Dice } from '../lib/chance.js'

// edge: how ragged. corner: how round. fold, scuff, fade, stain, brown: 0 to 1. tears: how many. curl: how far a loose
// corner has come off the wall, metres
const WEAR = {
  kept: { edge: .0015, corner: .008, fold: 0, scuff: .08, fade: .03, stain: .05, brown: .08, tears: 0, curl: .006,
    n: 90 },
  worn: { edge: .005, corner: .026, fold: .55, scuff: .42, fade: .15, stain: .35, brown: .4, tears: 2, curl: .022,
    n: 200 },
  foul: { edge: .011, corner: .055, fold: .9, scuff: .85, fade: .28, stain: .95, brown: .9, tears: 5, curl: .045,
    n: 320 }
}

const N = 256

const step = (a, b, x) => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a)
  return t * t * (3 - 2 * t)
}

let tile = null

// one soft field that repeats, 0 to 1, eight waves across. Everything below reads it at its own place and size
function noise() {
  if (tile) return tile
  const r = new Dice(9001)
  const F = new Float32Array(N * N)
  for (let o = 0, L = 8, a = 1; o < 4; o++, L *= 2, a /= 2) {
    const G = Float32Array.from({ length: L * L }, () => r.f())
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const u = x / N * L
        const v = y / N * L
        const i = u | 0
        const j = v | 0
        const p = step(0, 1, u - i)
        const q = step(0, 1, v - j)
        const k = (j + 1) % L * L
        const m = (i + 1) % L
        F[y * N + x] += a *
          ((G[j * L + i] * (1 - p) + G[j * L + m] * p) * (1 - q) + (G[k + i] * (1 - p) + G[k + m] * p) * q)
      }
    }
  }
  let lo = 9
  let hi = -9
  for (const f of F) {
    if (f < lo) lo = f
    if (f > hi) hi = f
  }
  for (let i = 0; i < F.length; i++) F[i] = (F[i] - lo) / (hi - lo)
  return tile = F
}

export function wearSheet(src, W, H, level, seed, low) { // src: RGBA, W x H
  const L = WEAR[level]
  const r = new Dice(seed)
  const F = noise()
  const V = H / W
  const field = f => {
    const a = r.r(0, N)
    const b = r.r(0, N)
    const s = f * N / 8
    return (u, v) => {
      const x = a + u * s
      const y = b + v * s
      const i = Math.floor(x)
      const j = Math.floor(y)
      const p = x - i
      const q = y - j
      const i0 = i & 255
      const i1 = i + 1 & 255
      const j0 = (j & 255) << 8
      const j1 = (j + 1 & 255) << 8
      return (F[j0 + i0] * (1 - p) + F[j0 + i1] * p) * (1 - q) + (F[j1 + i0] * (1 - p) + F[j1 + i1] * p) * q
    }
  }
  const e1 = field(9)
  const e2 = field(50)
  const damp = field(3)
  const ring = field(2.2)
  const near = field(12)
  const foot = field(6)
  const fade = field(2)
  const bend = field(8)
  const crack = field(30)
  const scuff = field(40)
  const jag = field(25)
  const C = [0, 1, 2, 3].map(() => L.corner * r.r(.5, 1.6))
  const T = Array.from({ length: L.tears },
    () => ({ s: r.i(0, 3), at: r.r(.12, .88), ln: r.r(.04, .13), wd: r.r(.006, .016), a: r.r(-.5, .5) }))
  const fx = .5 + r.r(-.015, .015)
  const fy = V * (.5 + r.r(-.01, .01))
  const lift = L.curl * r.r(.5, 1.2)
  // how far in from the edge of the paper, in widths of it; below 0 there is none
  const inside = (u, v) => {
    const c = C[(u > .5 ? 1 : 0) + (v > V / 2 ? 2 : 0)]
    const x = Math.min(u, 1 - u)
    const y = Math.min(v, V - v)
    let d = x < c && y < c ? c - Math.hypot(c - x, c - y) : Math.min(x, y)
    d -= L.edge * (e1(u, v) * 1.2 + e2(u, v) * .8)
    for (const t of T) {
      const s = t.s === 0 ? v : t.s === 1 ? V - v : t.s === 2 ? u : 1 - u
      const q = t.s < 2 ? u : v / V
      if (s < t.ln) {
        d = Math.min(d, Math.abs(q - t.at - s * t.a + (jag(u, v) - .5) * .03) - t.wd * (1 - s / t.ln))
      }
    }
    return d
  }
  const out = new Uint8Array(W * H * 4)
  for (let y = 0, i = 0; y < H; y++) {
    for (let x = 0; x < W; x++, i += 4) {
      const u = (x + .5) / W
      const v = (y + .5) / W
      const D = Math.max(0, inside(u, v))
      let R = src[i] / 255
      let G = src[i + 1] / 255
      let B = src[i + 2] / 255
      const mix = (a, b, c, k) => {
        R += (a - R) * k
        G += (b - G) * k
        B += (c - B) * k
      }
      const g = (R + G + B) / 3 * .55
      mix(g + .42, g + .41, g + .38, L.fade * (.7 + .6 * fade(u, v)))
      const rg = (ring(u, v) - .55) / .012
      const k = Math.min(.85,
        (D < .4 ? .75 * L.brown * Math.exp(-D / (.018 + .05 * L.brown)) * (.5 + .8 * near(u, v)) : 0) +
          L.stain *
            (.34 * step(.52, .78, damp(u, v)) + (rg * rg < 9 ? .3 * Math.exp(-rg * rg) : 0) +
              .45 * step(V * .55, V, v) * foot(u, v)))
      R *= 1 - k * .38
      G *= 1 - k * .53
      B *= 1 - k * .7
      // ink breaks along the folds, one side catches the light
      if (L.fold) {
        for (let q = 0; q < 2; q++) {
          const f = (q ? v - fy : u - fx) + (bend(u, v) - .5) * .006
          if (f > .08 || f < -.08) continue
          if (f < .008 && f > -.008) {
            mix(.88, .84, .73, L.fold * .8 * Math.exp(-((f / .0024) ** 2)) * step(.25, .6, crack(u, v)))
          }
          const s = 1 + L.fold * .1 * Math.sign(f) * Math.exp(-Math.abs(f) / .02)
          R *= s
          G *= s
          B *= s
        }
      }
      // rubbed to bare paper; torn paper is paler along the edge
      mix(.88, .84, .73,
        .75 * step(0, .06, scuff(u, v) - 1.02 + L.scuff * (.2 + (D < .3 ? .3 * Math.exp(-D / .05) : 0))))
      if (L.edge > .003 && D < .012) mix(.93, .89, .79, .6 * Math.exp(-((D / .0035) ** 2)))
      out[i] = Math.min(255, R * 255)
      out[i + 1] = Math.min(255, G * 255)
      out[i + 2] = Math.min(255, B * 255)
      out[i + 3] = 255
    }
  }
  // The sheet: rings from the cut edge inwards, then a fan to the middle. Two pins hold it at the top, one below; the
  // fourth corner has come loose
  const g = new Geo(new Dice(1))
  const n = low ? L.n >> 1 : L.n
  const [w, h] = SHEET
  const P = 2 * (1 + V)
  const RINGS = [0, .05, .13, .3]
  const z = (u, v) => {
    const q = Math.max(0, 1 - Math.hypot(1 - u, V - v) / .42)
    return .0015 + lift * q * q
  }
  const put = (u, v) => {
    const e = .01
    const a = (z(u + e, v) - z(u - e, v)) / (2 * e * w)
    const b = -(z(u, v + e) - z(u, v - e)) / (2 * e * w)
    const l = Math.hypot(a, b, 1)
    g.v([(u - .5) * w, h / 2 - v * w, z(u, v)], [-a / l, -b / l, 1 / l], u, v / V)
  }
  g.solid = false
  g.dirt = 20
  g.set(M.PAPER, [1, 1, 1], { ex: 40, rust: .3, grow: .1 })
  for (let i = 0; i < n; i++) {
    let s = i / n * P
    let u
    let v
    if (s < 1) {
      ;[u, v] = [s, 0]
    } else if ((s -= 1) < V) {
      ;[u, v] = [1, s]
    } else if ((s -= V) < 1) {
      ;[u, v] = [1 - s, V]
    } else {
      ;[u, v] = [0, V - (s - 1)]
    }
    let t = 0
    while (t < .29 && inside(u + (.5 - u) * t, v + (V / 2 - v) * t) < 0) t += .002
    for (const q of RINGS) {
      const k = Math.max(t, q)
      put(u + (.5 - u) * k, v + (V / 2 - v) * k)
    }
  }
  const m = RINGS.length
  const mid = g.n
  put(.5, V / 2)
  for (let i = 0; i < n; i++) {
    const a = i * m
    const b = (i + 1) % n * m
    for (let k = 0; k < m - 1; k++) {
      g.tri(a + k, a + k + 1, b + k)
      g.tri(b + k, a + k + 1, b + k + 1)
    }
    g.tri(a + m - 1, mid, b + m - 1)
  }
  return { pix: out, geo: g.finish() }
}
