// What each part of the ship is for, and what has become of it: district, condition, light, water, names. The plan
// itself is made in src/plan/ and read through sections.js.
import { OPT, BAY, secX, secZ } from './core.js'
import { sectionAt, bays, basinAt, basinLevel } from './sections.js'
import { diceFor, chanceOf, numberOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

// whose colours it wears
export const lookOf = room => DISTRICTS[room.district || districtOf(secX(room.cx), room.cy, secZ(room.cz))]

export const DISTRICTS = { // sign colour (linear), wall paints
  habitat: { col: [.55, .27, .05], walls: [[.95, .9, .76], [.86, .74, .56]] },
  medical: { col: [.5, .07, .06], walls: [[1.02, 1.04, 1], [.72, .88, .84]] },
  engineering: { col: [.62, .17, .02], walls: [[.62, .64, .62], [.74, .6, .42]] },
  science: { col: [.05, .17, .42], walls: [[.85, .89, .92], [.6, .68, .76]] },
  farm: { col: [.07, .3, .08], walls: [[.8, .86, .68], [.62, .72, .6]] },
  cargo: { col: [.3, .19, .08], walls: [[.7, .64, .5], [.58, .58, .56]] },
  command: { col: [.2, .08, .3], walls: [[.88, .86, .82], [.56, .58, .66]] }
}

// Where he can wake up: a suspension bay each, spread over the ship. He starts a new life in another one than the last.
// Around every one of them it is
// quiet: worn but not foul, no nests, no walkers, and an armoury and a crowbar not far away (later.js).
export const starts = () => bays()
// the others were left long ago
export const hisBay = room =>
  !!room.start && [secX(room.cx), room.cy, secZ(room.cz)].join() === (starts()[BAY] || starts()[0]).join()
const nearStart = (sx, sy, sz, dx, dy, dz = 0) =>
  starts().some(q => Math.abs(q[2] - sz) <= dz && Math.abs(q[0] - sx) <= dx && Math.abs(q[1] - sy) <= dy)
export const districtOf = (sx, sy, sz) => sectionAt(sx, sy, sz)?.district || 'habitat'
// "FARM 05S": the number grows towards the bow, the letter is the side: port or starboard.
const sectionCode = (sx, sz) => String(sx + 1).padStart(2, '0') + (sz ? 'S' : 'P')
// the address of a post station, 03:05S: deck, then section. where() reads it again
export const address = (sx, sy, sz) => String(sy).padStart(2, '0') + ':' + sectionCode(sx, sz)

export const where = a => {
  const m = /^(\d\d):(\d\d)([PS])$/.exec(a || '')
  const q = m && [+m[2] - 1, +m[1], m[3] === 'S' ? 1 : 0]
  return q && sectionAt(...q) ? q : null
}

export const sectionName = (sx, sy, sz) => districtOf(sx, sy, sz).toUpperCase() + ' ' + sectionCode(sx, sz)

// What became of a place. rust, grow, grime scale the shader layers; the rest drives the room builder.
export const COND = {
  kept: { rust: .1, grow: .03, grime: .12, wet: .1, flesh: 0, plants: .02, lit: .93, broken: .08, debris: .05 },
  worn: { rust: .5, grow: .3, grime: .5, wet: .4, flesh: 0, plants: .28, lit: .62, broken: .5, debris: .6 },
  green: { rust: .7, grow: 1.6, grime: .75, wet: .8, flesh: 0, plants: 1.15, lit: .5, broken: .9, debris: .8 },
  foul: { rust: 1.1, grow: 1, grime: 1.7, wet: 1.3, flesh: 1, plants: .9, lit: .34, broken: 1.5, debris: 1.6 }
}

export const sectorCondition = (sx, sy, sz) => sectionAt(sx, sy, sz)?.cond || 'worn'
// The water below: the bow end of the lowest deck, behind watertight doors (src/plan/basin.js).
export const COAMING = .34
export const floodAt = (sx, sy, sz) => basinAt(sx, sy)
// metres of water when he first comes there
export const levelAt = (sx, sy, sz) => floodAt(sx, sy, sz) ? basinLevel() : 0
// above the lowest deck a sill keeps water out of the ladder shafts
const DRY = ['ladder', 'station', 'tram', 'lift']
export const wetRoom = r =>
  !!r && !r.den && (!DRY.includes(r.type) || r.type === 'ladder' && r.cy === 0) && floodAt(secX(r.cx), r.cy, secZ(r.cz))
// seven in ten still run
export const coldRoom = r => r.type === 'freezer' && chanceOf('still cold', r.seed) < .7 && !wetRoom(r)
export const nameOf = r => r.odd > 1 ? 'UNLISTED' : r.pump ? r.name || 'PUMP ROOM' : r.name || ROOMNAME[r.type]
const NEXT = { kept: ['worn', 'worn', 'green'], worn: ['kept', 'kept', 'green', 'foul'],
  green: ['worn', 'worn', 'foul'], foul: ['green', 'worn', 'worn'] }

// single rooms can differ from the corridor outside: somebody sealed a door in time, or did not
export function conditionOf(room) {
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const c = sectorCondition(sx, room.cy, sz)
  if (room.type === 'lift' || room.type === 'tram') return 'worn'
  if (room.odd) return chanceOf('condition', room.seed) < .5 ? 'kept' : 'worn'
  if (room.kept && (!room.start || hisBay(room)) || room.sealed) return 'kept'
  if (room.type === 'freezer') return coldRoom(room) ? 'kept' : 'foul'
  if (room.den) return 'worn'
  if (room.nest) return 'foul'
  if (room.cond) return room.cond
  if (['corridor', 'ladder', 'station', 'duct'].includes(room.type)) return c
  if (room.type === 'arbor') return 'green'
  if (room.type === 'garden') return c === 'foul' ? 'foul' : 'green'
  return chanceOf('condition', room.seed) < .24 ? NEXT[c][numberOf('which condition', room.seed) % NEXT[c].length] : c
}

// What a room is for, in seven groups. The map, the plan boards and the legend all use these.
const CATS = {
  way: ['Passage', '#4b4e47'],
  live: ['Living', '#735a35'],
  food: ['Food and growing', '#456a2b'],
  tech: ['Machines', '#24606b'],
  med: ['Medical and labs', '#50508a'],
  store: ['Stores', '#3a3b34'],
  guard: ['Security', '#7a3028'],
  view: ['Trams and views', '#6b4566'],
  odd: ['Not on any plan', '#7a6414']
}

const CAT = each('group')
export const catOf = type => CATS[CAT[type]] || CATS.store

// Every section wears its age differently. Rooms join in most of the time.
export function moodOf(room) {
  const sx = secX(room.cx)
  const sz = secZ(room.cz)
  const sy = room.cy
  if (room.type === 'lift' || room.type === 'tram' ||
    (room.power || 'on') === 'on' && (room.odd || nearStart(sx, sy, sz, 1, 0) || chanceOf('dark', room.seed) < .22))
  {
    return 'plain'
  }
  if (room.power === 'off') return 'dark'
  if (room.power === 'emergency') return 'alarm'
  const l = Math.max(.1, OPT.light)
  return diceFor('light', sx, sy, sz).weighted(
    sectorCondition(sx, sy, sz) === 'kept'
      ? { plain: 6, amber: 2, bright: 3 * l }
      : { plain: 5.2, amber: 1.3, bright: .7 * l, dying: 1.6 / l }
  )
}

export const ROOMNAME = each('sign')

// What walks the ship keeps to its own few sections: three along the ship, on one side of one deck. A pure function, so
// it is the same ones every time.
export const beatOf = (sx, sy, sz) => [Math.floor((sx + 1) / 3), sy, sz >= 0 ? 1 : 0, 0]

export function walkersAt(bx, sy, side, row) { // kinds, or none
  if (starts().some(([x, y, z]) => beatOf(x, y, z).join() === [bx, y, side, row].join() && Math.abs(sy - y) <= 1)) {
    return []
  }
  const h = chanceOf('walker', bx, sy, side, row)
  const p = .14 * OPT.walkers
  if (h >= p) return []
  return Array.from({ length: h < p * .16 ? 2 : 1 }, (_, i) => {
    const k = chanceOf('walker home', bx, sy, side, row, i)
    return k < .56 ? 'lean' : k < .82 ? 'pale' : 'old'
  })
}
