// The manifest of every kind of room: what stands in it, and what it therefore asks of the ship. The planner asks
// (manifest) and lays the lines, windows and sprinklers
// accordingly; the builder (src/ship/rooms.js) then only puts in what the plan supplies (supplied). So a thing in a
// room and the pipe that feeds it cannot disagree.
// What the rooms are like stands in src/rooms. Plain lists without any drawing: the planner runs in a worker of its
// own.
import { ROOMS } from './aboard.js'
import { KINDS, VARIANTS } from '../rooms/index.js'

// What a thing must be connected to. any: something that flows, water or coolant, whichever fits the room. Power and
// network reach every room, so they never decide what may stand there: they are listed for things with a cable of their
// own (branches in src/ship/pipes.js)
const WET = ['water', 'drain']
const WIRED = ['power', 'network']

const NEED = {
  sink: WET,
  vanity: WET,
  toilet: WET,
  loo: WET,
  tub: WET,
  stall: WET,
  washers: WET,
  galley: WET,
  recycler: WET,
  hydro: WET,
  hydro2: WET,
  crop: WET,
  water: WET,
  aquawall: ['water'],
  printer: ['water'],
  terminal: WIRED,
  console: WIRED,
  rack: WIRED,
  scanner: WIRED,
  telly: WIRED,
  breaker: ['power'],
  machine: ['power'],
  fridge: ['power'],
  medbed: ['power'],
  xray: ['power'],
  airbox: ['air'],
  handler: ['air'],
  pipes: ['any'],
  tank: ['any'],
  sump: ['drain']
}

// furniture written in the room's own file
for (const kind of Object.values(KINDS)) {
  for (const name in kind.pieces) {
    if (kind.pieces[name].needs) NEED[name] = kind.pieces[name].needs
  }
}

// no air of their own: too small, or it is the way the air comes
const NO_AIR = { closet: 1, corridor: 1, tram: 1, duct: 1, airwell: 1 }
const flows = room => ['engineering', 'cargo'].includes(room.zone) ? 'coolant' : 'water'

const lists = room => {
  const variant = VARIANTS[room.kind || room.type]
  const as = variant?.as || ROOMS[room.type].as
  const base = KINDS[as] || {}
  return [variant?.wall || base.wall || {}, variant?.centre || base.centre || {}]
}

// The lines a room of the plan asks for. Something that seldom stands there (an aquarium wall in a lounge) is decided
// here, once, by the planner's dice
function linesFor(room, dice) {
  const kind = ROOMS[room.type]
  const out = new Set(kind.uses)
  const ask = new Map()
  out.add('network')
  if (!NO_AIR[room.type]) out.add('air')
  if (kind.uses?.includes('water')) out.add('drain')
  for (const list of lists(room)) {
    const sum = Object.values(list).reduce((added, b) => added + b, 0)
    for (const code in list) {
      for (const key of NEED[code] || []) {
        if (!WIRED.includes(key)) ask.set(key, (ask.get(key) || 0) + list[code] / sum)
      }
    }
  }
  const any = ask.get('any')
  ask.delete('any')
  if (any && !out.has('water') && !out.has('coolant')) {
    ask.set(flows(room), Math.max(any, ask.get(flows(room)) || 0))
  }
  for (const [key, share] of ask) {
    if (!out.has(key) && (share > .12 || dice() < share * 4)) out.add(key)
  }
  if (out.has('water') && ask.has('drain')) out.add('drain')
  out.delete(kind.feeds)
  if (kind.feeds === 'water') out.delete('drain')
  return [...out]
}

// Can this stand in a room that has these lines? has: a set, or nothing where there is no plan
export const supplied = (name, lines) =>
  !lines || !NEED[name] ||
  NEED[name].every(key => key === 'any' ? lines.has('water') || lines.has('coolant') : lines.has(key))
// What a room really has: what was laid, and what it makes itself
export const linesOf = room =>
  new Set(['power', ...room.asks.lines, ...ROOMS[room.type].feeds === 'water'
    ? ['water', 'drain', 'fire']
    : ROOMS[room.type].feeds
    ? [ROOMS[room.type].feeds]
    : []])
export const needs = name => NEED[name]

// must: the regulations want sprinklers here (rules.js). A room that is not asked decides by what it is made of
export function manifest(room, dice, must) {
  const kind = ROOMS[room.type]
  const sprinkler = !kind.dry && room.shaft === undefined && (room.tall || 1) === 1 &&
    (dice() < (kind.wood ? .7 : .12) || must)
  return { lines: [...linesFor(room, dice), ...sprinkler ? ['fire'] : []], sprinkler, glass: (kind.glass || 0) > dice(),
    comfort: kind.comfort }
}
