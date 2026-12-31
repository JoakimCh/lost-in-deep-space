// Coloured lines on the floor, as in a hospital: each leads the patients from the lifts and stairs nearby to one kind
// of room, the shortest way on foot.
// Planned here, so that the lines in the ship, the boards that explain them and the blueprint always agree, and a line
// always ends at the door it promises.
// Red is not used: it is the colour of the whole medical section.
export const TRAILS = [
  { type: 'sickbay', name: 'SICKBAY', paint: [.05, .2, .5], ink: '#4f8fe0' },
  { type: 'exam', name: 'EXAMINATION', paint: [.62, .42, .04], ink: '#e8b93a' },
  { type: 'ward', name: 'WARDS', paint: [.05, .32, .12], ink: '#4fb36a' },
  { type: 'dentist', name: 'DENTIST', paint: [.72, .72, .66], ink: '#f0ece0' }
]

// metres: how wide a line is, and where in a cell it runs, the same in both directions so that they always meet
export const LANE = .085
export const laneAt = k => 2 + (k - (TRAILS.length - 1) / 2) * .135
// the sides of the cell that line k runs to: bit 0 low x, 1 high x, 2 low z, 3 high z
export const sidesOf = (bits, k) => bits >> k * 4 & 15
// FAR: cells, the longest way worth a line
const FAR = 24
const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]

// cells: [cell, bits]; from: the way of each line from its start; boards: what hangs where they start
export function trailsOf(P) {
  const { rooms, get, at, L, W } = P
  const open = new Set(
    P.doors.filter(q => ['arch', 'door', 'bulkhead'].includes(q.kind)).map(q => at(q.x, q.z, q.deck) * 2 + q.axis)
  )
  const hung = new Set(P.safety.map(s => s.cell))
  const xz = a => [a % L, Math.floor(a / L) % W, Math.floor(a / L / W)]
  const way = a => rooms[P.cell[a]]?.type === 'corridor'
  const wall = (x, z, y, k) => at(x - (k === 0), z - (k === 2), y) * 2 + (k >> 1)
  const bits = new Map()
  const from = []
  const told = new Map()
  const sideTo = d => d === -1 ? 0 : d === 1 ? 1 : d < 0 ? 2 : 3
  TRAILS.forEach(({ type }, k) => {
    const next = new Map()
    const Q = []
    rooms.forEach(r => {
      if (r.type === type) {
        for (let x = r.x; x < r.x + r.w; x++) {
          for (let z = r.z; z < r.z + r.h; z++) {
            const a = at(x, z, r.deck)
            next.set(a, -1)
            Q.push(a)
          }
        }
      }
    })
    for (const a of Q) {
      const [x, z, y] = xz(a)
      NEXT.forEach(([u, v], s) => {
        const b = at(x + u, z + v, y)
        if (get(x + u, z + v, y) >= 0 && way(b) && !next.has(b) && open.has(wall(x, z, y, s))) {
          next.set(b, a)
          Q.push(b)
        }
      })
    }
    for (const s of P.shafts) {
      if (s.type === 'lift' || s.type === 'stairs') {
        for (let y = s.from; y <= s.to; y++) {
          // it starts outside whichever door of the lift or the stairs is nearest
          const own = rooms[get(s.x, s.z, y)]
          if (!own) continue
          let best = null
          for (let x = own.x; x < own.x + own.w; x++) {
            for (let z = own.z; z < own.z + own.h; z++) {
              NEXT.forEach(([u, v], q) => {
                let b = at(x + u, z + v, y)
                if (get(x + u, z + v, y) < 0 || !way(b) || !next.has(b) || !open.has(wall(x, z, y, q))) {
                  return
                }
                const path = []
                while (b !== -1) {
                  path.push(b)
                  b = next.get(b)
                }
                if (!best || path.length < best.length) best = path
              })
            }
          }
          if (!best || best.length < 4 || best.length > FAR ||
            rooms[P.cell[best[0]]].section !== 'medical' &&
              best.filter(a => rooms[P.cell[a]].section === 'medical').length < best.length / 2)
          {
            continue
          }
          from.push({ k, way: best })
          for (let i = 0; i + 1 < best.length; i++) {
            const a = best[i]
            const b = best[i + 1]
            const q = sideTo(b - a)
            bits.set(a, bits.get(a) | 1 << k * 4 + q)
            if (way(b)) bits.set(b, bits.get(b) | 1 << k * 4 + (q ^ 1))
          }
          const list = told.get(best[0]) || told.set(best[0], []).get(best[0])
          if (!list.some(q => q.k === k)) list.push({ k, way: best })
        }
      }
    }
  })
  // The boards: on a piece of wall without a door, as near to the start as there is one. Two starts close to each other
  // share one
  const boards = []
  for (const [start, list] of told) {
    let done = false
    for (const a of list[0].way.slice(0, 4)) {
      if (!way(a) || done) continue
      const [x, z, y] = xz(a)
      if (boards.some(b => b.cell === a)) {
        done = true
        continue
      }
      const side = [2, 3, 0, 1].find(k => {
        const n = get(x + NEXT[k][0], z + NEXT[k][1], y)
        return n >= 0 && rooms[n].type !== 'corridor' && !open.has(wall(x, z, y, k)) && P.service[a] !== k &&
          !P.panes.some(w => at(w.x, w.z, w.deck) * 2 + w.axis === wall(x, z, y, k))
      })
      if (side === undefined || hung.has(a)) continue
      const rows = list.filter(q => q.way.includes(a)).map(q => ({ k: q.k,
        metres: (q.way.length - 1 - q.way.indexOf(a)) * 4 })
      ).sort((p, q) => p.k - q.k)
      if (!rows.length) continue
      boards.push({ kind: 'lines', cell: a, x, z, deck: y, side, rows })
      done = true
    }
  }
  return { cells: [...bits], from, boards }
}
