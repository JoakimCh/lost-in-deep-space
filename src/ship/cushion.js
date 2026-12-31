// Everything that is stuffed: seats, backs and arms with round edges, crowned where nobody sat and hollow where they
// did.
// Lies in the current frame: w along x, d along z, its underside at y = 0 and h thick. Turn the frame for a back. It
// has no underside.
import { made } from './made.js'
import { M } from './geo.js'

const ease = t => t * t * (3 - 2 * t)
// ridges: how many stuffed channels, repeating along `across`. sag: how deep the hollow is. nu, nv: how finely it is
// cut. Set the material first. Returns the surface, for stitching things on
export function cushion(...a) {
  return made('soft', cushion_, a)
}

function cushion_(g, r, w, h, d,
  { R = Math.min(.05, h * .45), ridges = 0, across = 'x', deep = .034, sag = .02, crown = .02, nu = 14, nv = 12,
    piping = null, split = 0 } = {})
{
  const a = r.r(-.2, .2)
  const b = r.r(-.2, .2)
  const ph = [r.r(0, 6), r.r(0, 6)]
  const tear = r.f() < split
  const tx = r.r(-.4, .4)
  const tz = r.r(-.4, .4)
  const ta = r.r(0, 3.14)
  const tl = r.r(.05, .11)
  const K = .74
  const side = (t, L) => {
    const q = Math.abs(t)
    const s = Math.sign(t)
    if (q <= K) return [s * q / K * (L - R), 0]
    const e = (q - K) / (1 - K)
    return e < .62
      ? [s * (L - R + Math.sin(e / .62 * 1.5708) * R), (1 - Math.cos(e / .62 * 1.5708)) * R]
      : [s * L, R + (e - .62) / .38 * (h - R)]
  }
  const at = (X, Z) => {
    const [x, dx] = side(X, w / 2)
    const [z, dz] = side(Z, d / 2)
    const p = x / w * 2
    const q = z / d * 2
    const in1 = Math.max(0, 1 - p ** 4) * Math.max(0, 1 - q ** 4)
    let y = h + crown * in1 - (sag + crown) * Math.exp(-((p - a) ** 2 + (q - b) ** 2) * 2.6) * in1 +
      .004 * Math.sin(x * 23 + ph[0]) * Math.sin(z * 19 + ph[1]) * in1
    if (ridges) {
      const t = (across === 'x' ? x / w : z / d) + .5
      y -= deep * (1 - Math.abs(Math.sin(t * ridges * Math.PI)) ** .6) * Math.min(1, in1 * 4 + .25)
    }
    return [x, Math.max(0, y - Math.min(h, dx + dz)), z]
  }
  const fine = n => Math.max(n, 12)
  const NU = ridges && across === 'x' ? fine(ridges * 6) : nu
  const NV = ridges && across === 'z' ? fine(ridges * 6) : nv
  const n0 = g.n
  // the weave goes by the way along the cloth, or a tall side shows streaks
  g.sheet(NU, NV, (u, v) => at(1 - 2 * u, 2 * v - 1))
  const lie = (t, L) => {
    const q = Math.abs(t)
    const e = (q - K) / (1 - K)
    return Math.sign(t) *
      (q <= K ? q / K * (L - R) : L - R + R * 1.5708 * Math.min(1, e / .62) + Math.max(0, e - .62) / .38 * (h - R)) *
      1.4
  }
  for (let i = n0; i < g.n; i++) {
    g.uv[i * 2] = lie(2 * g.uv[i * 2] - 1, w / 2)
    g.uv[i * 2 + 1] = lie(2 * g.uv[i * 2 + 1] - 1, d / 2)
  }
  // thinner than a dot on the simplest, a dotted line: left out there, or thicker if it is white
  if (piping) {
    const L = w / 2 - R * .25
    const D = d / 2 - R * .25
    const y = h - R * .32
    const P = []
    for (const [cx, cz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
      for (let i = 0; i <= 3; i++) {
        const t = (a0 + i / 3) * 1.5708
        P.push([cx * (L - R) + Math.cos(t) * R, y, cz * (D - R) + Math.sin(t) * R])
      }
    }
    P.push(P[0])
    g.set(M.CERAMIC, piping, { rust: 0, grow: .1, ex: 4 })
    if (g.low > 1 && Math.min(...piping) < .5) {
      g.rng?.f()
    } else {
      g.tube(P, g.low > 1 ? .012 : .006, 5)
    }
  }
  // where the stuffing looks out
  if (tear) {
    const c = Math.cos(ta)
    const s = Math.sin(ta)
    const on = (l, m) => {
      const p = at(Math.max(-.9, Math.min(.9, tx + (c * l - s * m) / w * 2 * K)),
        Math.max(-.9, Math.min(.9, tz + (s * l + c * m) / d * 2 * K)))
      return p
    }
    for (const [k, col, up] of [[1.35, [.1, .07, .05], .002], [1, [1.5, 1.15, .55], .004]]) {
      g.set(M.FABRIC, col, { rust: 0, grow: 0 }).sheet(10, 2, (u, v) => {
        const l = (1 - 2 * u) * tl * (k > 1 ? 1.08 : 1)
        const W = .016 * k * ease(1 - Math.abs(1 - 2 * u)) * (1 + .3 * Math.sin(u * 23 + ph[0]))
        const p = on(l, (v * 2 - 1) * W)
        return [p[0], p[1] + up, p[2]]
      })
    }
  }
  return at
}
