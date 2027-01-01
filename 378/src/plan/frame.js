// The bones of the ship: corridors, the tram, the shafts, and which district lies where.
// Steps of planShip() in planner.js, in the order they are called. `ship` is what the earlier ones have worked out
// (grid.js begins it); each takes what it needs and gives back what it adds.
import { FREE } from './cells.js'
import { ROOMS, ZONES } from './aboard.js'

// Corridors: two along the ship, one across at every border between districts, and great halls in the middle
// inner: how deep the rooms between a corridor and the great hall are
export function corridors(ship) {
  const { cellsWide, middle, cellsLong, deckCount, get, add, empty } = ship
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
  return { port, starboard, count, cross, hallDecks }
}

// Tram: on ships of 360 m or more a tunnel under the great halls, with a stop at every crossing
export function tramLine(ship) {
  const { lacks, cellsLong, hallDecks, middle, cross, isWay, get, empty, rooms, cell, cellAt, add, sweep } = ship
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
      const old = new Set(crossings.flatMap(x => [z, middle, middle + 1].map(row => get(x, row, deck))))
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
  return { tram }
}

// Shafts: lifts on the starboard side, stairs on the other, and a ladder between every two crossings. Each goes
// straight through all decks it reaches
export function shaftsOf(ship) {
  const { port, starboard, deckCount, empty, isWay, get, add, cross, count, cellsLong } = ship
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
  return { shafts }
}

// Districts: each stretch between two crossings, on each deck, gets a zone, near where that zone belongs
export function districtsOf(ship) {
  const { cross, cellsLong, deckCount, count, cellsWide, get, dice } = ship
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
  return { districts }
}
