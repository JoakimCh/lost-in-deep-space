// Where every room goes: what the ship cannot do without first, then the large ones, then small ones until nothing is
// left, and side corridors to what would lie out of reach.
// Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out
// (grid.js begins it); each takes what it needs and gives back what it adds.
import { FREE, OUT, VOID, SIDES, PRIVATE } from './cells.js'
import { ROOMS } from './aboard.js'
import { shopsFor } from './kiosks.js'

// Rooms: what the ship cannot do without, then the big ones, each on the best free spot; then small ones until
// nothing is left
export function placeRooms(ship) {
  const { rooms, cellsWide, empty, around, get, isWay, own, cellAt, dice, typeAt, add, takeBack, districts, deckCount,
    TYPES } = ship
  const area = type => type.size[0] * type.size[1]
  const byType = {}
  const alike = type => {
    const placed = byType[type.id] ||= { count: 0, list: [] }
    if (placed.count > rooms.length) {
      placed.count = 0
      placed.list = []
    }
    while (placed.count < rooms.length) {
      const room = rooms[placed.count++]
      if (room.type === type.id) placed.list.push(room)
    }
    return placed.list
  }
  const gap = (type, x, z, deck) => {
    let best = 1e9
    for (const room of alike(type)) {
      best = Math.min(best,
        Math.hypot(room.x + room.width / 2 - x, room.z + room.depth / 2 - z, (room.deck - deck) * 9))
    }
    return best
  }
  // must: at a corridor. beside: next to this room. apart: cells from its like. high: decks it must have. hull: at an
  // outer wall. ban: spots already tried
  const place = (type, district,
    { must = false, to: beside = -1, apart = 0, high = 1, hull = false, ban = null } = {}) =>
  {
    let best = null
    for (const [width, depth] of type.view
      ? [2, 3, 4].map(item => [type.size[0], item])
      : type.size[0] === type.size[1]
      ? [type.size]
      : [type.size, [type.size[1], type.size[0]]])
    {
      for (let x = district.x0; x <= district.x1 - width + 1; x++) {
        for (let z = 0; z <= cellsWide - depth; z++) {
          if (!empty(x, z, width, depth, district.deck, district.x0, district.x1)) continue
          let ways = 0
          let windows = 0
          let outer = 0
          let mates = 0
          let tight = 0
          let sky = 0
          around(x, z, width, depth, (nextX, nextZ) => {
            const neighbour = get(nextX, nextZ, district.deck)
            if (isWay(neighbour)) {
              ways++
              return
            }
            if (neighbour === FREE) return
            if (neighbour === OUT) {
              outer++
              windows++
              if (nextX >= x && nextX < x + width) sky++
              return
            }
            if (neighbour === VOID) {
              windows++
            } else {
              tight++
            }
            if (beside < 0 ? rooms[own(cellAt(nextX, nextZ, district.deck))].type === type.likes : neighbour === beside)
              mates++
          })
          if (must && !ways || (type.front || 0) > ways || beside >= 0 && !mates || hull && !outer ||
            type.view && sky < width ||
            ban?.has(x + ',' + z + ',' + width))
          {
            continue
          }
          let tall = 1
          while (tall < (type.tall || 1) && empty(x, z, width, depth, district.deck + tall, district.x0, district.x1))
            tall++
          if (tall < high) continue
          const far = apart ? gap(type, x + width / 2, z + depth / 2, district.deck) : 0
          if (apart && far < apart) continue
          const score = (ways ? type.inside ? -6 : 4 : 0) + tall * 5 + (mates ? 5 : 0) + tight * .12 +
            Math.min(far, 36) * .2 + dice() * .8 -
            (type.view ? depth * 2 : 0) + (type.likes === 'window'
              ? Math.min(windows, 4)
              : type.likes === 'inner'
              ? -windows
              : type.likes === 'stern'
              ? -x * 2
              : type.likes === 'bow'
              ? x * 2 - Math.abs(z + depth / 2 - cellsWide / 2)
              : type.likes === 'stack' && typeAt(x, z, district.deck - 1) === type.id
              ? 9
              : 0)
          if (!best || score > best.score)
            best = { score, x, z, width, depth, tall }
        }
      }
    }
    return best &&
      add(type.id, district.deck, best.x, best.z, best.width, best.depth, { tall: best.tall,
        ...(beside < 0 ? {} : { parent: beside }) })
  }
  const members = (room, other) => {
    let lost = 0
    for (const key of ROOMS[room.type].with || []) {
      const kind = ROOMS[key]
      const companion = place(kind, other, { to: room.id, must: !kind.inside }) ||
        place(kind, other, { to: room.id })
      if (companion) {
        lost += members(companion, other)
      } else {
        lost++
      }
    }
    return lost
  }
  // A group goes down as a whole. If one part finds no space the group moves on, and the last try takes what it gets.
  const group = (type, district, how = {}) => {
    const ban = new Set()
    const roomCount = rooms.length
    const tries = type.with ? 7 : 1
    for (let index = 0; index < tries; index++) {
      const last = index === tries - 1
      const room = place(type, district, { must: true, ...how, ban: last ? null : ban })
      if (!room) {
        if (index && !last) {
          index = tries - 2
          continue
        }
        return false
      }
      const lost = members(room, district)
      if (!lost || last && !how.whole) return true
      ban.add(room.x + ',' + room.z + ',' + room.width)
      takeBack(roomCount)
    }
    return false
  }
  const besideHall = district =>
    rooms.some(room =>
      room.type === 'atrium' && room.x >= district.x0 && room.x <= district.x1 && room.deck <= district.deck &&
      room.deck + room.tall > district.deck
    )
  const homes = type =>
    districts.map(district => ({ district,
      score: (district.zone === type.zone ? 100 : 0) + (type.likes === 'atrium' && besideHall(district) ? 40 : 0) -
        Math.max(0, district.deck + (type.tall || 1) - deckCount) * 30 + (type.likes === 'bow'
          ? district.x1 + district.deck
          : type.likes === 'stern'
          ? -district.x0
          : Math.min(gap(type, (district.x0 + district.x1) / 2, cellsWide / 2, district.deck), 90) * .67) +
        dice() * 6 })
    ).sort((a, b) => b.score - a.score).map(spot => spot.district)

  // how many it is built for
  const people = Math.round(
    districts.filter(district => district.zone === 'living').reduce((sum, item) => sum + item.cells, 0) * .6
  )
  for (const district of districts) {
    if (district.part === 0 && district.zone === 'engineering' &&
      !rooms.some(room => room.type === 'engines' && room.deck + room.tall > district.deck))
    {
      for (let index = 0; index < 2; index++) group(ROOMS.engines, district, { apart: 4 })
    }
  }
  if (!rooms.some(room => room.type === 'engines')) {
    for (const district of homes(ROOMS.engines)) {
      if (group(ROOMS.engines, district)) break
    }
  }
  const vital = type =>
    type.feeds || type.level || type.id === 'switchgear' || type.id === 'cryo' ||
      type.once && type.zone !== 'medical' && area(type) > 9
      ? 1
      : 0
  for (const type of TYPES.filter(type => (type.once || type.per)).sort((one, other) =>
    vital(other) - vital(one) || area(other) - area(one)
  )) {
    for (let index = 0,
      all = type.once ||
        (type.id === 'shop' ? shopsFor(people) : Math.max(type.level ? deckCount : 1, Math.round(people / type.per)));
      index < all; index++)
    {
      // The best first: the whole group, full height, at the hull, far from its like. Then less and less.
      const high = type.tall || 1
      const hull = !!type.hull
      const apart = index ? { washroom: 6, shop: 1.5 }[type.id] ?? 13 : 0
      const first = !index
      const forced = vital(type) && first
      let done = false
      for (const how of [{ apart, high, hull, whole: 1 }, { apart, hull, whole: 1 }, { apart, hull },
        ...(first ? [{}] : [])])
      {
        for (const district of homes(type)) {
          if (type.level && index < deckCount && district.deck !== index) continue
          if (district.zone !== type.zone && !(forced && !how.hull && !how.whole)) break
          if (done = group(type, district, how)) break
        }
        if (done) break
      }
      // small ships have shallow rows: long and narrow, then
      if (!done && first && type.size[1] > 2) {
        for (let long = Math.ceil(area(type) / 2); long > 2 && !done; long--) {
          for (const district of homes(type)) {
            if (district.zone !== type.zone && !forced) break
            if (done = group({ ...type, size: [long, 2] }, district)) break
          }
        }
      }
    }
  }
  return { area, alike, place, people }
}

// Side corridors: straight branches into blocks so deep that the rooms at the back could only be reached through
// others.
// Each goes where it opens up the most cells for the space it takes, until none is worth it.
// They have slim walls and no crawlway. One that comes out in another corridor is worth more than a dead end
export function sideCorridors(ship) {
  const { deckCount, cellsLong, cellsWide, get, isWay, cellAt, dice, add } = ship
  const REACH = 2
  const GAIN = .5
  const PRICE = .6
  const WORTH = 1
  const LOOP = 1.5
  for (let deck = 0; deck < deckCount; deck++) {
    // this deck in short: 1 free, 2 corridor
    const what = new Uint8Array(cellsLong * cellsWide)
    const look = (x, z) => x >= 0 && z >= 0 && x < cellsLong && z < cellsWide ? what[x + cellsLong * z] : 0
    const open = (x, z) => look(x, z) === 1
    const way = (x, z) => look(x, z) === 2
    for (let z = 0; z < cellsWide; z++) {
      for (let x = 0; x < cellsLong; x++) {
        const here = get(x, z, deck)
        what[x + cellsLong * z] = here === FREE ? 1 : isWay(here) ? 2 : 0
      }
    }
    const isCut = (x, z) =>
      open(x, z) && !SIDES.some(([dx, dz]) => {
        for (let width = 1; width <= REACH; width++) {
          if (way(x + dx * width, z + dz * width)) return true
          if (!open(x + dx * width, z + dz * width)) return false
        }
        return false
      })
    // worked out once for each corridor dug: it was a quarter of the whole planning
    const cut = new Uint8Array(cellsLong * cellsWide)
    const cutOff = (x, z) => x >= 0 && z >= 0 && x < cellsLong && z < cellsWide && cut[x + cellsLong * z]
    for (;;) {
      let best = null
      for (let z = 0; z < cellsWide; z++) {
        for (let x = 0; x < cellsLong; x++) cut[x + cellsLong * z] = isCut(x, z) ? 1 : 0
      }
      for (let z = 0; z < cellsWide; z++) {
        for (let x = 0; x < cellsLong; x++) {
          if (way(x, z)) {
            for (const [stepX, stepZ] of SIDES) {
              const won = new Set()
              for (let index = 1; index <= 10; index++) {
                // never two side by side
                const newX = x + stepX * index
                const newZ = z + stepZ * index
                if (!open(newX, newZ) || way(newX + stepZ, newZ + stepX) || way(newX - stepZ, newZ - stepX)) break
                for (let away = 1; away <= REACH; away++) {
                  for (const [cellX, cellZ] of [[newX + stepZ * away, newZ + stepX * away], [newX - stepZ * away,
                    newZ - stepX * away]])
                  {
                    if (cutOff(cellX, cellZ)) won.add(cellAt(cellX, cellZ, deck))
                  }
                }
                won.delete(cellAt(newX, newZ, deck))
                const score = won.size * GAIN - PRICE * index - (stepX ? .6 : 0) +
                  (won.size && way(newX + stepX, newZ + stepZ) ? LOOP : 0) +
                  dice() * .1
                if (score > WORTH && (!best || score > best.score)) best = { score, x, z, stepX, stepZ, long: index }
                if (way(newX + stepX, newZ + stepZ)) break
              }
            }
          }
        }
      }
      if (!best) break
      for (let index = 1; index <= best.long; index++) {
        const x = best.x + best.stepX * index
        const z = best.z + best.stepZ * index
        add('corridor', deck, x, z, 1, 1, { lane: true })
        what[x + cellsLong * z] = 2
      }
    }
  }
}

// Escape pods for everyone aboard, 30 people to a room, along the hull of every deck: one per district in turn until
// all have a seat
export function fillUp(ship) {
  const { people, districts, place, TYPES, alike, around, isWay, get, cellsWide, empty, add, pick, rooms, cell, cellAt,
    area } = ship
  let seats = Math.ceil(people * 1.5 / 30)
  for (const how of [{ must: true, hull: true, apart: 4 }, { must: true, hull: true }, { must: true }]) {
    for (let open = districts; seats > 0 && open.length;) {
      open = open.filter(district => seats > 0 && place(ROOMS.pods, district, how) && seats--)
    }
  }
  for (const district of districts) {
    for (const type of TYPES) {
      if (type.every && type.but !== district.zone) {
        for (let index = Math.max(1, Math.round(district.cells / type.every)); index > 0; index--) {
          place(type, district, { must: true, apart: 4 }) || index === 1 && place(type, district, { must: true })
        }
      }
    }
    const fill = TYPES.filter(type => type.fill && type.zone === district.zone)
    const more = type => !type.most || alike(type).length < Math.max(1, people / type.most)
    const bag = () => fill.filter(more).flatMap(type => Array(type.fill).fill(type))
    const touches = (x, z, width, depth) => {
      let yes = false
      around(x, z, width, depth, (nextX, nextZ) => {
        if (isWay(get(nextX, nextZ, district.deck))) yes = true
      })
      return yes
    }
    // What no corridor touches is first covered by rooms that reach from there to one, so that few have to lie behind
    // another
    for (let x = district.x0; x <= district.x1; x++) {
      for (let z = 0; z < cellsWide; z++) {
        if (get(x, z, district.deck) !== FREE || touches(x, z, 1, 1)) continue
        const can = []
        for (const type of fill.filter(more)) {
          for (const [width, depth] of [type.size, [type.size[1], type.size[0]]]) {
            for (let left = x - width + 1; left <= x; left++) {
              for (let index = z - depth + 1; index <= z; index++) {
                if (empty(left, index, width, depth, district.deck, district.x0, district.x1) &&
                  touches(left, index, width, depth))
                {
                  can.push([type.id, district.deck, left, index, width, depth])
                }
              }
            }
          }
        }
        if (can.length) add(...pick(can))
      }
    }
    for (let miss = 0, was = null; miss < 14;) {
      let type = pick(bag())
      if (type === was && !type.beds) type = pick(bag())
      if (place(type, district, { must: true })) {
        miss = 0
        was = type
      } else {
        miss++
      }
    }
    // What is left over goes to the rooms beside it, where a whole side can move out. So few corners end as closets
    const grow = () => {
      for (let on = true; on;) {
        on = false
        for (const room of rooms) {
          if (room.deck === district.deck && room.x >= district.x0 && room.x <= district.x1 && room.tall === 1 &&
            room.shaft === undefined &&
            room.type !== 'corridor' && !PRIVATE.includes(room.type))
          {
            for (const [u, v] of SIDES) {
              const x = u < 0 ? room.x - 1 : u > 0 ? room.x + room.width : room.x
              const z = v < 0 ? room.z - 1 : v > 0 ? room.z + room.depth : room.z
              const width = u ? 1 : room.width
              const depth = v ? 1 : room.depth
              if ((room.width + (u ? 1 : 0)) * (room.depth + (v ? 1 : 0)) > 12 ||
                Math.max(room.width + Math.abs(u), room.depth + Math.abs(v)) > 5 ||
                !empty(x, z, width, depth, district.deck, district.x0, district.x1))
              {
                continue
              }
              for (let cellX = x; cellX < x + width; cellX++) {
                for (let atZ = z; atZ < z + depth; atZ++) cell[cellAt(cellX, atZ, district.deck)] = room.id
              }
              room.x = Math.min(room.x, x)
              room.z = Math.min(room.z, z)
              room.width += Math.abs(u)
              room.depth += Math.abs(v)
              on = true
            }
          }
        }
      }
    }
    const bySize = [...fill].sort((a, b) => area(b) - area(a))
    const small = type => area(type) < 3 && district.zone !== 'living'
    for (const type of bySize) {
      if (!small(type)) {
        while (more(type) && place(type, district));
      }
    }
    grow()
    for (const type of bySize) {
      if (small(type)) {
        while (more(type) && place(type, district));
      }
    }
    grow()
    for (let x = district.x0; x <= district.x1; x++) {
      for (let z = 0; z < cellsWide; z++) {
        if (get(x, z, district.deck) === FREE) {
          let width = 1
          let depth = 1
          while (width < 3 && empty(x, z, width + 1, 1, district.deck, district.x0, district.x1)) width++
          if (width === 1) {
            while (depth < 3 && empty(x, z, 1, depth + 1, district.deck, district.x0, district.x1)) depth++
          }
          add('closet', district.deck, x, z, width, depth, { zone: district.zone })
        }
      }
    }
  }
}

// A small ship may have had no space left for something vital: then an ordinary room gives way
export function giveWay(ship) {
  const { TYPES, rooms, area } = ship
  for (const type of TYPES) {
    if (type.vital && !rooms.some(room => room.type === type.id)) {
      const could = rooms.filter(room =>
        ROOMS[room.type].fill && room.width * room.depth > 1 && room.parent === undefined &&
        !rooms.some(child => child.parent === room.id)
      )
      const worth = room =>
        (room.zone === type.zone ? 3 : 0) + Math.min(area(type), room.width * room.depth) -
        Math.max(0, room.width * room.depth - area(type))
      could.sort((a, b) => worth(b) - worth(a))
      if (could.length) {
        could[0].type = type.id
        could[0].zone = type.zone
      }
    }
  }
}

// Now that everything lies somewhere: no noise against a room where people sleep or think, no water over what must
// stay dry. Two rooms of a zone and of about the same size trade places
// where that helps. (Weighing it while they are placed was tried: the space is nearly full by then, and it gained
// nothing)
export function tradePlaces(ship) {
  const { around, get, own, cellAt, deckCount, rooms, cross } = ship
  const cellsAround = (room, visit) => {
    around(room.x, room.z, room.width, room.depth,
      (a, b) => visit(get(a, b, room.deck) === VOID ? -1 : get(a, b, room.deck), 0))
    for (let cellX = room.x; cellX < room.x + room.width; cellX++) {
      for (let atZ = room.z; atZ < room.z + room.depth; atZ++) {
        if (room.deck) visit(own(cellAt(cellX, atZ, room.deck - 1)), 1)
        if (room.deck + room.tall < deckCount) visit(own(cellAt(cellX, atZ, room.deck + room.tall)), 2)
      }
    }
  }
  const touching = new Map()
  const touch = room => {
    let neighbours = touching.get(room.id)
    if (!neighbours) {
      const touched = new Map()
      cellsAround(room, (other, how) => {
        if (other >= 0 && other !== room.id && rooms[other].type !== 'corridor') touched.set(other * 3 + how, 1)
      })
      touching.set(room.id, neighbours = [...touched.keys()].map(side => [rooms[Math.floor(side / 3)], side % 3]))
    }
    return neighbours
  }
  const hush = type => type.quiet || type.beds
  const harm = (one, other, how) =>
    (one.loud && hush(other) || other.loud && hush(one) ? how ? .7 : 1 : 0) +
    (how === 1 && one.uses?.includes('water') && other.dry || how === 2 && other.uses?.includes('water') && one.dry
      ? 1.5
      : 0)
  // which stretch of its deck: what every stretch must have stays in it
  const stretch = room => cross.findIndex(x => x > room.x)
  const bother = (room, type, skip) => {
    const kind = ROOMS[type]
    let sum = 0
    for (const [other, how] of touch(room)) {
      if (other !== skip) sum += harm(kind, ROOMS[other.type], how)
    }
    return sum
  }
  const free = rooms.filter(room => {
    const kind = ROOMS[room.type]
    return (kind.fill || kind.per || kind.every) && !kind.with && !kind.hull && !kind.front && !kind.level &&
      !kind.vital && !kind.likes &&
      !kind.tall && room.shaft === undefined && room.tall === 1 && room.parent === undefined &&
      room.width * room.depth > 1
  })
  {
    const kids = new Set(rooms.map(room => room.parent))
    for (let count = free.length; count--;) {
      if (kids.has(free[count].id)) free.splice(count, 1)
    }
  }
  for (let round = 0; round < 3; round++) {
    for (const room of free) {
      const now = bother(room, room.type)
      if (!now) continue
      let best = null
      let won = .5
      for (const skip of free) {
        if (skip.type !== room.type &&
          (skip.zone === room.zone || skip.deck === room.deck && stretch(skip) === stretch(room)) &&
          Math.abs(skip.width * skip.depth - room.width * room.depth) < 2 &&
          Math.min(skip.width, skip.depth) === Math.min(room.width, room.depth))
        {
          const gain = now + bother(skip, skip.type, room) - bother(room, skip.type, skip) -
            bother(skip, room.type, room)
          if (gain > won) {
            won = gain
            best = skip
          }
        }
      }
      if (best) [room.type, room.zone, best.type, best.zone] = [best.type, best.zone, room.type, room.zone]
    }
  }
}
