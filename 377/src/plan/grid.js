// The squares of the ship and what one can ask of them: which room lies where, is there space, what lies round it.
// planShip() in planner.js begins with it, and every step after it adds to the same `ship`.
import { FEATURES, ROOMS } from './aboard.js'
import { Dice, numberFrom } from '../lib/chance.js'
import { OUT, VOID, FREE } from './cells.js'

export function makeGrid(options, turn) {
  const lacks = new Set(options.without)
  const gone = new Set(options.without.flatMap(key => FEATURES[key].rooms || []))
  const possible = Object.values(ROOMS).filter(type => !gone.has(type.id))
  const cellsLong = options.length
  const cellsWide = options.width
  const deckCount = options.decks
  const cellCount = cellsLong * cellsWide * deckCount
  const luck = (what, ...where) => {
    const dice = new Dice(numberFrom(options.seed, what, turn, ...where))
    return () => dice.random()
  }
  const dice = luck('layout')
  const pick = list => list[Math.floor(dice() * list.length)]
  const middle = (cellsWide - 1) / 2
  const cellAt = (x, z, deck) => x + cellsLong * (z + cellsWide * deck)
  const inside = (x, z, deck) => x >= 0 && z >= 0 && deck >= 0 && x < cellsLong && z < cellsWide && deck < deckCount
  // the room of each cell; and which tall room a VOID belongs to
  const cell = new Int32Array(cellCount).fill(OUT)
  const above = new Int32Array(cellCount).fill(-1)
  const get = (x, z, deck) => inside(x, z, deck) ? cell[cellAt(x, z, deck)] : OUT
  const own = square => cell[square] === VOID ? above[square] : cell[square]
  const rooms = []
  const doors = []
  const typeAt = (x, z, deck) => rooms[get(x, z, deck)]?.type
  const isWay = id => id >= 0 && rooms[id].type === 'corridor'
  // ---- hull: blunt stern, pointed bow, longest and widest amidships
  const fullest = (deckCount - 1) * .55
  for (let deck = 0; deck < deckCount; deck++) {
    const off = Math.abs(deck - fullest) / Math.max(1, deckCount - 1)
    const stern = Math.round(off * cellsLong * .1)
    const bow = cellsLong - 1 - Math.round(off * cellsLong * .16)
    for (let x = stern; x <= bow; x++) {
      const share = (x - stern) / (bow - stern)
      const wide = Math.min(share < .06 ? .8 : 1, 1 - .72 * Math.max(0, (share - .72) / .28) ** 2) * (1 - .22 * off)
      const half = Math.max(2, Math.round(middle * wide))
      for (let z = middle - half; z <= middle + half; z++) cell[cellAt(x, z, deck)] = FREE
    }
  }
  // a small ship does without what is optional
  const floor = cell.reduce((sum, cell) => sum + (cell === FREE), 0)
  const TYPES = possible.filter(type => floor >= (type.optional || 0))

  const add = (type, deck, x, z, width, depth, more) => {
    const room = { id: rooms.length, type, zone: ROOMS[type].zone, deck, x, z, width, depth, tall: 1, ...more }
    rooms.push(room)
    for (let cellX = x; cellX < x + width; cellX++) {
      for (let atZ = z; atZ < z + depth; atZ++) {
        cell[cellAt(cellX, atZ, deck)] = room.id
        for (let thisDeck = 1; thisDeck < room.tall; thisDeck++) {
          cell[cellAt(cellX, atZ, deck + thisDeck)] = VOID
          above[cellAt(cellX, atZ, deck + thisDeck)] = room.id
        }
      }
    }
    return room
  }
  const sweep = () => { // takes out what was marked as gone, and numbers the rest again
    const left = rooms.filter(room => !room.gone)
    rooms.length = 0
    for (const room of left) {
      room.id = rooms.length
      rooms.push(room)
      for (let cellX = room.x; cellX < room.x + room.width; cellX++) {
        for (let cellZ = room.z; cellZ < room.z + room.depth; cellZ++) {
          cell[cellAt(cellX, cellZ, room.deck)] = room.id
          for (let index = 1; index < room.tall; index++) above[cellAt(cellX, cellZ, room.deck + index)] = room.id
        }
      }
    }
  }
  const takeBack = roomCount => {
    while (rooms.length > roomCount) {
      const room = rooms.pop()
      for (let deck = 0; deck < room.tall; deck++) {
        for (let cellX = room.x; cellX < room.x + room.width; cellX++) {
          for (let atZ = room.z; atZ < room.z + room.depth; atZ++) {
            cell[cellAt(cellX, atZ, room.deck + deck)] = FREE
            above[cellAt(cellX, atZ, room.deck + deck)] = -1
          }
        }
      }
    }
  }
  const around = (x, z, width, depth, visit) => { // every cell that touches these, with the one it touches
    for (let atX = x; atX < x + width; atX++) {
      visit(atX, z - 1, atX, z)
      visit(atX, z + depth, atX, z + depth - 1)
    }
    for (let atZ = z; atZ < z + depth; atZ++) {
      visit(x - 1, atZ, x, atZ)
      visit(x + width, atZ, x + width - 1, atZ)
    }
  }
  const empty = (x, z, width, depth, deck, x0 = 0, x1 = cellsLong - 1) => {
    if (x < x0 || x + width - 1 > x1) return false
    for (let cellX = x; cellX < x + width; cellX++) {
      for (let atZ = z; atZ < z + depth; atZ++) {
        if (get(cellX, atZ, deck) !== FREE) return false
      }
    }
    return true
  }
  return { options, lacks, possible, cellsLong, cellsWide, deckCount, cellCount, luck, dice, pick, middle, cellAt,
    inside, cell, above, get, own, rooms, doors, typeAt, isWay, floor, TYPES, add, sweep, takeBack, around, empty }
}
