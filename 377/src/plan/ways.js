// How one gets about: airlocks, doors, walkways of the tall rooms and their ladders. In the end everything can be reached.
// Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out
// (grid.js begins it); each takes what it needs and gives back what it adds.
import { ROOMS } from './aboard.js'
import { OUT, sideOf, PRIVATE, SHAFTS, VOID } from './cells.js'
import { serviceWalls } from './crawl.js'
import { tunnelDoors } from './air.js'
import { basinOf } from './basin.js'

// On every deck a room or two at the hull becomes an airlock, with the suits in it
export function airlocks(ship) {
  const { around, get, deckCount, rooms, isWay, dice } = ship
  const neighbours = room => {
    const out = new Map()
    around(room.x, room.z, room.width, room.depth, (nextX, nextZ, u, v) => {
      const neighbour = get(nextX, nextZ, room.deck)
      if (neighbour >= 0) (out.get(neighbour) || out.set(neighbour, []).get(neighbour)).push([nextX, nextZ, u, v])
    })
    return out
  }
  for (let deck = 0; deck < deckCount; deck++) {
    const could = rooms.filter(room =>
      room.deck === deck && room.width * room.depth >= 4 && room.width * room.depth <= 9 &&
      Math.min(room.width, room.depth) > 1 && room.parent === undefined &&
      ROOMS[room.type].fill && !ROOMS[room.type].beds &&
      (get(room.x, room.z - 1, deck) === OUT || get(room.x, room.z + room.depth, deck) === OUT) &&
      [...neighbours(room).keys()].some(isWay)
    )
    for (let index = 0; index < 2 && could.length; index++) {
      const room = could.splice(Math.floor(dice() * could.length), 1)[0]
      room.type = 'airlock'
      room.zone = 'transit'
    }
  }
  return { neighbours }
}

// Which wall of a corridor has the crawlway behind it
export function doorsOf(ship) {
  const { rooms, get, cellAt, cellCount, doors, neighbours, isWay, cross, pick, shafts, dice } = ship
  const service = serviceWalls({ rooms, get, at: cellAt, cellCount })

  // ---- doors: corridors run on, every room gets a way out, and some neighbours are joined, so that there are loops
  const linked = new Map()
  const key = (a, b) => Math.min(a, b) * 65536 + Math.max(a, b)
  const has = (a, b) => linked.has(key(a, b))
  const shut = room => ROOMS[room.type].inside && room.parent !== undefined
  const join = (from, to, deck, [x, z, u, v], kind) => {
    doors.push({ deck, x: Math.min(x, u), z: Math.min(z, v), axis: x === u ? 1 : 0, kind })
    linked.set(key(from, to), kind)
  }
  const near = rooms.map(neighbours)
  for (const nearRoom of rooms) {
    // not through the crawlway, if there is another way
    const neighbours = near[nearRoom.id]
    const ways = [...neighbours].filter(([cell]) => isWay(cell))
    const plain = ways.filter(([, [[x, z, u, v]]]) => service[cellAt(x, z, nearRoom.deck)] !== sideOf(u - x, v - z))
    if (nearRoom.type === 'corridor') {
      for (const [neighbour, thisWays] of ways) {
        if (neighbour > nearRoom.id) {
          const other = rooms[neighbour]
          const x = Math.max(nearRoom.x, other.x)
          join(nearRoom.id, neighbour, nearRoom.deck, thisWays[0],
            nearRoom.x !== other.x && nearRoom.z === other.z && !nearRoom.lane && !other.lane && cross.includes(x - 1)
              ? 'bulkhead'
              : 'arch')
        }
      }
      continue
    }
    // where the car stands
    if (nearRoom.type === 'tram') {
      for (const [neighbour, ways] of neighbours) {
        if (rooms[neighbour].type === 'station') join(nearRoom.id, neighbour, nearRoom.deck, ways[2], 'door')
      }
      continue
    }
    if (nearRoom.type === 'duct' || nearRoom.type === 'airwell') continue
    if (nearRoom.type === 'atrium' || nearRoom.type === 'station') {
      for (const [neighbour, thisWays] of ways) join(nearRoom.id, neighbour, nearRoom.deck, thisWays[0], 'arch')
      continue
    }
    if (nearRoom.parent !== undefined) {
      join(nearRoom.id, nearRoom.parent, nearRoom.deck, pick(neighbours.get(nearRoom.parent)),
        ROOMS[nearRoom.type].open ? 'arch' : 'door')
    }
    if (shut(nearRoom)) continue
    if (nearRoom.shaft !== undefined) {
      const shaft = shafts[nearRoom.shaft]
      const [neighbour, thisWays] = ways.find(([neighbour]) =>
        rooms[neighbour].x === shaft.x && Math.abs(rooms[neighbour].z - shaft.z) === 1
      )
      join(nearRoom.id, neighbour, nearRoom.deck, thisWays[0], nearRoom.type === 'ladder' ? 'arch' : 'door')
      continue
    }
    if (plain.length) {
      ways.length = 0
      ways.push(...plain)
    }
    const big = nearRoom.width * nearRoom.depth >= 12
    let last = null
    // a second door as far from the first as possible
    for (let index = big ? 2 : 1; index > 0 && ways.length; index--) {
      const far = last
        ? ways.map(([cell], i) => [Math.hypot(rooms[cell].x - last.x, rooms[cell].z - last.z), i]).sort((one, other) =>
          other[0] - one[0]
        )[0][1]
        : Math.floor(dice() * ways.length)
      const [neighbour, thisWays] = ways.splice(far, 1)[0]
      last = rooms[neighbour]
      join(nearRoom.id, neighbour, nearRoom.deck, thisWays[0], big ? 'arch' : 'door')
    }
    for (const [neighbour, way] of neighbours) {
      const room = rooms[neighbour]
      if (isWay(neighbour) || PRIVATE.includes(room.type) || shut(room) || has(nearRoom.id, neighbour)) continue
      // nobody walks to work through a bedroom
      if (room.type === 'atrium'
        ? nearRoom.type === 'shop' || dice() < .3
        : neighbour > nearRoom.id && !ROOMS[nearRoom.type].beds && !ROOMS[room.type].beds &&
          nearRoom.zone === room.zone && nearRoom.width * nearRoom.depth + room.width * room.depth > 7 &&
          dice() < .16)
      {
        join(nearRoom.id, neighbour, nearRoom.deck, pick(way), 'door')
      }
    }
  }
  return { service, linked, key, has, join, near }
}

// A tall room has a walkway round it on every deck above its floor, which opens to a corridor that passes there
export function reachAll(ship, anyway) {
  const { rooms, around, get, isWay, pick, join, trunks, near, has, dice, linked, shafts, above, cellAt, lacks, doors,
    key, luck } = ship
  for (const room of rooms) {
    if (!ROOMS[room.type].bare) {
      for (let index = 1; index < room.tall; index++) {
        const deck = room.deck + index
        const found = []
        around(room.x, room.z, room.width, room.depth, (nextX, nextZ, u, v) => {
          const neighbour = get(nextX, nextZ, deck)
          if (isWay(neighbour)) found.push([neighbour, [nextX, nextZ, u, v]])
        })
        if (!found.length) continue
        if (room.type === 'atrium') {
          for (const end of [room.x - 1, room.x + room.width]) {
            const list = found.filter(([, way]) => way[0] === end)
            if (list.length) {
              const [neighbour, way] = pick(list)
              join(room.id, neighbour, deck, way, 'gallery')
            }
          }
        } else {
          const [neighbour, way] = pick(found)
          join(room.id, neighbour, deck, way, 'gallery')
        }
      }
    }
  }
  tunnelDoors({ trunks, rooms, near, join, has, get, dice, PRIVATE })
  const next = rooms.map(() => [])
  const relink = () => {
    for (const links of next) links.length = 0
    const both = (from, to) => {
      next[from].push(to)
      next[to].push(from)
    }
    for (const index of linked.keys()) both(Math.floor(index / 65536), index % 65536)
    for (const trunk of trunks) {
      for (const well of trunk.wells) both(get(well.x, well.z, well.deck), get(well.x, well.z, well.deck + 1))
    }
    for (const shaft of shafts) {
      for (let deck = shaft.from; deck < shaft.to; deck++) {
        if (!shaft.blocked.includes(deck)) both(get(shaft.x, shaft.z, deck), get(shaft.x, shaft.z, deck + 1))
      }
    }
  }
  const walk = (closed = () => false) => {
    relink()
    const first = rooms.find(room => room.type === 'corridor').id
    const seen = new Set([first])
    for (const here of seen) {
      for (const there of next[here]) {
        if (!closed(rooms[here], rooms[there])) seen.add(there)
      }
    }
    return seen
  }
  // Whatever cannot be reached gets a door to a neighbour that can. A small room that lies trapped becomes a service
  // space behind a hatch
  let seen = walk()
  for (let index = 0; index < 60 && seen.size < rooms.length; index++) {
    const now = new Set(seen)
    let done = false
    for (const room of rooms) {
      if (!now.has(room.id)) {
        const can = [...near[room.id]].filter(([key]) =>
          now.has(key) && (index > 20 || !(index > 9 ? SHAFTS : PRIVATE).includes(rooms[key].type))
        )
        const good = can.filter(([cell]) => !ROOMS[rooms[cell].type].inside && !ROOMS[rooms[cell].type].beds)
        const fair = can.filter(([cell]) => !ROOMS[rooms[cell].type].inside)
        const use = good.length ? good : fair.length ? fair : index > 9 ? can : []
        if (use.length) {
          const [neighbour, way] = pick(use)
          const trapped = !good.length && ROOMS[room.type].fill && !ROOMS[room.type].beds
          if (trapped) {
            room.type = 'service'
            room.zone = 'transit'
          }
          join(room.id, neighbour, room.deck, pick(way), trapped ? 'hatch' : 'door')
          now.add(room.id)
          done = true
          continue
        }
        const over = []
        around(room.x, room.z, room.width, room.depth, (nextX, nextZ, u, v) => {
          if (get(nextX, nextZ, room.deck) === VOID && now.has(above[cellAt(nextX, nextZ, room.deck)]) &&
            !ROOMS[rooms[above[cellAt(nextX, nextZ, room.deck)]].type].bare)
          {
            over.push([nextX, nextZ, u, v])
          }
        })
        if (over.length) {
          const way = pick(over)
          join(room.id, above[cellAt(way[0], way[1], room.deck)], room.deck, way, 'gallery')
          now.add(room.id)
          done = true
        }
      }
    }
    seen = walk()
    if (!done && index > 20) break
  }
  if (seen.size < rooms.length && !anyway) return null
  const basin = lacks.has('bilge')
    ? null
    : basinOf({ rooms, doors, linked, key, near, join, get, walk, relinked: relink, dice: luck('basin') })
  relink()
  // A bedroom that still lies behind another one is part of the same home
  for (const room of rooms) {
    if ((room.type === 'cabin' || room.type === 'cabins') && next[room.id].length === 1) {
      const beside = rooms[next[room.id][0]]
      if (['cabin', 'cabins'].includes(beside.type) && !beside.kind) {
        room.kind = room.width * room.depth > 2 ? 'second bedroom' : "children's room"
        room.parent = beside.id
      }
    }
  }
  return { walk, basin }
}

// In a tall room ladders lead from walkway to walkway and down to its floor, on a wall that is blank on both decks
export function laddersOf(ship) {
  const { doors, rooms, around, get } = ship
  const ladders = []
  const doorKeys = new Set(doors.map(door => [door.deck, door.x, door.z, door.axis].join()))
  for (const room of rooms) {
    if (!ROOMS[room.type].bare) {
      for (let index = 1; index < room.tall; index++) {
        const spots = []
        const deck = room.deck + index
        around(room.x, room.z, room.width, room.depth, (nextX, nextZ, x, z) => {
          const axis = nextX === x ? 1 : 0
          const free = deck =>
            get(nextX, nextZ, deck) !== OUT &&
            !doorKeys.has([deck, Math.min(nextX, x), Math.min(nextZ, z), axis].join())
          if (free(deck) && free(deck - 1) &&
            !ladders.some(ladder => ladder.x === x && ladder.z === z && ladder.room === room.id))
          {
            spots.push({ x, z, deck: deck - 1, wall: axis ? nextZ < z ? 2 : 3 : nextX < x ? 0 : 1, room: room.id })
          }
        })
        if (spots.length) ladders.push(spots[Math.floor(spots.length * (index & 1 ? .3 : .7))])
      }
    }
  }
  return { ladders }
}
