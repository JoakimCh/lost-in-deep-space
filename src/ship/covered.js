// Furniture under sheets, each with its own shape under the cloth.
import { M } from './geo.js'

const { FABRIC } = M
const TAU = Math.PI * 2

const ss = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Each thing is a few boxes [x, z, half width, half depth, height]; the cloth hangs from the highest it can reach
const UNDER = [
  // an armchair
  [[0, .06, .34, .32, .5], [0, -.3, .38, .08, 1.02], [-.4, .02, .06, .33, .67], [.4, .02, .06, .33, .67]],
  // a sofa
  [[0, .06, .84, .34, .46], [0, -.32, .88, .08, .9], [-.88, .02, .07, .34, .64], [.88, .02, .07, .34, .64]],
  [[0, 0, .15, .15, 1.62], [0, 0, .19, .19, .1]], // a standing lamp
  // a table with a chair upside down on it
  [[0, 0, .62, .4, .76], [.05, -.14, .02, .02, 1.24], [.42, -.14, .02, .02, 1.22], [.05, .2, .02, .02, 1.2], [.42, .2,
    .02, .02, 1.24]],
  [[0, -.16, .72, .16, 1.26], [0, .16, .68, .14, .74]], // a piano
  [[0, 0, .24, .16, 1.98], [0, 0, .29, .2, .3]], // a tall clock
  [[0, 0, .46, .22, .84], [.2, 0, .1, .1, 1.3]] // a chest of drawers with a lamp on it
]

export function covered(c, r, kind) {
  const { g } = c
  const B = UNDER[kind]
  const ph = [r.r(0, 6), r.r(0, 6), r.r(0, 6)]
  const NU = 84
  const NV = 30
  const hem = r.r(.015, .05)
  const tint = r.r(1.15, 1.45)
  const H = (x, z) => {
    let h = 0
    for (const [bx, bz, w, d, y] of B) {
      const q = Math.hypot(Math.max(0, Math.abs(x - bx) - w), Math.max(0, Math.abs(z - bz) - d))
      const s = .07 + .13 * y
      h = Math.max(h, y * (1 - ss(-.02, s + .03, q) * .55 - .45 * Math.min(1, q / (s + .05))))
    }
    return h
  }
  const T = Array.from({ length: NU }, (_, i) => {
    const a = i / NU * TAU
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    const fold = .5 + .5 * Math.sin(a * 11 + ph[0] + Math.sin(a * 3 + ph[1]) * 1.3)
    const P = []
    let R = 1.9
    while (R > .1 && H(ca * R, sa * R) < hem) R -= .01
    for (let j = 0; j <= 60; j++) {
      const q = R * j / 60
      P.push([q, H(ca * q, sa * q)])
    }
    const L = [0]
    for (let j = 1; j <= 60; j++) {
      L.push(L[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]))
    }
    const row = []
    let k = 0
    for (let j = 0; j <= NV; j++) {
      const want = L[60] * j / NV
      while (k < 59 && L[k + 1] < want) k++
      const f = (want - L[k]) / (L[k + 1] - L[k] || 1)
      const q = P[k][0] + (P[k + 1][0] - P[k][0]) * f
      const y = P[k][1] + (P[k + 1][1] - P[k][1]) * f
      const low = 1 - Math.min(1, y / .8)
      row.push([q + (.015 + .09 * low) * fold * (j / NV) + .012 * Math.sin(a * 23 + ph[2]) * low,
        Math.max(.008, y + .012 * Math.sin(q * 17 + a * 5 + ph[1]) * (1 - low) * (j / NV))])
    }
    return row
  })
  const at = (i, j) => {
    const p = T[((i % NU) + NU) % NU][j]
    const a = i / NU * TAU
    return [Math.cos(a) * p[0], p[1], Math.sin(a) * p[0]]
  }
  const mix = (a, b, f) => a.map((v, q) => v + (b[q] - v) * f)
  const n0 = g.n
  g.set(FABRIC, [tint, tint * .97, tint * .87], { rust: .1, grow: .12 }).sheet(NU, NV, (u, v) => {
    const x = u * NU
    const y = v * NV
    const i = Math.floor(x)
    const j = Math.min(NV - 1, Math.floor(y))
    const fx = x - i
    const fy = y - j
    return mix(mix(at(i, j), at(i + 1, j), fx), mix(at(i, j + 1), at(i + 1, j + 1), fx), fy)
  })
  g.weave(n0, 14, 5)
  const was = g.solid
  g.solid = true
  for (const [x, z, w, d, y] of B) {
    if (w > .1) g.hit(x, y / 2, z, w * 2 + .06, y, d * 2 + .06)
  }
  g.solid = was
  return Math.max(...B.map(b => b[4]))
}
