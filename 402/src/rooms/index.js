// Every kind of room on the ship, a file for each. A new one: write its file, then add it here, twice. That is all.
// How: docs/notes/new-room.md
// The files say what a room is like and hold no other code, so the planner (in a worker) and the game can both read
// them. Everybody else asks here.
import aquarium from './aquarium.js'
import arbor from './arbor.js'
import armory from './armory.js'
import atrium from './atrium.js'
import brig from './brig.js'
import cargobay from './cargobay.js'
import chapel from './chapel.js'
import cinema from './cinema.js'
import clockroom from './clockroom.js'
import closet from './closet.js'
import control from './control.js'
import corridor from './corridor.js'
import cryo from './cryo.js'
import datahall from './datahall.js'
import den from './den.js'
import diner from './diner.js'
import dock from './dock.js'
import drift from './drift.js'
import duct from './duct.js'
import engine from './engine.js'
import fanroom from './fanroom.js'
import freezer from './freezer.js'
import galley from './galley.js'
import garden from './garden.js'
import gym from './gym.js'
import hearth from './hearth.js'
import hold from './hold.js'
import hydro from './hydro.js'
import kitchen from './kitchen.js'
import lab from './lab.js'
import ladder from './ladder.js'
import laundry from './laundry.js'
import library from './library.js'
import lift from './lift.js'
import lounge from './lounge.js'
import machinehall from './machinehall.js'
import mall from './mall.js'
import medbay from './medbay.js'
import mess from './mess.js'
import modelroom from './modelroom.js'
import morgue from './morgue.js'
import observation from './observation.js'
import office from './office.js'
import phones from './phones.js'
import planetarium from './planetarium.js'
import pottery from './pottery.js'
import pool from './pool.js'
import quarters from './quarters.js'
import quiet from './quiet.js'
import reactor from './reactor.js'
import school from './school.js'
import server from './server.js'
import shaftroom from './shaftroom.js'
import shower from './shower.js'
import specimens from './specimens.js'
import stairs from './stairs.js'
import station from './station.js'
import storage from './storage.js'
import suitroom from './suitroom.js'
import tank from './tank.js'
import tram from './tram.js'
import upside from './upside.js'
import utility from './utility.js'
import valves from './valves.js'
import washroom from './washroom.js'
import works from './works.js'
import workshop from './workshop.js'

export const KINDS = {
  aquarium,
  arbor,
  armory,
  atrium,
  brig,
  cargobay,
  chapel,
  cinema,
  clockroom,
  closet,
  control,
  corridor,
  cryo,
  datahall,
  den,
  diner,
  dock,
  drift,
  duct,
  engine,
  fanroom,
  freezer,
  galley,
  garden,
  gym,
  hearth,
  hold,
  hydro,
  kitchen,
  lab,
  ladder,
  laundry,
  library,
  lift,
  lounge,
  machinehall,
  mall,
  medbay,
  mess,
  modelroom,
  morgue,
  observation,
  office,
  phones,
  planetarium,
  pool,
  pottery,
  quarters,
  quiet,
  reactor,
  school,
  server,
  shaftroom,
  shower,
  specimens,
  stairs,
  station,
  storage,
  suitroom,
  tank,
  tram,
  upside,
  utility,
  valves,
  washroom,
  works,
  workshop
}

// Furniture written in a room's file is called kiln there and 'pottery.kiln' by everybody else. So two rooms can both
// have a chair of their own, and the name says where to look
for (const [name, kind] of Object.entries(KINDS)) {
  if (kind.pieces) {
    const own = kind.pieces
    const full = pieces =>
      pieces &&
      Object.fromEntries(Object.entries(pieces).map(([piece, v]) => [own[piece] ? name + '.' + piece : piece, v]))
    const all = kind => {
      for (const key of ['wall', 'centre']) {
        if (kind[key]) kind[key] = full(kind[key])
      }
      for (const key of ['kinds', 'sorts']) Object.values(kind[key] || {}).forEach(all)
    }
    all(kind)
    kind.pieces = full(own)
  }
}

// What each kind says about one thing: each('posters') is { kitchen: [...], school: [...] }
export const each = what =>
  Object.fromEntries(
    Object.entries(KINDS).filter(([, kind]) => kind[what] !== undefined).map(([name, kind]) => [name, kind[what]])
  )
// The kinds where something never happens, as their files say: neverIn('nest')
export const neverIn = what => new Set(Object.keys(KINDS).filter(name => KINDS[name].never?.includes(what)))
// The kinds that say so: those('rail'), those('door', 'wood')
export const those = (what, value) =>
  new Set(Object.keys(KINDS).filter(name => value === undefined ? KINDS[name][what] : KINDS[name][what] === value))

// For the planner: every room it may place, those that are furnished as another one too. as: the kind that furnishes it
export const PLANNED = {}
// How the rooms of one kind differ: by the name of the sort (dentist) or, where one place has many kinds, of that
// (bakery)
export const VARIANTS = {}

const vary = (name, { plan, kinds, ...look }) => {
  if (Object.keys(look).length) VARIANTS[name] = look
  for (const name in kinds) vary(name, kinds[name])
}

// How busy a room was when people lived here, 0 to 1, if its file does not say (`busy` in its plan)
const BUSY = { way: .9, food: .7, live: .55, med: .5, tech: .5, guard: .5, view: .5, store: .25, odd: .3 }

const place = (id, name, { plan, kinds }) => {
  PLANNED[id] = { busy: BUSY[KINDS[name].group], ...plan, id: id, as: name, name: plan.name || id,
    ...(kinds ? { kinds: Object.keys(kinds) } : {}) }
}

for (const [name, kind] of Object.entries(KINDS)) {
  if (kind.plan) place(name, name, kind)
  for (const name in kind.kinds) vary(name, kind.kinds[name])
  for (const id in kind.sorts) {
    place(id, name, kind.sorts[id])
    vary(id, kind.sorts[id])
  }
}
