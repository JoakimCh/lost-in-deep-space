// The plan of the whole ship: which room is where, how they connect, what the pipes are for and how wet it has become.
// Pure arithmetic, no drawing: the same options always give the same ship. World, map and signs only read what comes
// out of here.
// A cell is one 4 x 4 m square of one deck. x runs from the stern (0) to the bow, z across the ship, deck from the
// lowest up. A room of the plan is width along x and depth along z, like a room of the game (src/ship/sections.js);
// tall says how many decks.
// In order: hull, corridors, shafts, districts, rooms, doors, lines, damp, condition. The rooms themselves are listed
// in aboard.js.
// It follows the planner of the owner's project procedural-webgpu-voxel-engine (js/ship.js there).
import { Dice, numberFrom } from '../lib/chance.js'
import { rulesFor, mustSprinkle } from './rules.js'
import { safetyOf } from './safety.js'
import { wallsOf, sketch, allow, wayWindows } from './sketch.js'
import { streetsOf, besides } from './streets.js'
import { nestsOf } from './infest.js'
import { shopsFor, kiosksOf } from './kiosks.js'
import { trailsOf } from './trails.js'
import { ROOMS, ZONES, FEATURES, SOURCES } from './aboard.js'
import { wire, wearOut } from './power.js'
import { basinOf, drowned } from './basin.js'
import { serviceWalls, crawlways } from './crawl.js'
import { tunnels, tunnelDoors, lofts } from './air.js'

export const CELL = 4
export const DEFAULTS = { seed: 1, length: 120, width: 23, decks: 7, without: [], extra: [] }
// in cells; the width is odd, so that there is a middle row
export const LIMITS = { length: [60, 180], width: [15, 27], decks: [2, 9] }
// a cell outside the hull, and the open space above the floor of a tall room
export const OUT = -1
export const VOID = -2
// the four walls of a cell: 0 low x, 1 high x, 2 low z, 3 high z
export const sideOf = (a, b) => a < 0 ? 0 : a > 0 ? 1 : b < 0 ? 2 : 3
const FREE = -3
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// A door lies between cell x, z and the next one along x (axis 0) or z (axis 1). Kinds: arch (open), door, bulkhead
// (heavy, across a corridor),
// gallery (onto the walkway of a tall room) and hatch.
const SHAFTS = ['lift', 'stairs', 'ladder']
const PRIVATE = [...SHAFTS, 'tram', 'station', 'airlock', 'pods', 'duct', 'airwell']

// A is the top deck
export const deckLetter = (deck, decks) => String.fromCharCode(64 + decks - deck)

// "D 14 P2": deck D, 14 cells from the bow, port side, second row from the middle. S is starboard, C the middle.
export const codeAt = (plan, x, z, deck) => {
  const middle = (plan.cellsWide - 1) / 2
  return `${deckLetter(deck, plan.deckCount)} ${plan.cellsLong - x} ${
    z < middle ? 'P' + (middle - z) : z > middle ? 'S' + (z - middle) : 'C'
  }`
}

const codeOf = (plan, room) => {
  const middle = (plan.cellsWide - 1) / 2
  return codeAt(plan, room.x + room.width - 1, Math.min(Math.max(middle, room.z), room.z + room.depth - 1), room.deck)
}

const ramp = (low, high, value) => {
  value = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return value * value * (3 - 2 * value)
}

export function fit(options = {}) { // options as they can be built
  const chosen = { ...DEFAULTS }
  for (const key in options) {
    if (options[key] !== undefined) chosen[key] = options[key]
  }
  for (const key in LIMITS) {
    chosen[key] = Math.max(LIMITS[key][0], Math.min(LIMITS[key][1], Math.round(chosen[key]) || DEFAULTS[key]))
  }
  if (!(chosen.width & 1)) chosen.width++
  chosen.seed = Math.round(chosen.seed) || 1
  for (const list of ['without', 'extra']) {
    chosen[list] = Object.keys(FEATURES).filter(name =>
      !!FEATURES[name].extra === (list === 'extra') && chosen[list]?.includes(name)
    )
  }
  return chosen
}

// Two tall halls without walkways can wall in a few rooms on the deck above. It happens on one ship in some twenty:
// then it is laid out anew with other dice
export function planShip(options) {
  let plan
  for (let turn = 0; turn < 8; turn++) {
    if ((plan = layOut(options, turn))) return plan
  }
  return layOut(options, 0, true)
}

function layOut(wanted, turn, anyway) {
  const options = fit(wanted)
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
  const pick = a => a[Math.floor(dice() * a.length)]
  const middle = (cellsWide - 1) / 2
  const cellAt = (x, z, deck) => x + cellsLong * (z + cellsWide * deck)
  const inside = (x, z, deck) => x >= 0 && z >= 0 && deck >= 0 && x < cellsLong && z < cellsWide && deck < deckCount
  // the room of each cell; and which tall room a VOID belongs to
  const cell = new Int32Array(cellCount).fill(OUT)
  const above = new Int32Array(cellCount).fill(-1)
  const get = (x, z, deck) => inside(x, z, deck) ? cell[cellAt(x, z, deck)] : OUT
  const own = a => cell[a] === VOID ? above[a] : cell[a]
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

  // ---- corridors: two along the ship, one across at every border between districts, and great halls in the middle
  // inner: how deep the rooms between a corridor and the great hall are
  const inner = cellsWide >= 23 ? 3 : 2
  const port = middle - 2 - inner
  const starboard = middle + 2 + inner
  const count = Math.max(3, Math.round(cellsLong / 16))
  const cross = Array.from({ length: count - 1 }, (_, i) => Math.round((i + 1) * cellsLong / count))
  const hallDecks = deckCount > 2 ? [1, deckCount - 2] : [0, deckCount - 1]
  const hall = [cross[Math.floor(count * .25)], cross[Math.min(count - 2, Math.ceil(count * .62))]]
  for (let deck = 0; deck < deckCount; deck++) {
    const isFree = (x, z) => get(x, z, deck) === FREE
    const wide = x => isFree(x, port) && isFree(x, starboard) && isFree(x, port - 1)
    let from = 0
    let to = cellsLong - 1
    while (from < cellsLong && !wide(from)) from++
    while (to > from && !wide(to)) to--
    from += 2
    to--
    for (let x = from; x <= to; x++) {
      for (const z of [port, starboard]) add('corridor', deck, x, z, 1, 1)
    }
    for (const x of cross) {
      if (x >= from && x <= to) {
        for (let z = port + 1; z < starboard; z++) add('corridor', deck, x, z, 1, 1)
      }
    }
    if (deck === hallDecks[0]) {
      for (let index = 0; index < cross.length - 1; index++) {
        if (cross[index] >= hall[0] && cross[index] < hall[1]) {
          const x = cross[index] + 1
          const width = cross[index + 1] - x
          let tall = 1
          while (deck + tall <= hallDecks[1] && empty(x, middle - 1, width, 3, deck + tall)) tall++
          add('atrium', deck, x, middle - 1, width, 3, { tall })
        }
      }
    }
  }
  // ---- tram: on ships of 360 m or more a tunnel under the great halls, with a stop at every crossing
  let tram = null
  // a platform of 5 x 2 cells at each crossing, and the tunnel beside it. The corridor from the other side ends at the
  // tunnel
  if (!lacks.has('tram') && cellsLong >= 90 && hallDecks[0] > 0) {
    const deck = hallDecks[0] - 1
    const z = middle - 1
    const crossings = cross.filter(x =>
      isWay(get(x, middle, deck)) && empty(x - 2, middle, 2, 2, deck) && empty(x + 1, middle, 2, 2, deck)
    )
    if (crossings.length > 2) {
      const old = new Set(crossings.flatMap(x => [z, middle, middle + 1].map(b => get(x, b, deck))))
      for (const id of old) {
        const room = rooms[id]
        cell[cellAt(room.x, room.z, deck)] = FREE
        room.gone = 1
      }
      const from = crossings[0] - 2
      const to = crossings.at(-1) + 2
      for (let x = from; x <= to; x++) {
        if (get(x, z, deck) !== FREE) {
          for (const crossing of cross) {
            if (crossing === x && get(crossing, z, deck) >= 0) {
              rooms[get(crossing, z, deck)].gone = 1
              cell[cellAt(crossing, z, deck)] = FREE
            }
          }
        }
      }
      add('tram', deck, from, z, to - from + 1, 1)
      for (const x of crossings) add('station', deck, x - 2, middle, 5, 2)
      tram = { deck, z, stops: crossings.map(x => ({ x })) }
      sweep()
    }
  }
  // ---- shafts: lifts on the starboard side, stairs on the other, and a ladder between every two crossings. Each goes
  // straight through all decks it reaches
  const shafts = []
  const shaft = (type, x, side) => {
    const [width, depth] = ROOMS[type].size
    const z = side < 0 ? port - depth : starboard + 1
    const decks = []
    for (let deck = 0; deck < deckCount; deck++) {
      if (empty(x, z, width, depth, deck) && isWay(get(x, side < 0 ? port : starboard, deck))) {
        if (decks.length && decks.at(-1) !== deck - 1) {
          if (decks.length > 1) break
          decks.length = 0
        }
        decks.push(deck)
      }
    }
    if (decks.length < 2) return false
    for (const deck of decks) add(type, deck, x, z, width, depth, { shaft: shafts.length })
    shafts.push({ type, x, z: side < 0 ? port - 1 : starboard + 1, from: decks[0], to: decks.at(-1), stuck: false,
      blocked: [] })
    return true
  }
  cross.forEach((x, index) => {
    shaft('lift', x, 1)
    if (!(index % 2) || cross.length < 4) shaft('stairs', x, -1)
  })
  for (let index = 0; index < count; index++) {
    const from = index ? cross[index - 1] : 0
    const to = cross[index] ?? cellsLong - 1
    const middleX = from + to >> 1
    const side = index & 1 ? -1 : 1
    for (const off of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      if (shaft('ladder', middleX + off, side)) break
    }
  }

  // ---- districts: each stretch between two crossings, on each deck, gets a zone, near where that zone belongs
  const edges = [-1, ...cross, cellsLong - 1]
  const districts = []
  for (let deck = 0; deck < deckCount; deck++) {
    for (let part = 0; part < count; part++) {
      let cells = 0
      for (let x = edges[part] + 1; x <= edges[part + 1]; x++) {
        for (let z = 0; z < cellsWide; z++) {
          if (get(x, z, deck) === FREE) cells++
        }
      }
      if (cells) {
        districts.push({ deck, part, x0: edges[part] + 1, x1: edges[part + 1], cells, zone: null })
      }
    }
  }
  const names = Object.keys(ZONES).filter(z => ZONES[z].share)
  const left = Object.fromEntries(
    names.map(name => [name, Math.max(1, Math.round(ZONES[name].share * districts.length))])
  )
  const give = (district, zone) => {
    district.zone = zone
    left[zone]--
  }
  const wishes = districts.flatMap(district =>
    names.map(zone => {
      const [atX, atY] = ZONES[zone].at
      return { district, zone,
        far:
          Math.hypot(((district.x0 + district.x1) / 2 / cellsLong - atX) * 1.25,
            district.deck / Math.max(1, deckCount - 1) - atY) + dice() * .14 }
    })
  ).sort((a, b) => a.far - b.far)
  // the engines are at the stern of every deck
  if (districts.length >= 12) {
    for (const district of districts) {
      if (district.part === 0) give(district, 'engineering')
    }
  }
  for (const zone of names) {
    if (!districts.some(district => district.zone === zone)) {
      const mine = wishes.filter(wish => wish.zone === zone && !wish.district.zone)
      const part = mine.find(part => part.district.cells >= Math.min(54, cellsWide * 3)) || mine[0]
      if (part) give(part.district, zone)
    }
  }
  for (const wish of wishes) {
    if (!wish.district.zone && left[wish.zone] > 0 && wish.far < .62) give(wish.district, wish.zone)
  }
  for (const wish of wishes) wish.district.zone ||= wish.zone

  // ---- the large air tunnels take the outermost row of a few districts, before anything else is placed there
  const trunks = lacks.has('tunnels')
    ? []
    : tunnels({ districts, empty, get, add, floor, cellsWide, deckCount, dice, FREE })

  // ---- rooms: what the ship cannot do without, then the big ones, each on the best free spot; then small ones until
  // nothing is left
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
  for (const type of TYPES.filter(type => (type.once || type.per)).sort((a, b) =>
    vital(b) - vital(a) || area(b) - area(a)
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

  // Side corridors: straight branches into blocks so deep that the rooms at the back could only be reached through
  // others.
  // Each goes where it opens up the most cells for the space it takes, until none is worth it.
  // They have slim walls and no crawlway. One that comes out in another corridor is worth more than a dead end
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
  // Escape pods for everyone aboard, 30 people to a room, along the hull of every deck: one per district in turn until
  // all have a seat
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
  // A small ship may have had no space left for something vital: then an ordinary room gives way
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
  // Now that everything lies somewhere: no noise against a room where people sleep or think, no water over what must
  // stay dry. Two rooms of a zone and of about the same size trade places
  // where that helps. (Weighing it while they are placed was tried: the space is nearly full by then, and it gained
  // nothing)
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
  // On every deck a room or two at the hull becomes an airlock, with the suits in it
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

  // which wall of a corridor has the crawlway behind it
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
    const plain = ways.filter(([, [[a, b, u, v]]]) => service[cellAt(a, b, nearRoom.deck)] !== sideOf(u - a, v - b))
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
        ? ways.map(([cell], i) => [Math.hypot(rooms[cell].x - last.x, rooms[cell].z - last.z), i]).sort((a, b) =>
          b[0] - a[0]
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
  // A tall room has a walkway round it on every deck above its floor, which opens to a corridor that passes there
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
  // In a tall room ladders lead from walkway to walkway and down to its floor, on a wall that is blank on both decks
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

  // ---- ranks: officers live near the bridge, with a view if there is one. Bunkrooms lie far from it, without a view
  const outer = room => {
    let count = 0
    for (let index = 0; index < room.tall; index++) {
      around(room.x, room.z, room.width, room.depth, (nextX, nextZ) => {
        if (get(nextX, nextZ, room.deck + index) === OUT) count++
      })
    }
    return count
  }
  const bridge = rooms.find(room => room.type === 'bridge') || rooms[0]
  const byBridge = type => {
    const far = room => Math.abs(bridge.x - room.x) + Math.abs(bridge.deck - room.deck) * 9
    return rooms.filter(room => room.type === type && !room.kind).sort((a, b) => far(a) - far(b))
  }
  const viewFirst = a => [...a.filter(outer), ...a.filter(room => !outer(room))]
  const single = byBridge('cabin')
  const family = byBridge('cabins')
  const part = (list, share) => list.slice(0, Math.ceil(list.length * share))
  for (const room of viewFirst(part(single, .3)).slice(0, Math.ceil(single.length * .15))) {
    room.type = 'officer'
  }
  for (const room of viewFirst(part(family, .12)).slice(0, Math.ceil(family.length * .05))) {
    room.type = 'senior'
  }
  for (const room of [...family].reverse().filter(room => room.type === 'cabins' && !outer(room)).slice(0,
    Math.floor(family.length * .15)))
  {
    room.type = 'bunks'
  }
  // What sort of store, laboratory or grow bay: the one whose like is farthest away, a deck counted as three cells, so
  // that no two neighbours are the same
  const sorts = new Map()
  for (const room of rooms) {
    const kinds = ROOMS[room.type].kinds
    if (!kinds) continue
    let best = -1
    for (const kind of kinds) {
      let far = 60
      for (const sort of sorts.get(kind) || []) {
        far = Math.min(far, Math.abs(sort.x - room.x) + Math.abs(sort.z - room.z) + Math.abs(sort.deck - room.deck) * 3)
      }
      far += dice() * 6
      if (far > best) {
        best = far
        room.kind = kind
      }
    }
    sorts.has(room.kind) ? sorts.get(room.kind).push(room) : sorts.set(room.kind, [room])
  }
  const kiosks = lacks.has('shops') ? [] : kiosksOf(rooms, people, CELL, luck('kiosks'))

  // ---- lines: air, water, coolant and power, each from its source to every room that needs it, along corridors, up
  // and down in shafts
  // (straight through the floor of a corridor only where a deck has no shaft).
  // So every pipe belongs to a way from a source to a user, and none stops in the middle of nowhere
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
  // ---- the rooms are asked. First the planner hangs up what the regulations want in the corridors; then every room
  // sketches itself, knowing its walls, and says what it needs and where it wants windows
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

  // ---- damp: from wet rooms and burst pipes. It passes doors easily, walls badly, and seeps down through the decks
  const damp = new Float32Array(cellCount)
  const leaks = []
  const level = lines.water.filter(up => Math.abs(up.cell - up.parent) < cellsLong * cellsWide)
  for (let index = lacks.has('leaks') ? 0 : Math.round(cellCount / 450); index > 0 && level.length; index--) {
    const cell = pick(level).cell
    const wet = .8 + .25 * dice()
    leaks.push(cell)
    damp[cell] = Math.max(damp[cell], wet)
  }
  const cellsOf = (room, visit) => {
    for (let z = room.z; z < room.z + room.depth; z++) {
      for (let x = room.x; x < room.x + room.width; x++) visit(cellAt(x, z, room.deck))
    }
  }
  for (const room of rooms) {
    if (ROOMS[room.type].damp) {
      const wet = ROOMS[room.type].damp * (.55 + .7 * dice())
      cellsOf(room, cellId => {
        damp[cellId] = Math.max(damp[cellId], wet)
      })
    }
  }
  for (const room of rooms) {
    if (drowned({ basin }, room))
      cellsOf(room, cellId => {
        damp[cellId] = 1
      })
  }
  const between = new Map(doors.map(door => [cellAt(door.x, door.z, door.deck) * 2 + door.axis, door.kind]))
  const pass = (from, to, axis) =>
    own(from) === own(to)
      ? .965
      : { arch: .86, door: .65, gallery: .8, bulkhead: .45, hatch: .4 }[between.get(Math.min(from, to) * 2 + axis)] ||
        .28
  for (let turn = 0, moved = true; moved && turn < 80; turn++) {
    moved = false
    for (let cur = 0; cur < cellCount; cur++) {
      const v = damp[cur]
      if (v < .05 || cell[cur] === OUT) continue
      const x = cur % cellsLong
      const z = Math.floor(cur / cellsLong) % cellsWide
      const deck = Math.floor(cur / cellsLong / cellsWide)
      const give = (cellId, share) => {
        if (cell[cellId] !== OUT && v * share > damp[cellId] + .002) {
          damp[cellId] = v * share
          moved = true
        }
      }
      if (x + 1 < cellsLong) give(cur + 1, pass(cur, cur + 1, 0))
      if (x) give(cur - 1, pass(cur, cur - 1, 0))
      if (z + 1 < cellsWide) give(cur + cellsLong, pass(cur, cur + cellsLong, 1))
      if (z) give(cur - cellsLong, pass(cur, cur - cellsLong, 1))
      if (deck) give(cur - cellsLong * cellsWide, cell[cur] === VOID ? .9 : .6)
      if (deck + 1 < deckCount) give(cur + cellsLong * cellsWide, .15)
    }
  }

  // ---- condition: follows from damp, daylight and what the room is made of
  const burnt = new Set()
  const hot = rooms.filter(room => ROOMS[room.type].fire)
  if (options.extra.includes('fires')) {
    for (let index = Math.max(1, Math.round(hot.length * .22)); index > 0; index--) {
      burnt.add(pick(hot).id)
    }
  }
  for (const room of rooms) {
    const kind = ROOMS[room.type]
    let sum = 0
    cellsOf(room, cellId => {
      sum += damp[cellId]
    })
    const wet = room.damp = sum / (room.width * room.depth)
    room.windows = room.shaft === undefined ? outer(room) : 0
    room.light = Math.max(kind.light || 0, room.windows ? .75 : .12)
    room.growth = ramp(.3, .75, wet) * room.light
    room.mould = ramp(.35, .8, wet) * (1 - room.light)
    room.rust = ramp(.15, .6, wet)
    room.rot = kind.wood ? ramp(.12, .55, wet) : 0
    room.state = burnt.has(room.id) && wet < .75
      ? 'burnt'
      : wet > .78
      ? 'flooded'
      : room.growth > .35
      ? 'overgrown'
      : room.rot > .4
      ? 'rotten'
      : room.mould > .4
      ? 'mouldy'
      : wet > .3
      ? 'rusted'
      : wet > .12
      ? 'worn'
      : 'dusty'
    // whose colours it wears
    room.section = room.zone !== 'transit'
      ? room.zone
      : districts.find(district => district.deck === room.deck && room.x >= district.x0 && room.x <= district.x1)
        ?.zone || 'transit'
  }
  const plan = { basin, options, cellsLong, cellsWide, deckCount, seed: options.seed, cell, above, rooms, doors, shafts,
    ladders, districts, lines, ends, safety, leaks, damp, power, tram, kiosks, service, trunks, floor, cross,
    at: cellAt, get, own: (x, z, deck) => inside(x, z, deck) ? own(cellAt(x, z, deck)) : OUT }
  plan.people = rooms.reduce((sum, room) => sum + (ROOMS[room.type].beds || 0), 0)
  plan.sleepers = rooms.reduce(
    (sum, room) => sum + Math.round((ROOMS[room.type].sleepers || 0) * room.width * room.depth * room.tall / 2),
    0
  )
  for (const room of rooms) room.code = codeOf(plan, room)
  wearOut(plan, dice, !lacks.has('faults'))
  if (tram) {
    tram.stops.forEach((stop, index) => {
      stop.name = `T${index + 1} ${
        districts.find(district => district.deck === tram.deck + 1 && stop.x >= district.x0 && stop.x <= district.x1)
          .zone
      }`
    })
  }
  // Some lifts are stuck and some stairs buried. If a room could then not be reached without a lift, the rubble is
  // taken away again
  const lot = luck('lifts')
  const climb = () => walk((a, b) => a.type === 'lift' && b.type === 'lift').size
  for (const shaft of shafts) {
    if (shaft.type === 'stairs' && lacks.has('stairs')) {
      for (let deck = shaft.from; deck <= shaft.to; deck++) {
        rooms[get(shaft.x, shaft.z, deck)].kind = 'ladder well'
      }
    } else if (shaft.type === 'stairs' && !lacks.has('broken')) {
      for (let deck = shaft.from; deck < shaft.to; deck++) {
        if (lot() < .3) shaft.blocked.push(deck)
      }
    } else if (shaft.type === 'lift' && !lacks.has('broken')) shaft.stuck = lot() < .35
    // where it stands, in decks: a stuck one hangs in between
    if (shaft.type === 'lift') {
      shaft.car = shaft.stuck
        ? shaft.from + Math.floor(lot() * (shaft.to - shaft.from)) + .35 + .3 * lot()
        : shaft.from + Math.floor(lot() * (shaft.to - shaft.from + 1))
    }
  }
  plan.climbable = climb()
  if (plan.climbable < rooms.length) {
    for (const shaft of shafts) shaft.blocked = []
    plan.climbable = climb()
  }
  plan.crawl = crawlways(plan, luck('crawlways'))
  plan.air = lofts(plan, luck('air'))
  plan.doorAt = early.doorAt
  plan.hungAt = early.hungAt
  plan.streets = streetsOf(plan, luck('streets'))
  plan.windows = [...rooms.flatMap(room => room.asks.windows || []), ...wayWindows(plan, OUT)]
  plan.panes = allow(plan, rooms.flatMap(room => room.asks.panes || []))
  besides(plan)
  plan.nests = nestsOf(plan)
  plan.trails = trailsOf(plan)
  delete plan.doorAt
  delete plan.hungAt
  for (const room of rooms) {
    delete room.asks.windows
    delete room.asks.panes
  }
  plan.reached = walk().size
  return plan
}
