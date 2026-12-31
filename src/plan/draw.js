// Paints one deck of the plan. The map page uses it, and the map and minimap in the game will too, so that no map can
// show another ship than the one he
// walks through. Units are metres: the caller scales and turns the canvas. Nothing here knows about screens or fingers.
import { TRAILS, sidesOf } from './trails.js'
import { ROOMS, ZONES } from './aboard.js'
import { CELL, OUT, VOID } from './planner.js'
import { DEEP, SLIM, LANE, NEXT } from './crawl.js'

export const INK = {
  way: '#5b6f69',
  wall: '#17120e',
  window: '#8fd3ea',
  pane: '#b9d8c4',
  fire: '#e2382a',
  sprinkler: '#a9c4d6',
  door: '#f3ede2',
  bulkhead: '#f08347',
  hatch: '#e86aa6',
  gallery: '#7fe0f5',
  climb: '#f3ede2',
  broken: '#ff5a3c',
  crawl: '#e0803f',
  across: 'rgba(224,128,63,.55)',
  robot: '#4fb3e0',
  crew: '#ffffff',
  bay: '#8ff0a4',
  kiosk: '#f2c53d',
  air: '#cfe3dc',
  loft: 'rgba(207,227,220,.8)',
  fan: '#f2c53d',
  vent: '#e86aa6',
  duct: '#cfe3dc'
}

const WAYS = new Set(['corridor', 'atrium', 'station', 'tram'])
const AIR = new Set(['duct', 'airwell'])
export const roomColour = room => WAYS.has(room.type) ? INK.way : AIR.has(room.type) ? INK.air : ZONES[room.zone].colour
const tables = new WeakMap()

const doorsOf = plan => {
  let table = tables.get(plan)
  if (!table) {
    tables.set(plan, table = new Map(
      [...plan.panes.map(pane => [pane, 'pane']), ...plan.doors.map(door => [door, door.kind])].map((
        [item, kind]
      ) => [plan.at(item.x, item.z, item.deck) * 2 + item.axis, kind])
    ) /* doors, and the windows between a room and a corridor */)
  }
  return table
}

// the windows in the hull (windows.js)
const glass = new WeakMap()

const panesOf = plan => {
  let table = glass.get(plan)
  if (!table) {
    glass.set(plan, table = new Map(plan.windows.flatMap(window =>
      Array.from({ length: window.cells }, (_, i) => {
        const margin = (window.cells * CELL - window.across) / 2
        return [
          plan.at(window.x + (window.side > 1 ? i : 0), window.z + (window.side > 1 ? 0 : i), window.deck) * 4 +
          window.side,
          [
            Math.max(0, margin - i * CELL),
            Math.min(CELL, margin + window.across - i * CELL)
          ]
        ]
      })
    )))
  }
  return table
}

// area: [x0, z0, x1, z1] in cells. fill(room, cell): its colour. know(room): 0 he knows nothing of it, 1 its outline
// only, 2 all of it
export function paintDeck(pen, plan, deck,
  { area = [0, 0, plan.cellsLong, plan.cellsWide], fill = roomColour, know = () => 2 } = {})
{
  const doors = doorsOf(plan)
  const panes = panesOf(plan)
  const box = (x, z, wide, deep, colour) => {
    pen.fillStyle = colour
    pen.fillRect(x, z, wide, deep)
  }
  const [x0, z0, x1, z1] = [Math.max(0, area[0]), Math.max(0, area[1]), Math.min(plan.cellsLong, area[2]),
    Math.min(plan.cellsWide, area[3])]
  const each = draw => {
    for (let z = z0; z < z1; z++) {
      for (let x = x0; x < x1; x++) {
        const cell = plan.own(x, z, deck)
        if (cell >= 0 && know(plan.rooms[cell])) draw(x, z, plan.rooms[cell], plan.at(x, z, deck))
      }
    }
  }
  each((x, z, room, cell) => {
    box(x * CELL, z * CELL, CELL + .15, CELL + .15, know(room) > 1 ? fill(room, cell) : '#24312f')
    // open down to the deck below
    if (plan.cell[cell] === VOID) box(x * CELL, z * CELL, CELL, CELL, 'rgba(12,16,15,.55)')
  })
  // the thick wall of a corridor, open where a door or another corridor is
  const thick = (x, z, side, deep) => {
    const u = NEXT[side][0]
    const door = doors.get(plan.at(x - (side === 0), z - (side === 2), deck) * 2 + (side >> 1))
    const half = door === 'arch' ? (CELL - DEEP) / 2 : door && door !== 'pane' ? .75 : 0
    const left = x * CELL
    const top = z * CELL
    const offset = side & 1 ? CELL - deep : 0
    for (const [from, to] of half ? [[0, CELL / 2 - half], [CELL / 2 + half, CELL]] : [[0, CELL]]) {
      u
        ? box(left + offset, top + from, deep, to - from, INK.wall)
        : box(left + from, top + offset, to - from, deep, INK.wall)
    }
  }
  each((x, z, room, cell) => {
    if (plan.service[cell] >= 0) {
      thick(x, z, plan.service[cell], DEEP)
    } else if (room.lane) {
      NEXT.forEach(([u, v], index) => {
        if (plan.rooms[plan.own(x + u, z + v, deck)]?.type !== 'corridor') thick(x, z, index, SLIM)
      })
    }
  })
  each((x, z, room, cell) =>
    NEXT.forEach(([u, v], index) => {
      // a wall between two known rooms is drawn once
      const cell = plan.own(x + u, z + v, deck)
      if (cell === room.id || cell >= 0 && index & 1 && know(plan.rooms[cell])) return
      const metresX = x * CELL + (index === 1 ? CELL : 0)
      const metresZ = z * CELL + (index === 3 ? CELL : 0)
      const line = (from, to, wide, colour) =>
        u
          ? box(metresX - wide / 2, metresZ + from, wide, to - from, colour)
          : box(metresX + from, metresZ - wide / 2, to - from, wide, colour)
      const door = cell >= 0 ? doors.get(plan.at(x - (index === 0), z - (index === 2), deck) * 2 + (index >> 1)) : null
      // a corridor that goes on
      if (door === 'arch' && WAYS.has(room.type) && WAYS.has(plan.rooms[cell].type)) return
      line(-.2, CELL + .2, .4, INK.wall)
      if (cell === OUT && panes.has(plan.at(x, z, deck) * 4 + index)) {
        line(...panes.get(plan.at(x, z, deck) * 4 + index), .55, INK.window)
      }
      if (!door) return
      if (door === 'arch' || door === 'gallery') {
        line(.6, CELL - .6, .5, door === 'gallery' ? INK.gallery : INK.way)
      } else if (door === 'pane') {
        line(CELL / 2 - 1.25, CELL / 2 + 1.25, .45, INK.pane)
      } else {
        line(CELL / 2 - .7, CELL / 2 + .7, .75, INK[door])
      }
    })
  )
  each((x, z, room) => { // lifts, stairs and ladders
    const shaft = room.shaft === undefined ? null : plan.shafts[room.shaft]
    if (!shaft || know(room) < 2 || x !== room.x || z !== room.z) return
    const metresX = (room.x + room.width / 2) * CELL
    const deep = (room.z + room.height / 2) * CELL
    pen.fillStyle = INK.climb
    if (shaft.type === 'lift') {
      box(metresX - 1.6, deep - 1.6, 3.2, 3.2, INK.wall)
      if (Math.abs(shaft.car - deck) < .5) {
        box(metresX - 1.2, deep - 1.2, 2.4, 2.4, shaft.stuck ? INK.broken : INK.climb)
      }
    } else {
      for (let rung = 0, long = shaft.type === 'stairs' ? 5 : 1.6; rung <= 5; rung++) {
        box(metresX - .6, deep - long / 2 + long * rung / 5 - .12, 1.2, .24, INK.climb)
      }
    }
    if (shaft.stuck || shaft.blocked.includes(deck) || shaft.blocked.includes(deck - 1)) {
      pen.strokeStyle = INK.broken
      pen.lineWidth = .6
      pen.beginPath()
      pen.moveTo(metresX - 1.5, deep - 1.5)
      pen.lineTo(metresX + 1.5, deep + 1.5)
      pen.moveTo(metresX + 1.5, deep - 1.5)
      pen.lineTo(metresX - 1.5, deep + 1.5)
      pen.stroke()
    }
  })
  each((x, z, room) => {
    if (room.type === 'airwell') {
      for (let rung = -2; rung <= 2; rung++) {
        box((x + .5) * CELL - .6, (z + .5) * CELL + rung * .5 - .1, 1.2, .2, INK.wall)
      }
    }
  })
  for (const ladder of plan.ladders) {
    if ((ladder.deck === deck || ladder.deck === deck - 1) && know(plan.rooms[ladder.room]) > 1) {
      const [u, v] = NEXT[ladder.wall]
      const metresX = (ladder.x + .5 + u * .36) * CELL
      const deep = (ladder.z + .5 + v * .36) * CELL
      for (let rung = -2; rung <= 2; rung++) {
        u
          ? box(metresX - .4, deep + rung * .35 - .08, .8, .16, INK.climb)
          : box(metresX + rung * .35 - .08, deep - .4, .16, .8, INK.climb)
      }
    }
  }
}

// What is behind the walls: where the robots go, and their hatches
const lane = (plan, cell) => {
  const wall = plan.service[cell]
  const middle = (LANE[0] + LANE[1]) / 2
  const [u, v] = NEXT[wall]
  const x = cell % plan.cellsLong * CELL
  const z = Math.floor(cell / plan.cellsLong) % plan.cellsWide * CELL
  return [u ? x + (wall & 1 ? CELL - middle : middle) : x + CELL / 2,
    v ? z + (wall & 1 ? CELL - middle : middle) : z + CELL / 2]
}

export function paintCrawl(pen, plan, deck) {
  const perDeck = plan.cellsLong * plan.cellsWide
  const onDeck = cell => Math.floor(cell / perDeck) === deck
  pen.lineCap = 'butt'
  pen.lineWidth = LANE[1] - LANE[0]
  for (const { from, to, across } of plan.crawl.runs) {
    if (onDeck(from)) {
      const points = lane(plan, from)
      const beside = lane(plan, to)
      pen.strokeStyle = across ? INK.across : INK.crawl
      pen.beginPath()
      pen.moveTo(...points)
      if (across) {
        const turn = plan.service[from] >> 1 ? [beside[0], points[1]] : [points[0], beside[1]]
        pen.lineTo(...turn)
      }
      pen.lineTo(...beside)
      pen.stroke()
    }
  }
  for (let cell = deck * perDeck; cell < (deck + 1) * perDeck; cell++) {
    if (plan.crawl.used[cell] && plan.crawl.over(cell)) {
      const [x, z] = lane(plan, cell)
      const wall = plan.service[cell]
      pen.fillStyle = INK.way
      pen.fillRect(x - (wall < 2 ? .4 : .75), z - (wall < 2 ? .75 : .4), wall < 2 ? .8 : 1.5, wall < 2 ? 1.5 : .8)
      pen.fillStyle = INK.across
      pen.fillRect(x - (wall < 2 ? .4 : .75), z - (wall < 2 ? .75 : .4), wall < 2 ? .8 : 1.5, wall < 2 ? 1.5 : .8)
    }
  }
  for (const hatch of plan.crawl.hatches) {
    if (hatch.deck === deck) {
      const [u, v] = NEXT[hatch.side]
      const other = hatch.out ? CELL / 2 - DEEP : CELL / 2
      const metresX = (hatch.x + .5) * CELL + u * other
      const metresZ = (hatch.z + .5) * CELL + v * other
      const size = hatch.kind === 'robot' ? .5 : .75
      pen.fillStyle = INK.wall
      pen.fillRect(metresX - size - .2, metresZ - size - .2, 2 * size + .4, 2 * size + .4)
      pen.fillStyle = hatch.state === 'jammed' ? INK.broken : INK[hatch.kind]
      pen.fillRect(metresX - size, metresZ - size, 2 * size, 2 * size)
    }
  }
}

// The small air tunnels above the ceiling of this deck, their fans, and the grilles one can drop out of
export function paintLofts(pen, plan, deck) {
  const perDeck = plan.cellsLong * plan.cellsWide
  const { used, fans, grilles } = plan.air
  const mark = (x, z, size, fillStyle) => {
    pen.fillStyle = INK.wall
    pen.fillRect(x - size - .2, z - size - .2, 2 * size + .4, 2 * size + .4)
    pen.fillStyle = fillStyle
    pen.fillRect(x - size, z - size, 2 * size, 2 * size)
  }
  pen.lineCap = 'round'
  pen.lineWidth = 1.2
  pen.strokeStyle = INK.loft
  pen.beginPath()
  for (let step = deck * perDeck; step < (deck + 1) * perDeck; step++) {
    if (used[step]) {
      const metresX = (step % plan.cellsLong + .5) * CELL
      const metresZ = (Math.floor(step / plan.cellsLong) % plan.cellsWide + .5) * CELL
      NEXT.forEach(([u, v], index) => {
        if (used[step] >> index & 1) {
          pen.moveTo(metresX, metresZ)
          pen.lineTo(metresX + u * CELL / 2, metresZ + v * CELL / 2)
        }
      })
    }
  }
  pen.stroke()
  for (const fan of fans) {
    if (fan.deck === deck) {
      const [u, v] = NEXT[fan.side]
      const metresX = (fan.x + .5) * CELL
      const metresZ = (fan.z + .5) * CELL
      pen.beginPath()
      pen.moveTo(metresX, metresZ)
      pen.lineTo(metresX + u * CELL, metresZ + v * CELL)
      pen.stroke()
      mark(metresX + u * CELL / 2, metresZ + v * CELL / 2, .75, fan.dead ? INK.broken : INK.fan)
    }
  }
  for (const grille of grilles) {
    if (grille.deck === deck) {
      mark((grille.x + .5) * CELL, (grille.z + .5) * CELL, .6, grille.state === 'screwed' ? INK.broken : INK.vent)
    }
  }
}

export const nameOf = room => room.kind || ROOMS[room.type].name

// What hangs in the corridors against fire: a square for a hose, a triangle for an extinguisher. A drop in the corner
// of every room that has sprinklers: where they hang is the room's own affair
// the coloured lines on the floor of the medical decks, drawn wider than they are, and a dot for each board
export function paintTrails(pen, plan, deck) {
  for (const [cell, bits] of plan.trails.cells) {
    if (Math.floor(cell / plan.cellsLong / plan.cellsWide) !== deck) continue
    const metresX = cell % plan.cellsLong * CELL
    const metresZ = Math.floor(cell / plan.cellsLong) % plan.cellsWide * CELL
    const way = .32
    TRAILS.forEach(({ ink }, index) => {
      const sides = sidesOf(bits, index)
      const offset = 2 + (index - (TRAILS.length - 1) / 2) * .42
      pen.fillStyle = ink
      if (sides & 1) pen.fillRect(metresX, metresZ + offset - way / 2, offset, way)
      if (sides & 2) pen.fillRect(metresX + offset, metresZ + offset - way / 2, CELL - offset, way)
      if (sides & 4) pen.fillRect(metresX + offset - way / 2, metresZ, way, offset)
      if (sides & 8) pen.fillRect(metresX + offset - way / 2, metresZ + offset, way, CELL - offset)
    })
  }
  for (const board of plan.trails.boards) {
    if (board.deck === deck) {
      pen.fillStyle = '#fff'
      pen.fillRect(board.x * CELL + [.1, CELL - .7, CELL / 2 - .7, CELL / 2 - .7][board.side],
        board.z * CELL + [CELL / 2 - .7, CELL / 2 - .7, .1, CELL - .7][board.side], board.side < 2 ? .6 : 1.4,
        board.side < 2 ? 1.4 : .6)
    }
  }
}

export function paintSafety(pen, plan, deck) {
  pen.fillStyle = INK.fire
  pen.strokeStyle = INK.sprinkler
  pen.lineWidth = .16
  for (const item of plan.safety) {
    if (item.deck === deck) {
      const [u, v] = NEXT[item.side]
      const metresX = (item.x + .5 + u * .36) * CELL
      const metresZ = (item.z + .5 + v * .36) * CELL
      if (item.kind === 'hose') {
        pen.fillRect(metresX - .6, metresZ - .6, 1.2, 1.2)
      } else {
        pen.beginPath()
        pen.moveTo(metresX, metresZ - .75)
        pen.lineTo(metresX + .65, metresZ + .5)
        pen.lineTo(metresX - .65, metresZ + .5)
        pen.fill()
      }
    }
  }
  for (const room of plan.rooms) {
    if (room.deck === deck && room.asks.sprinkler) {
      const metresX = (room.x + room.width) * CELL - .95
      const metresZ = room.z * CELL + .95
      pen.beginPath()
      pen.moveTo(metresX, metresZ - .5)
      pen.quadraticCurveTo(metresX + .7, metresZ + .5, metresX, metresZ + .5)
      pen.quadraticCurveTo(metresX - .7, metresZ + .5, metresX, metresZ - .5)
      pen.stroke()
    }
  }
}
