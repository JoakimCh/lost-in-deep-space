// Crawlways: the robots' own way through the ship, in one thick wall of each corridor, low enough that only they and a
// crouched person fit.
// Only the main corridors have them; in a side corridor (`lane`) robots drive on the floor. A corridor is one cell, 4
// m, wide. A crawlway on both sides would leave 1.5 m to walk in, so it is on one side, the one with the fewest rooms
// behind it. Where a doorway or a crossing is in the way, a robot comes out, crosses the open floor and goes in again
// on the other side.
import { drowned } from './basin.js'
import { ROOMS } from './aboard.js'

// Metres from the edge of the cell. The wall of the corridor stands DEEP into it, the crawlway is the space from
// LANE[0] to LANE[1]
// SLIM: both walls of a side corridor
export const DEEP = 1.25
export const LANE = [.25, 1]
export const SLIM = .6
export const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]

// For every corridor cell the wall with the crawlway behind it (see sideOf), -1 elsewhere. One straight corridor keeps
// the same side all along.
export function serviceWalls({ rooms, get, at, cellCount }) {
  const side = new Int8Array(cellCount).fill(-1)
  const way = (x, z, deck) => {
    const room = rooms[get(x, z, deck)]
    return room?.type === 'corridor' && !room.lane
  }
  const runs = []
  for (const room of rooms) {
    if (room.type === 'corridor' && !room.lane) {
      for (const [u, v] of [[1, 0], [0, 1]]) {
        if (way(room.x - u, room.z - v, room.deck)) continue // not where it begins
        let count = 1
        while (way(room.x + u * count, room.z + v * count, room.deck)) count++
        runs.push({ x: room.x, z: room.z, deck: room.deck, u, v, long: count })
      }
    }
  }
  // the longest first: a crossing belongs to the longer of the two
  for (const run of runs.sort((a, b) => b.long - a.long)) {
    const cost = [0, 0]
    for (const end of [0, 1]) {
      const met = new Set()
      const other = end ? 1 : -1
      // a robot bay wants to be on it
      for (let index = 0; index < run.long; index++) {
        const key = get(run.x + run.u * index + run.v * other, run.z + run.v * index + run.u * other, run.deck)
        const type = rooms[key]?.type
        if (key >= 0 && !met.has(key)) {
          met.add(key)
          cost[end] += type === 'bots' ? -8 : type === 'corridor' ? 1.5 : 1
        }
      }
    }
    const hand = cost[1] < cost[0] ? 1 : 0
    const wall = run.u ? 2 + hand : hand
    for (let index = 0; index < run.long; index++) {
      const cell = at(run.x + run.u * index, run.z + run.v * index, run.deck)
      if (side[cell] < 0) side[cell] = wall
    }
  }
  return side
}

// Which stretches are used, and the hatches. Every stretch belongs to a way from a hatch to a robot bay on the same
// deck; between decks they take the lift.
export function crawlways(plan, dice) {
  const { cellsLong, cellsWide, deckCount, rooms, service, get, at, districts } = plan
  const pick = list => list[Math.floor(dice() * list.length)]
  const openings = new Set(plan.doors.map(door => at(door.x, door.z, door.deck) * 2 + door.axis))
  const open = (x, z, deck, wall) => openings.has(at(x - (wall === 0), z - (wall === 2), deck) * 2 + (wall >> 1))
  const laddered = new Set(plan.ladders.flatMap(ladder => {
    const [u, v] = NEXT[ladder.wall]
    return [ladder.deck, ladder.deck + 1].map(deck => at(ladder.x + u, ladder.z + v, deck) * 4 + (ladder.wall ^ 1))
  }))
  // Robots do not go where the water stands, so nothing is planned there
  // A hatch leads out into the corridor (`out`), or through the back of the wall into the room behind it. One hatch to
  // a cell
  const hatches = []
  const taken = new Set()
  // what a room's file says: where there is no hatch, and where robots seldom come
  const never = (room, what) => ROOMS[room.type].never?.includes(what)
  const spots = room => {
    if (drowned(plan, room)) return []
    const out = []
    const fits = (x, z) => {
      const key = at(x, z, room.deck)
      const wall = service[key]
      return wall >= 0 && !taken.has(key) && !open(x, z, room.deck, wall) && !laddered.has(key * 4 + wall) &&
        rooms[get(x + NEXT[wall][0], z + NEXT[wall][1], room.deck)]?.type !== 'corridor'
    }
    if (room.type === 'corridor') {
      if (fits(room.x, room.z)) out.push([room.x, room.z, true])
      return out
    }
    for (let x = room.x; x < room.x + room.width; x++) {
      for (let z = room.z; z < room.z + room.depth; z++) {
        NEXT.forEach(([u, v], index) => {
          const nextX = x + u
          const nextZ = z + v
          if (nextX >= 0 && nextZ >= 0 && nextX < cellsLong && nextZ < cellsWide && fits(nextX, nextZ) &&
            service[at(nextX, nextZ, room.deck)] === (index ^ 1))
          {
            out.push([nextX, nextZ, false])
          }
        })
      }
    }
    return out
  }
  const hatch = (room, kind) => {
    const can = spots(room)
    if (!can.length) return null
    const [x, z, out] = pick(can)
    const cell = at(x, z, room.deck)
    const hatch = { x, z, deck: room.deck, cell, side: service[cell], out, room: room.id, kind }
    taken.add(cell)
    hatches.push(hatch)
    return hatch
  }
  // a bay on the far side of its corridor has a hatch just across from it
  const homes = []
  for (const room of rooms) {
    if (room.type === 'bots') {
      let thisHatch = hatch(room, 'bay')
      if (!thisHatch) {
        for (let x = room.x; x < room.x + room.width && !thisHatch; x++) {
          for (let z = room.z; z < room.z + room.depth && !thisHatch; z++) {
            for (const [u, v] of NEXT) {
              const beyond = rooms[get(x + u, z + v, room.deck)]
              if (!thisHatch && beyond?.type === 'corridor') thisHatch = hatch(beyond, 'bay')
            }
          }
        }
      }
      if (thisHatch) {
        thisHatch.bay = room.id
        homes.push(thisHatch)
      }
    }
  }
  for (const district of districts) {
    // nobody drives a scrubber into a broom cupboard
    const pool = rooms.filter(room =>
      room.deck === district.deck && room.x >= district.x0 && room.x <= district.x1 && !never(room, 'hatches') &&
      room.type !== 'bots'
    )
    const crew = pool.filter(room => ROOMS[room.type].crew)
    const busy = pool.filter(room =>
      (room.type === 'corridor' || room.width * room.depth > 1) && !never(room, 'robots')
    ).flatMap(room => Array((room.zone || room.section) === 'life' || ROOMS[room.type].work ? 4 : 1).fill(room))
    for (const [list, kind, want] of [[crew, 'crew', Math.max(1, Math.round(district.cells / 110))], [busy, 'robot',
      Math.max(2, Math.round(district.cells / 27))]])
    {
      for (let tries = 0, index = 0; index < want && tries < want * 8 && list.length; tries++) {
        if (hatch(pick(list), kind)) index++
      }
    }
  }
  // a deck without a bay: all ways lead to one of its hatches
  for (const hatch of hatches) {
    if (!homes.some(home => home.deck === hatch.deck)) homes.push(hatch)
  }

  // Shortest ways from the bays, from corridor cell to corridor cell. Crossing the open floor costs more, so they stay
  // in the wall where they can
  const dist = new Map()
  const back = new Map()
  const queue = [[]]
  for (const home of homes) {
    dist.set(home.cell, 0)
    queue[0].push(home.cell)
  }
  const over = cell => {
    const x = cell % cellsLong
    const z = Math.floor(cell / cellsLong) % cellsWide
    const deck = Math.floor(cell / cellsLong / cellsWide)
    const wall = service[cell]
    return open(x, z, deck, wall)
  }
  for (let index = 0; index < queue.length; index++) {
    for (const innerCell of queue[index] || []) {
      if (dist.get(innerCell) !== index) continue
      const x = innerCell % cellsLong
      const z = Math.floor(innerCell / cellsLong) % cellsWide
      const deck = Math.floor(innerCell / cellsLong / cellsWide)
      for (const [u, v] of NEXT) {
        const want = get(x + u, z + v, deck)
        if (want < 0 || drowned(plan, rooms[want]) || rooms[want].type !== 'corridor' || rooms[want].lane) {
          continue
        }
        const cell = at(x + u, z + v, deck)
        const way = service[innerCell] !== service[cell] || service[cell] >> 1 === (u ? 0 : 1) ? 5 : over(cell) ? 3 : 1
        if (index + way < (dist.get(cell) ?? 1e9)) {
          dist.set(cell, index + way)
          back.set(cell, innerCell)
          ;(queue[index + way] ||= []).push(cell)
        }
      }
    }
  }
  const load = new Map()
  const kept = hatches.filter(hatch => {
    if (!dist.has(hatch.cell)) return false
    for (let cell = hatch.cell; back.has(cell); cell = back.get(cell)) load.set(cell, (load.get(cell) || 0) + 1)
    return true
  })
  const used = new Uint8Array(cellsLong * cellsWide * deckCount)
  for (const hatch of kept) used[hatch.cell] = 1
  for (const [cell] of load) used[cell] = used[back.get(cell)] = 1
  // across: on to a wall on another side, over the floor
  const runs = [...load].map(([cell]) => {
    const before = back.get(cell)
    const along = Math.abs(cell - before) === 1 ? 1 : 0
    return { from: cell, to: before, across: service[cell] !== service[before] || service[cell] >> 1 !== along }
  })
  const no = { robot: 0, crew: 0, bay: 0 }
  for (const hatch of kept) {
    const room = rooms[hatch.room]
    const roll = dice()
    hatch.name = { robot: 'R', crew: 'C', bay: 'B' }[hatch.kind] + ++no[hatch.kind]
    hatch.state = hatch.kind === 'bay' ? 'shut' : room.damp > .6 || roll < .08 ? 'jammed' : roll < .22 ? 'open' : 'shut'
  }
  // over(cell): its crawlway is cut by a doorway or a crossing
  return { runs, hatches: kept, used, over }
}

// In which wall of a main corridor the passage runs: 'x0', 'x1', 'z0' or 'z1', or null. room: as in the game
export function sideOf(plan, room) {
  if (!plan?.crawl || !room?.main) return null
  const alongX = room.along === 'x'
  const from = room.cx + plan.cellsLong * (room.cz + plan.cellsWide * room.cy)
  for (let i = 0; i < Math.max(room.width, room.depth); i++) {
    const cell = from + (alongX ? i : i * plan.cellsLong)
    const side = plan.service[cell]
    if (plan.crawl.used[cell] && side >= 0 && side >> 1 === (alongX ? 1 : 0)) return ['x0', 'x1', 'z0', 'z1'][side]
  }
  return null
}
