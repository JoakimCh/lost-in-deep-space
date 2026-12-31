// Nothing in a room may stand where he can see it and never get to it. A room that has been furnished is walked through
// from its doors, between the colliders; if a door, a use or a find cannot be
// reached, the room is built again without the one piece that is in the way. Everything else stays exactly where it
// was. (tools/reach.mjs checks the result in its own way.)
import { CELL } from './core.js'
import { doorsOf } from './layout.js'

const SKIP = new Set(['ladder', 'lift', 'duct', 'drift', 'tram', 'arbor', 'station'])
const S = .1
const RAD = .27
const ARM = 1.68

export function lost(r, d) { // what cannot be reached: [x, z] of each
  if (SKIP.has(r.type)) return []
  // 0 free, 1 shut, 2 been there
  const C = d.colliders
  const [W, , D] = d.size
  const nx = Math.round(W / S)
  const nz = Math.round(D / S)
  const no = new Uint8Array(nx * nz)
  const Q = new Int32Array(nx * nz)
  const out = []
  const cell = (x, z) => x < 0 || z < 0 || x >= nx || z >= nz ? 1 : no[z * nx + x]
  for (let i = 0; i < C.length; i += 6) {
    if (C[i + 4] < .42 || C[i + 1] > 1.2) continue
    const x0 = Math.max(0, Math.floor((C[i] - RAD) / S))
    const x1 = Math.min(nx, (C[i + 3] + RAD) / S)
    const z0 = Math.max(0, Math.floor((C[i + 2] - RAD) / S))
    const z1 = Math.min(nz, (C[i + 5] + RAD) / S)
    for (let z = z0; z < z1; z++) {
      for (let x = x0; x < x1; x++) {
        const px = (x + .5) * S
        const pz = (z + .5) * S
        const dx = Math.max(C[i] - px, 0, px - C[i + 3])
        const dz = Math.max(C[i + 2] - pz, 0, pz - C[i + 5])
        if (dx * dx + dz * dz < RAD * RAD) no[z * nx + x] = 1
      }
    }
  }
  const at = []
  for (const q of doorsOf(r)) {
    const ina = q.a[0] >= r.cx && q.a[0] < r.cx + r.w && q.a[2] >= r.cz && q.a[2] < r.cz + r.d
    const me = ina ? q.a : q.b
    const ot = ina ? q.b : q.a
    if (ot[1] === me[1]) {
      at.push([(me[0] - r.cx + .5) * CELL + Math.sign(ot[0] - me[0]) * (CELL / 2 - .75),
        (me[2] - r.cz + .5) * CELL + Math.sign(ot[2] - me[2]) * (CELL / 2 - .75)])
    }
  }
  if (!at.length) return out
  const near = (p, f) => {
    const x = Math.floor(p[0] / S)
    const z = Math.floor(p[1] / S)
    for (let a = -3; a <= 3; a++) {
      for (let b = -3; b <= 3; b++) {
        if (f(x + a, z + b)) return true
      }
    }
    return false
  }
  const fill = p => {
    let n = 0
    near(p, (x, z) => {
      if (!cell(x, z)) {
        no[z * nx + x] = 2
        Q[n++] = z * nx + x
      }
    })
    while (n) {
      const i = Q[--n]
      const x = i % nx
      const z = (i - x) / nx
      if (!cell(x - 1, z)) {
        no[i - 1] = 2
        Q[n++] = i - 1
      }
      if (!cell(x + 1, z)) {
        no[i + 1] = 2
        Q[n++] = i + 1
      }
      if (!cell(x, z - 1)) {
        no[i - nx] = 2
        Q[n++] = i - nx
      }
      if (!cell(x, z + 1)) {
        no[i + nx] = 2
        Q[n++] = i + nx
      }
    }
  }
  fill(at[0])
  for (const p of at.slice(1)) {
    if (!near(p, (x, z) => cell(x, z) === 2)) {
      out.push(p)
      fill(p)
    }
  }
  const arm = p => {
    if (!p || p[1] > 2.4) return
    const a = Math.ceil(ARM / S)
    const x0 = Math.floor(p[0] / S)
    const z0 = Math.floor(p[2] / S)
    for (let k = 0; k <= a; k++) {
      for (let z = z0 - k; z <= z0 + k; z++) {
        for (let x = x0 - k; x <= x0 + k; x += z === z0 - k || z === z0 + k ? 1 : 2 * k || 1) {
          if (cell(x, z) === 2 && Math.hypot((x + .5) * S - p[0], (z + .5) * S - p[2]) < ARM) {
            return
          }
        }
      }
    }
    out.push([p[0], p[2]])
  }
  for (const u of d.uses) arm(u.p)
  for (const i of d.items || []) arm(i.p)
  return out
}

// build(leave): the room without piece number `leave`. stood: where each piece came to stand, [x, z, 1 if the room must
// have it]
export function reachable(room, first, build) {
  if (room.show) return first // the model page
  const n0 = lost(room, first)
  if (!n0.length || !first.stood?.length) return first
  const far = s => Math.min(...n0.map(p => Math.hypot(p[0] - s[0], p[1] - s[1])))
  const L = first.stood.map((s, i) => [i, far(s) + (s[2] ? 50 : 0)]).sort((a, b) => a[1] - b[1])
  let best = first
  let n = n0.length
  for (const [i] of L.slice(0, 12)) {
    const d = build(i)
    const k = lost(room, d).length
    if (k < n) {
      best = d
      n = k
      if (!k) break
    }
  }
  return best
}
