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
export const laneAt = line => 2 + (line - (TRAILS.length - 1) / 2) * .135
// the sides of the cell that the line runs to: bit 0 low x, 1 high x, 2 low z, 3 high z
export const sidesOf = (bits, line) => bits >> line * 4 & 15
// FAR: cells, the longest way worth a line
const FAR = 24
const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]

// cells: [cell, bits]; from: the way of each line from its start; boards: what hangs where they start
export function trailsOf(plan) {
  const { rooms, get, at, cellsLong, cellsWide } = plan
  const open = new Set(
    plan.doors.filter(door => ['arch', 'door', 'bulkhead'].includes(door.kind)).map(door =>
      at(door.x, door.z, door.deck) * 2 + door.axis
    )
  )
  const hung = new Set(plan.safety.map(item => item.cell))
  const placeOf =
    cell => [cell % cellsLong, Math.floor(cell / cellsLong) % cellsWide, Math.floor(cell / cellsLong / cellsWide)]
  const way = cell => rooms[plan.cell[cell]]?.type === 'corridor'
  const wall = (x, z, deck, index) => at(x - (index === 0), z - (index === 2), deck) * 2 + (index >> 1)
  const bits = new Map()
  const ways = []
  const told = new Map()
  const sideTo = step => step === -1 ? 0 : step === 1 ? 1 : step < 0 ? 2 : 3
  TRAILS.forEach(({ type }, index) => {
    const next = new Map()
    const queue = []
    rooms.forEach(room => {
      if (room.type === type) {
        for (let x = room.x; x < room.x + room.width; x++) {
          for (let z = room.z; z < room.z + room.height; z++) {
            const cell = at(x, z, room.deck)
            next.set(cell, -1)
            queue.push(cell)
          }
        }
      }
    })
    for (const cell of queue) {
      const [x, z, y] = placeOf(cell)
      NEXT.forEach(([u, v], index) => {
        const start = at(x + u, z + v, y)
        if (get(x + u, z + v, y) >= 0 && way(start) && !next.has(start) && open.has(wall(x, z, y, index))) {
          next.set(start, cell)
          queue.push(start)
        }
      })
    }
    for (const shaft of plan.shafts) {
      if (shaft.type === 'lift' || shaft.type === 'stairs') {
        for (let source = shaft.from; source <= shaft.to; source++) {
          // it starts outside whichever door of the lift or the stairs is nearest
          const own = rooms[get(shaft.x, shaft.z, source)]
          if (!own) continue
          let best = null
          for (let x = own.x; x < own.x + own.width; x++) {
            for (let z = own.z; z < own.z + own.height; z++) {
              NEXT.forEach(([u, v], index) => {
                let start = at(x + u, z + v, source)
                if (get(x + u, z + v, source) < 0 || !way(start) || !next.has(start) ||
                  !open.has(wall(x, z, source, index)))
                {
                  return
                }
                const path = []
                while (start !== -1) {
                  path.push(start)
                  start = next.get(start)
                }
                if (!best || path.length < best.length) best = path
              })
            }
          }
          if (!best || best.length < 4 || best.length > FAR ||
            rooms[plan.cell[best[0]]].section !== 'medical' &&
              best.filter(cell => rooms[plan.cell[cell]].section === 'medical').length < best.length / 2)
          {
            continue
          }
          ways.push({ key: index, way: best })
          for (let i = 0; i + 1 < best.length; i++) {
            const from = best[i]
            const to = best[i + 1]
            const turn = sideTo(to - from)
            bits.set(from, bits.get(from) | 1 << index * 4 + turn)
            if (way(to)) bits.set(to, bits.get(to) | 1 << index * 4 + (turn ^ 1))
          }
          const list = told.get(best[0]) || told.set(best[0], []).get(best[0])
          if (!list.some(entry => entry.key === index)) list.push({ key: index, way: best })
        }
      }
    }
  })
  // The boards: on a piece of wall without a door, as near to the start as there is one. Two starts close to each other
  // share one
  const boards = []
  for (const [start, list] of told) {
    let done = false
    for (const cell of list[0].way.slice(0, 4)) {
      if (!way(cell) || done) continue
      const [x, z, deck] = placeOf(cell)
      if (boards.some(board => board.cell === cell)) {
        done = true
        continue
      }
      const side = [2, 3, 0, 1].find(index => {
        const roomId = get(x + NEXT[index][0], z + NEXT[index][1], deck)
        return roomId >= 0 && rooms[roomId].type !== 'corridor' && !open.has(wall(x, z, deck, index)) &&
          plan.service[cell] !== index &&
          !plan.panes.some(pane => at(pane.x, pane.z, pane.deck) * 2 + pane.axis === wall(x, z, deck, index))
      })
      if (side === undefined || hung.has(cell)) continue
      const rows = list.filter(entry => entry.way.includes(cell)).map(entry => ({ key: entry.key,
        metres: (entry.way.length - 1 - entry.way.indexOf(cell)) * 4 })
      ).sort((a, b) => a.key - b.key)
      if (!rows.length) continue
      boards.push({ kind: 'lines', cell, x, z, deck, side, rows })
      done = true
    }
  }
  return { cells: [...bits], from: ways, boards }
}
