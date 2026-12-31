// What hangs in the corridors against fire: an extinguisher within 20 metres of any place, and a hose within 40, which
// needs a pipe of its own (the line `fire`).
// Both go to the wall, never where there is a door, a window or the robots' passage. side: as everywhere in the plan
import { ROOMS } from './aboard.js'

const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const REACH = { extinguisher: 5, hose: 10 }

export function safetyOf({ rooms, doors, L, W, D, at, get, service, dice }) {
  const out = []
  const taken = new Set()
  const door = new Set(doors.map(q => at(q.x, q.z, q.deck) * 2 + q.axis))
  const way = (x, z, y) => rooms[get(x, z, y)]?.type === 'corridor'
  const shut = (x, z, y, k) => door.has(at(x - (k === 0), z - (k === 2), y) * 2 + (k >> 1))
  const spots = []
  const hot = new Set()
  for (let y = 0; y < D; y++) {
    for (let z = 0; z < W; z++) {
      for (let x = 0; x < L; x++) {
        if (way(x, z, y)) {
          const a = at(x, z, y)
          let near = 0
          NEXT.forEach(([u, v], k) => {
            const n = rooms[get(x + u, z + v, y)]
            if (n && ROOMS[n.type].fire && shut(x, z, y, k)) near = 1
          })
          if (near) hot.add(a)
          const S = [0, 1, 2, 3].filter(k => {
            const n = get(x + NEXT[k][0], z + NEXT[k][1], y)
            return n >= 0 && rooms[n].type !== 'corridor' && rooms[n].type !== 'tram' && !shut(x, z, y, k) &&
              service[a] !== k
          })
          if (S.length) spots.push({ x, z, deck: y, cell: a, sides: S, near })
        }
      }
    }
  }
  // first beside the rooms that burn easily, then wherever none is near enough. Counted in steps along the corridors
  for (const kind of ['extinguisher', 'hose']) {
    const far = new Map()
    const order = spots.map(s => [s, (kind === 'extinguisher' && s.near ? 0 : 1) + dice()]).sort((a, b) => a[1] - b[1])
      .map(q => q[0])
    for (const s of order) {
      if (taken.has(s.cell) || (far.get(s.cell) ?? 99) <= REACH[kind] - (s.near && kind === 'extinguisher' ? 2 : 0)) {
        continue
      }
      taken.add(s.cell)
      out.push({ kind, x: s.x, z: s.z, deck: s.deck, cell: s.cell, side: s.sides[Math.floor(dice() * s.sides.length)] })
      far.set(s.cell, 0)
      for (let Q = [[s.x, s.z]], n = 1; n <= REACH[kind] && Q.length; n++) {
        const P = []
        for (const [x, z] of Q) {
          for (const [u, v] of NEXT) {
            const b = at(x + u, z + v, s.deck)
            if (way(x + u, z + v, s.deck) && (far.get(b) ?? 99) > n) {
              far.set(b, n)
              P.push([x + u, z + v])
            }
          }
        }
        Q = P
      }
    }
  }
  return out
}
