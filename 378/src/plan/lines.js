// Air, water, power and the rest, from its source to whoever uses it, and what every room asks for.
// Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out
// (grid.js begins it); each takes what it needs and gives back what it adds.
import { SIDES, VOID, OUT } from './cells.js'
import { safetyOf } from './safety.js'
import { sketch, wallsOf } from './sketch.js'
import { mustSprinkle, rulesFor } from './rules.js'
import { wire } from './power.js'
import { SOURCES } from './aboard.js'

// Lines: air, water, coolant and power, each from its source to every room that needs it, along corridors, up
// and down in shafts
// (straight through the floor of a corridor only where a deck has no shaft).
// So every pipe belongs to a way from a source to a user, and none stops in the middle of nowhere
export function spreading(ship) {
  const { cellCount, rooms, cellsLong, cellsWide, cell, get, cellAt, isWay } = ship
  const spread = (from, air = false) => {
    const dist = new Float64Array(cellCount).fill(1e9)
    const back = new Int32Array(cellCount).fill(-1)
    const queue = [[]]
    for (const cellId of from) {
      dist[cellId] = 0
      queue[0].push(cellId)
    }
    const price = rooms.map(room =>
      room.type === 'corridor' || room.type === 'station'
        ? 2
        : air && (room.type === 'duct' || room.type === 'airwell')
        ? 1
        : room.shaft !== undefined || room.type === 'tram'
        ? 3
        : room.tall > 1
        ? 30
        : 12
    )
    for (let index = 0; index < queue.length; index++) {
      for (const cur of queue[index] || []) {
        if (dist[cur] !== index) continue
        const x = cur % cellsLong
        const z = Math.floor(cur / cellsLong) % cellsWide
        const deck = Math.floor(cur / cellsLong / cellsWide)
        const here = cell[cur]
        const reach = (cellId, cost) => {
          if (index + cost < dist[cellId]) {
            dist[cellId] = index + cost
            back[cellId] = cur
            ;(queue[index + cost] ||= []).push(cellId)
          }
        }
        // 60: along the walkway of a tall room
        for (const [u, v] of SIDES) {
          const there = get(x + u, z + v, deck)
          if (there >= 0 || there === VOID) reach(cellAt(x + u, z + v, deck), there === here ? 4 : price[there] ?? 60)
        }
        if (isWay(here)) {
          for (const side of [-1, 1]) {
            if (isWay(get(x, z, deck + side))) reach(cellAt(x, z, deck + side), 150)
          }
        }
        if (here >= 0 && rooms[here].shaft !== undefined) {
          for (const side of [-1, 1]) {
            const there = get(x, z, deck + side)
            if (there >= 0 && rooms[there].shaft === rooms[here].shaft) reach(cellAt(x, z, deck + side), 3)
          }
        }
      }
    }
    return { dist, back }
  }
  return { spread }
}

// The rooms are asked. First the planner hangs up what the regulations want in the corridors; then every room
// sketches itself, knowing its walls, and says what it needs and where it wants windows
export function linesFor(ship) {
  const { rooms, doors, cellsLong, cellsWide, deckCount, cellAt, get, service, luck, basin, cross, districts, spread,
    cell } = ship
  const safety = safetyOf({ rooms, doors, cellsLong, cellsWide, deckCount, at: cellAt, get, service,
    dice: luck('safety') })
  const early = { basin, cellsLong, cellsWide, deckCount, rooms, doors, safety, service, cross, at: cellAt, get }
  for (const room of rooms) {
    if (room.type === 'corridor') {
      room.asks = { lines: [], must: [], sprinkler: false }
    } else {
      room.asks = sketch(room, wallsOf(early, room, OUT), luck('room', room.id), mustSprinkle(room))
      room.asks.must = rulesFor(room)
    }
  }
  const lines = {}
  const ends = []
  const power = wire({ rooms, cellsWide, at: cellAt, get, districts, spread })
  lines.power = power.edges
  for (const line of Object.keys(SOURCES)) {
    if (line === 'power') continue
    const { dist, back } = spread(
      rooms.filter(room => room.type === SOURCES[line]).map(room =>
        cellAt(room.x + (room.width >> 1), room.z + (room.depth >> 1), room.deck)
      ),
      line === 'air'
    )
    const load = new Map()
    for (const room of rooms) {
      if (room.shaft !== undefined || room.type === SOURCES[line] || !room.asks.lines.includes(line)) {
        continue
      }
      let cell = -1
      for (let x = room.x; x < room.x + room.width; x++) {
        for (let z = room.z; z < room.z + room.depth; z++) {
          const cellId = cellAt(x, z, room.deck)
          if (cell < 0 || dist[cellId] < dist[cell]) cell = cellId
        }
      }
      if (dist[cell] > 1e8) continue
      ends.push({ line, room: room.id, cell, from: back[cell] })
      while (back[cell] >= 0) {
        load.set(cell, (load.get(cell) || 0) + 1)
        cell = back[cell]
      }
    }
    if (line === 'fire') {
      for (const item of safety) {
        let cellId = item.cell
        if (item.kind !== 'hose' || dist[cellId] > 1e8) continue
        ends.push({ line, room: cell[cellId], cell: cellId, hose: 1 })
        while (back[cellId] >= 0) {
          load.set(cellId, (load.get(cellId) || 0) + 1)
          cellId = back[cellId]
        }
      }
    }
    lines[line] = [...load].map(([cell, count]) => ({ cell, parent: back[cell], count })) // count: how many rooms it serves
  }
  return { safety, early, lines, ends, power }
}
