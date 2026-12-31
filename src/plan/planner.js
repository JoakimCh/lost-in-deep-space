// The plan of the whole ship: which room is where, how they connect, what the pipes are for and how wet it has become.
// Pure arithmetic, no drawing: the same options always give the same ship. World, map and signs only read what comes
// out of here.
// A cell is one 4 x 4 m square of one deck. x runs from the stern (0) to the bow, z across the ship, deck from the
// lowest up. A room of the plan is width along x and depth along z, like a room of the game (src/ship/sections.js);
// tall says how many decks.
// The steps are in files of their own: grid.js (the hull), frame.js (corridors, tram, shafts, districts), placing.js
// (rooms), ways.js (doors and ladders), ranks.js, lines.js (pipes and power), wear.js (damp and decay). The rooms
// themselves are listed in aboard.js.
// It follows the planner of the owner's project procedural-webgpu-voxel-engine (js/ship.js there).
import { allow, wayWindows } from './sketch.js'
import { streetsOf, besides } from './streets.js'
import { nestsOf } from './infest.js'
import { trailsOf } from './trails.js'
import { ROOMS, FEATURES } from './aboard.js'
import { wearOut } from './power.js'
import { crawlways } from './crawl.js'
import { tunnels, lofts } from './air.js'
import { corridors, tramLine, shaftsOf, districtsOf } from './frame.js'
import { placeRooms, sideCorridors, fillUp, giveWay, tradePlaces } from './placing.js'
import { airlocks, doorsOf, reachAll, laddersOf } from './ways.js'
import { ranksOf, sortsOf } from './ranks.js'
import { spreading, linesFor } from './lines.js'
import { dampOf, conditionOf } from './wear.js'
import { makeGrid } from './grid.js'
import { OUT } from './cells.js'

export const DEFAULTS = { seed: 1, length: 120, width: 23, decks: 7, without: [], extra: [] }
// in cells; the width is odd, so that there is a middle row
export const LIMITS = { length: [60, 180], width: [15, 27], decks: [2, 9] }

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

// Step by step. Every step takes what it needs from `ship` and gives back what it adds; at the top of each stands which
function layOut(wanted, turn, anyway) {
  const ship = makeGrid(fit(wanted), turn)
  const add = more => Object.assign(ship, more)
  add(corridors(ship))
  add(tramLine(ship))
  add(shaftsOf(ship))
  add(districtsOf(ship))
  // the large air tunnels take the outermost row of a few districts, before anything else is placed there
  add({ trunks: ship.lacks.has('tunnels') ? [] : tunnels(ship) })
  add(placeRooms(ship))
  sideCorridors(ship)
  fillUp(ship)
  giveWay(ship)
  tradePlaces(ship)
  add(airlocks(ship))
  add(doorsOf(ship))
  const reached = reachAll(ship, anyway)
  if (!reached) return null
  add(reached)
  add(laddersOf(ship))
  add(ranksOf(ship))
  add(sortsOf(ship))
  add(spreading(ship))
  add(linesFor(ship))
  add(dampOf(ship))
  conditionOf(ship)
  return finish(ship)
}

// What is left to say once every room stands: names, faults, stuck lifts, robots' ways, streets, nests and signs
function finish(ship) {
  const { basin, options, cellsLong, cellsWide, deckCount, cell, above, rooms, doors, shafts, ladders, districts, lines,
    ends, safety, leaks, damp, power, tram, kiosks, service, trunks, floor, cross, cellAt, get, inside, own, dice,
    lacks, luck, walk, early } = ship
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
