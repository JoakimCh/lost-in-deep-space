// Cinema chairs: a bowed back in a plywood shell, a seat that tips up by itself, cast standards between them with a
// round wooden arm on top.
// In rows by the hundred, so everything is plain sheets: no dice thrown by any shape, and few triangles.
import { made } from './made.js'
import { M } from './geo.js'

const { FABRIC, TIMBER, CERAMIC } = M
const IRON = [.13, .12, .11]
const PLY = [.62, .36, .19]
// stuffed, w wide and h high in the xy plane, its front towards +z. top, foot: how round the corners are. wrap: how far
// the sides come forward
export function pad(...a) {
  return made('soft', pad_, a)
}

function pad_(g, cloth, w, h,
  { top = .13, foot = .04, soft = .06, shell = .03, wrap = .035, sag = .3, nu = 8, nv = 9,
    back = [TIMBER, PLY, { rust: 0, grow: .06 }] })
{
  const edge = y => {
    const a = y > h - top ? (y - h + top) / top : y < foot ? (foot - y) / foot : 0
    const R = y > h / 2 ? top : foot
    return w / 2 - R * (1 - Math.sqrt(Math.max(0, 1 - a * a)))
  }
  // closer together towards the edges
  const row = v => h * (.5 - .5 * Math.cos(Math.PI * (.08 + v * .84)) - .0157) / .9686
  const at = (X, v, k) => {
    const y = Math.max(0, Math.min(h, row(v)))
    const q = y / h * 2 - 1
    const full = (1 - Math.abs(X) ** 5) * (1 - Math.abs(q) ** 7)
    let z = full * k
    if (k > 0) { z -= soft * sag * Math.exp(-(X * X * 2 + (q + .15) ** 2 * 1.6)) * full }
    return [X * edge(y), y, z + wrap * X * X]
  }
  // the weave and the grain run straight, whatever the outline does
  const flat = (from, s, k) => {
    for (let i = from; i < g.n; i++) {
      const X = 2 * g.uv[i * 2] - 1
      const y = row(g.uv[i * 2 + 1])
      g.uv[i * 2] = s * X * edge(Math.max(0, Math.min(h, y))) * k
      g.uv[i * 2 + 1] = y * k
    }
  }
  const n0 = g.n
  g.set(FABRIC, cloth, { rust: 0, grow: .06 }).sheet(nu, nv, (u, v) => at(2 * u - 1, v, soft))
  flat(n0, 1, 3.4)
  const n1 = g.n
  g.set(...back).sheet(5, nv, (u, v) => at(1 - 2 * u, v, -shell))
  flat(n1, -1, 1.5)
}

// from the side: [height, front, back], front being towards the screen
const CAST = [[0, -.13, .2], [.035, -.12, .19], [.1, -.03, .12], [.3, -.015, .13], [.44, -.05, .17], [.53, -.14, .17], [
  .565,
  -.17,
  .16
]]

// the cast piece two neighbours share. aisle: the open side, 1 or -1, gets a wooden panel
export function standard(g, aisle) {
  g.set(CERAMIC, IRON, { rust: .35, grow: .08, ex: 4 })
  const t = .017
  const L = CAST.length - 1
  const k = v => CAST[Math.round(v * L)]
  for (let i = 0; i < L; i++) {
    const [y0, a0, b0] = CAST[i]
    const [y1, a1, b1] = CAST[i + 1]
    g.quad([a0, y0, t], [b0, y0, t], [b1, y1, t], [a1, y1, t], [0, 0, 1]).quad([b0, y0, -t], [a0, y0, -t], [a1, y1, -t],
      [b1, y1, -t], [0, 0, -1]).quad([a0, y0, -t], [a0, y0, t], [a1, y1, t], [a1, y1, -t], null).quad([b0, y0, t], [b0,
        y0, -t], [b1, y1, -t], [b1, y1, t], null)
  }
  const n0 = g.n
  g.set(TIMBER, [.8, .46, .24], { rust: 0, grow: .06 }).sheet(10, 7, (u, t) => {
    const a = u * Math.PI * 2
    const v = .5 - .5 * Math.cos(t * Math.PI)
    const e = Math.max(.02, 1 - Math.abs(2 * v - 1) ** 9) ** .5
    return [-.21 + v * .4, .578 + Math.sin(a) * .017 * e + .012 * Math.sin(v * 3), Math.cos(a) * (.031 - .006 * v) * e]
  })
  g.weave(n0, .5, 1.2)
  if (aisle) {
    const n = g.n
    const z = aisle * (t + .012)
    const q = y => .5 - .5 * Math.cos(Math.min(1, y) * Math.PI)
    g.set(TIMBER, PLY, { rust: 0, grow: .06 })
    const f = (u, v) => [(aisle > 0 ? 1 : -1) * (u - .5) * (.27 - .05 * q(v * 1.4)) + .015, .09 + v * .45, z]
    g.sheet(2, 5, f)
    g.weave(n, .4, .7)
    for (const u of [0, 1]) {
      g.quad(...[[u, 0, 1], [u, 0, 0], [u, 1, 0], [u, 1, 1]].map(([u, v, o]) => {
        const p = f(u, v)
        return [p[0], p[1], o ? z : aisle * t]
      }), null)
    }
  }
}

// faces -x, stands on y = 0, the row runs along z. up: 0 for down, 1 for tipped up
export function chair(g, cloth, up) {
  g.push().rotY(-Math.PI / 2)
  g.push().move(0, .37, -.17).rotX(-.17)
  pad(g, cloth, .53, .6, {})
  g.pop()
  g.push().move(0, .43, -.1).rotX(-Math.PI / 2 - .07 - up * 1.2).move(0, -.43, 0)
  pad(g, cloth, .5, .46, { top: .03, foot: .09, soft: .085, shell: .035, wrap: .012, sag: .28 })
  g.pop()
  g.pop()
}
