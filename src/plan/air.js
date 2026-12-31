// The air tunnels one can get into. Large ones to walk in run along the hull, two or three decks of them above each
// other, joined by ladders and with
// big fans across them. Small ones to crawl in lie between the decks, above the ceiling of the corridors, where many
// rooms share one duct.
// Everything smaller is only a line in the plan (see `lines` in planner.js) and a pipe under the ceiling.
import { FREE } from './cells.js'

const CRAWL = 10 // so many rooms must hang on a duct before it is large enough to crawl in

// Takes the outermost row of cells in a few districts. Returns [{ x0, x1, z, deck, decks, inward, parts, wells }];
// parts are the rooms, stern to bow, for each deck
export function tunnels({ districts, empty, get, add, floor, deckCount, cellsWide, dice }) {
  const out = []
  const LIKES = { life: 4, engineering: 3, cargo: 3, medical: 1, command: 0, living: 0 }
  const spots = []
  for (const district of districts) {
    for (const inward of [1, -1]) {
      for (const decks of [3, 2]) {
        if (district.deck + decks > deckCount) continue
        const x0 = district.x0 + 1
        const x1 = district.x1 - 2
        let z = inward > 0 ? 0 : cellsWide - 1
        while (z >= 0 && z < cellsWide && !empty(x0, z, x1 - x0 + 1, 1, district.deck)) z += inward
        if (x1 - x0 < 8 || inward > 0 && z > 3 || inward < 0 && z < cellsWide - 4) continue
        let ok = true
        for (let index = 0; index < decks; index++) {
          if (!empty(x0, z, x1 - x0 + 1, 3, district.deck + index) &&
            !empty(x0, z - 2, x1 - x0 + 1, 3, district.deck + index))
          {
            ok = false
          }
          for (let x = x0; x <= x1; x++) {
            if (get(x, z - inward, district.deck + index) === FREE) ok = false
          }
        }
        if (ok) {
          spots.push({ x0, x1, z, deck: district.deck, decks, inward,
            score: LIKES[district.zone] + decks + dice() * 2 })
        }
      }
    }
  }
  spots.sort((a, b) => b.score - a.score)
  for (let left = Math.floor(floor / 3500); left > 0 && spots.length;) {
    const spot = spots.shift()
    if (out.some(other =>
      Math.abs(other.x0 - spot.x0) < 20 && other.deck < spot.deck + spot.decks && spot.deck < other.deck + other.decks
    )) {
      continue
    }
    spot.parts = []
    spot.wells = []
    for (let step = 0; step < spot.decks; step++) {
      // the way up and the way down are at different ends
      const well = side => side & 1 ? spot.x0 + 1 : spot.x1 - 1
      const at = new Set()
      if (step < spot.decks - 1) {
        at.add(well(step))
        spot.wells.push({ x: well(step), z: spot.z, deck: spot.deck + step })
      }
      if (step) at.add(well(step - 1))
      const row = []
      const cut = [...at].sort((a, b) => a - b)
      let x = spot.x0
      const duct = to => {
        while (x <= to) {
          const count = to - x + 1
          const way = count > 5 ? count > 7 ? 4 : 3 : count
          row.push(add('duct', spot.deck + step, x, spot.z, way, 1))
          x += way
        }
      }
      for (const index of cut) {
        duct(index - 1)
        row.push(add('airwell', spot.deck + step, index, spot.z, 1, 1))
        x = index + 1
      }
      duct(spot.x1)
      spot.parts.push(row)
      const long = row.filter(room => room.width >= 3)
      const z = spot.inward > 0 ? spot.z + 1 : spot.z - 2
      const room = long[Math.floor(dice() * long.length)]
      if (room && empty(room.x, z, 3, 2, spot.deck + step)) {
        add('fanroom', spot.deck + step, room.x, z, 3, 2, { trunk: out.length })
      }
    }
    out.push(spot)
    left--
  }
  return out
}

// Doors of the large tunnels: a fan across every second joint, one into the fan room, and hatches from an ordinary room
// or two
export function tunnelDoors({ trunks, rooms, near, join, has, dice, PRIVATE }) {
  const pick = list => list[Math.floor(dice() * list.length)]
  for (const trunk of trunks) {
    for (const row of trunk.parts) {
      let fans = 0
      row.forEach((room, index) => {
        const next = row[index + 1]
        if (next) {
          join(room.id, next.id, room.deck, near[room.id].get(next.id)[0],
            room.type === 'duct' && next.type === 'duct' && fans++ % 2 === 0 ? 'fan' : 'duct')
        }
      })
      const beside = new Map()
      for (const room of row) {
        if (room.type === 'duct') {
          for (const [roomId, way] of near[room.id]) {
            if (!row.includes(rooms[roomId])) beside.set(roomId, [room.id, way])
          }
        }
      }
      for (const [roomId, [id, way]] of beside) {
        if (rooms[roomId].type === 'fanroom') join(id, roomId, row[0].deck, way[way.length >> 1], 'fan')
      }
      const can = [...beside].filter(([roomId]) => {
        const room = rooms[roomId]
        return room.tall === 1 && !PRIVATE.includes(room.type) &&
          !['fanroom', 'corridor', 'freezer'].includes(room.type)
      })
      for (let index = 0; index < 2 && can.length; index++) {
        const [roomId, [id, way]] = can.splice(Math.floor(dice() * can.length), 1)[0]
        if (!has(id, roomId)) join(id, roomId, row[0].deck, pick(way), 'vent')
      }
    }
  }
}

// The small ones between the decks. used: for each cell of a corridor which sides the duct goes on to (bit 0 low x, 1
// high x, 2 low z, 3 high z).
// fans: where a plant room opens into it. grilles: where one can drop out into the corridor below
export function lofts(plan, dice) {
  const { cellsLong, cellsWide, deckCount, rooms, cell, lines, at, get } = plan
  const used = new Uint8Array(cellsLong * cellsWide * deckCount)
  const hall = innerCell => rooms[cell[innerCell]]?.type === 'corridor'
  const side = (from, to) => to - from === -1 ? 0 : to - from === 1 ? 1 : to < from ? 2 : 3
  const steps = [-1, 1, -cellsLong, cellsLong]
  for (const up of lines.air) {
    if (up.count >= CRAWL && Math.abs(up.cell - up.parent) <= cellsLong && hall(up.cell) && hall(up.parent)) {
      used[up.cell] |= 1 << side(up.cell, up.parent)
      used[up.parent] |= 1 << side(up.parent, up.cell)
    }
  }
  const fans = []
  const grilles = []
  const seen = new Set()
  for (let cell = 0; cell < used.length; cell++) {
    if (used[cell] && !seen.has(cell)) {
      const part = [cell]
      const doors = []
      seen.add(cell)
      for (const step of part) {
        for (let index = 0; index < 4; index++) {
          if (used[step] >> index & 1 && !seen.has(step + steps[index])) {
            seen.add(step + steps[index])
            part.push(step + steps[index])
          }
        }
      }
      const homes = new Set()
      for (const cell of part) {
        const x = cell % cellsLong
        const z = Math.floor(cell / cellsLong) % cellsWide
        const deck = Math.floor(cell / cellsLong / cellsWide)
        ;[[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([u, v], index) => {
          const roomId = get(x + u, z + v, deck)
          const room = rooms[roomId]
          if (room && (room.type === 'plant' || room.type === 'airplant' || room.type === 'fanroom') &&
            !homes.has(roomId))
          {
            homes.add(roomId)
            doors.push({ cell, x, z, deck, side: index, room: roomId, dead: dice() < .3 })
          }
        })
      }
      // nobody could get in
      if (!doors.length || part.length < 4) {
        for (const cell of part) used[cell] = 0
        continue
      }
      fans.push(...doors)
      const dist = new Map()
      const queue = doors.map(door => {
        dist.set(door.cell, 0)
        return door.cell
      })
      for (const cell of queue) {
        const ends = [0, 1, 2, 3].filter(way => used[cell] >> way & 1).length
        const distance = dist.get(cell)
        if (distance >= 6 || ends === 1 && distance > 1) {
          grilles.push({ cell, x: cell % cellsLong, z: Math.floor(cell / cellsLong) % cellsWide,
            deck: Math.floor(cell / cellsLong / cellsWide),
            state: dice() < .15 ? 'fallen' : dice() < .2 ? 'screwed' : 'loose' })
          dist.set(cell, 0)
        }
        for (let index = 0; index < 4; index++) {
          const key = cell + steps[index]
          if (used[cell] >> index & 1 && !dist.has(key)) {
            dist.set(key, dist.get(cell) + 1)
            queue.push(key)
          }
        }
      }
    }
  }
  fans.forEach((fan, index) => {
    fan.name = 'V' + (index + 1)
  })
  grilles.forEach((grille, index) => {
    grille.name = 'G' + (index + 1)
  })
  return { used, fans, grilles }
}
