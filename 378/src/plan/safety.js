// What hangs in the corridors against fire: an extinguisher within 20 metres of any place, and a hose within 40, which
// needs a pipe of its own (the line `fire`).
// Both go to the wall, never where there is a door, a window or the robots' passage. side: as everywhere in the plan
import { ROOMS } from './aboard.js'

const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const REACH = { extinguisher: 5, hose: 10 }

export function safetyOf({ rooms, doors, cellsLong, cellsWide, deckCount, at, get, service, dice }) {
  const out = []
  const taken = new Set()
  const door = new Set(doors.map(door => at(door.x, door.z, door.deck) * 2 + door.axis))
  const way = (x, z, deck) => rooms[get(x, z, deck)]?.type === 'corridor'
  const doorAt = (x, z, deck, index) => door.has(at(x - (index === 0), z - (index === 2), deck) * 2 + (index >> 1))
  const spots = []
  const hot = new Set()
  for (let deck = 0; deck < deckCount; deck++) {
    for (let z = 0; z < cellsWide; z++) {
      for (let x = 0; x < cellsLong; x++) {
        if (way(x, z, deck)) {
          const cell = at(x, z, deck)
          let near = 0
          NEXT.forEach(([u, v], index) => {
            const room = rooms[get(x + u, z + v, deck)]
            if (room && ROOMS[room.type].fire && doorAt(x, z, deck, index)) near = 1
          })
          if (near) hot.add(cell)
          const sides = [0, 1, 2, 3].filter(index => {
            const roomId = get(x + NEXT[index][0], z + NEXT[index][1], deck)
            return roomId >= 0 && rooms[roomId].type !== 'corridor' && rooms[roomId].type !== 'tram' &&
              !doorAt(x, z, deck, index) &&
              service[cell] !== index
          })
          if (sides.length) spots.push({ x, z, deck, cell, sides, near })
        }
      }
    }
  }
  // first beside the rooms that burn easily, then wherever none is near enough. Counted in steps along the corridors
  for (const kind of ['extinguisher', 'hose']) {
    const far = new Map()
    const order = spots.map(spot => [spot, (kind === 'extinguisher' && spot.near ? 0 : 1) + dice()]).sort((one,
      other) => one[1] - other[1]
    )
      .map(entry => entry[0])
    for (const spot of order) {
      if (taken.has(spot.cell) ||
        (far.get(spot.cell) ?? 99) <= REACH[kind] - (spot.near && kind === 'extinguisher' ? 2 : 0))
      {
        continue
      }
      taken.add(spot.cell)
      out.push({ kind, x: spot.x, z: spot.z, deck: spot.deck, cell: spot.cell,
        side: spot.sides[Math.floor(dice() * spot.sides.length)] })
      far.set(spot.cell, 0)
      for (let queue = [[spot.x, spot.z]], index = 1; index <= REACH[kind] && queue.length; index++) {
        const nextQueue = []
        for (const [x, z] of queue) {
          for (const [u, v] of NEXT) {
            const cell = at(x + u, z + v, spot.deck)
            if (way(x + u, z + v, spot.deck) && (far.get(cell) ?? 99) > index) {
              far.set(cell, index)
              nextQueue.push([x + u, z + v])
            }
          }
        }
        queue = nextQueue
      }
    }
  }
  return out
}
