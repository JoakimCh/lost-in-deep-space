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
const OWN = { closet: 1, corridor: 1, tram: 1, duct: 1, airwell: 1 }
const flows = r => ['engineering', 'cargo'].includes(r.zone) ? 'coolant' : 'water'

const lists = r => {
  const v = VARIANTS[r.kind || r.type]
  const as = v?.as || ROOMS[r.type].as
  const base = KINDS[as] || {}
  return [v?.wall || base.wall || {}, v?.centre || base.centre || {}]
}

// The lines a room of the plan asks for. Something that seldom stands there (an aquarium wall in a lounge) is decided
// here, once, by the planner's dice
function linesFor(r, dice) {
  const t = ROOMS[r.type]
  const out = new Set(t.uses)
  const ask = new Map()
  out.add('network')
  if (!OWN[r.type]) out.add('air')
  if (t.uses?.includes('water')) out.add('drain')
  for (const list of lists(r)) {
    const sum = Object.values(list).reduce((a, b) => a + b, 0)
    for (const n in list) {
      for (const k of NEED[n] || []) {
        if (!WIRED.includes(k)) ask.set(k, (ask.get(k) || 0) + list[n] / sum)
      }
    }
  }
  const any = ask.get('any')
  ask.delete('any')
  if (any && !out.has('water') && !out.has('coolant')) {
    ask.set(flows(r), Math.max(any, ask.get(flows(r)) || 0))
  }
  for (const [k, share] of ask) {
    if (!out.has(k) && (share > .12 || dice() < share * 4)) out.add(k)
  }
  if (out.has('water') && ask.has('drain')) out.add('drain')
  out.delete(t.feeds)
  if (t.feeds === 'water') out.delete('drain')
  return [...out]
}

// Can this stand in a room that has these lines? has: a set, or nothing where there is no plan
export const supplied = (name, has) =>
  !has || !NEED[name] || NEED[name].every(k => k === 'any' ? has.has('water') || has.has('coolant') : has.has(k))
// What a room really has: what was laid, and what it makes itself
export const linesOf = r =>
  new Set(['power', ...r.asks.lines,
    ...ROOMS[r.type].feeds === 'water' ? ['water', 'drain', 'fire'] : ROOMS[r.type].feeds ? [ROOMS[r.type].feeds] : []])
export const needs = name => NEED[name]

// must: the regulations want sprinklers here (rules.js). A room that is not asked decides by what it is made of
export function manifest(r, dice, must) {
  const t = ROOMS[r.type]
  const sprinkler = !t.dry && r.shaft === undefined && (r.tall || 1) === 1 && (dice() < (t.wood ? .7 : .12) || must)
  return { lines: [...linesFor(r, dice), ...sprinkler ? ['fire'] : []], sprinkler, glass: (t.glass || 0) > dice(),
    comfort: t.comfort }
}
