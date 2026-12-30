// What each part of the ship is for, and what has become of it: district, condition, light, water, names. The plan itself is made in src/plan/ and read through sections.js.
import { hash, hashf, Rng, OPT, BAY, secX, secZ } from './core.js'
import { sectionAt, bays, basinAt, basinLevel } from './sections.js'

export const lookOf = room => DISTRICTS[room.district || districtOf(secX(room.cx), room.cy, secZ(room.cz))] // whose colours it wears
export const DISTRICTS = { // sign colour (linear), wall paints
  habitat: { col: [.55, .27, .05], walls: [[.95, .9, .76], [.86, .74, .56]] },
  medical: { col: [.5, .07, .06], walls: [[1.02, 1.04, 1], [.72, .88, .84]] },
  engineering: { col: [.62, .17, .02], walls: [[.62, .64, .62], [.74, .6, .42]] },
  science: { col: [.05, .17, .42], walls: [[.85, .89, .92], [.6, .68, .76]] },
  farm: { col: [.07, .3, .08], walls: [[.8, .86, .68], [.62, .72, .6]] },
  cargo: { col: [.3, .19, .08], walls: [[.7, .64, .5], [.58, .58, .56]] },
  command: { col: [.2, .08, .3], walls: [[.88, .86, .82], [.56, .58, .66]] }
}
// Where he can wake up: a suspension bay each, spread over the ship. He starts a new life in another one than the last. Around every one of them it is
// quiet: worn but not foul, no nests, no walkers, and an armoury and a crowbar not far away (later.js).
export const starts = () => bays()
export const hisBay = room => !!room.start && [secX(room.cx), room.cy, secZ(room.cz)].join() === (starts()[BAY] || starts()[0]).join() // the others were left long ago
export const nearStart = (sx, sy, sz, dx, dy, dz = 0) => starts().some(q => Math.abs(q[2] - sz) <= dz && Math.abs(q[0] - sx) <= dx && Math.abs(q[1] - sy) <= dy)
export const districtOf = (sx, sy, sz) => sectionAt(sx, sy, sz)?.district || 'habitat'
// "FARM 05S": the number grows towards the bow, the letter is the side: port or starboard.
export const sectionCode = (sx, sz) => String(sx + 1).padStart(2, '0') + (sz ? 'S' : 'P')
// the address of a post station, 03:05S: deck, then section. where() reads it again
export const address = (sx, sy, sz) => String(sy).padStart(2, '0') + ':' + sectionCode(sx, sz)
export const where = a => { const m = /^(\d\d):(\d\d)([PS])$/.exec(a || ''), q = m && [+m[2] - 1, +m[1], m[3] === 'S' ? 1 : 0]; return q && sectionAt(...q) ? q : null }
export const sectionName = (sx, sy, sz) => districtOf(sx, sy, sz).toUpperCase() + ' ' + sectionCode(sx, sz)

// What became of a place. rust, grow, grime scale the shader layers; the rest drives the room builder.
export const COND = {
  kept: { rust: .1, grow: .03, grime: .12, wet: .1, flesh: 0, plants: .02, lit: .93, broken: .08, debris: .05 },
  worn: { rust: .5, grow: .3, grime: .5, wet: .4, flesh: 0, plants: .28, lit: .62, broken: .5, debris: .6 },
  green: { rust: .7, grow: 1.6, grime: .75, wet: .8, flesh: 0, plants: 1.15, lit: .5, broken: .9, debris: .8 },
  foul: { rust: 1.1, grow: 1, grime: 1.7, wet: 1.3, flesh: 1, plants: .9, lit: .34, broken: 1.5, debris: 1.6 }
}
export const sectorCondition = (sx, sy, sz) => sectionAt(sx, sy, sz)?.cond || 'worn'
export const nestAt = (sx, sy, sz) => sectionAt(sx, sy, sz)?.nest !== undefined // what they leave behind spills into the rooms around
// The water below: the bow end of the lowest deck, behind watertight doors (src/plan/basin.js).
export const COAMING = .34
export const floodAt = (sx, sy, sz) => basinAt(sx, sy)
export const levelAt = (sx, sy, sz) => floodAt(sx, sy, sz) ? basinLevel() : 0 // metres of water when he first comes there
const DRY = ['ladder', 'station', 'tram', 'lift'] // above the lowest deck a sill keeps water out of the ladder shafts
export const wetRoom = r => !!r && !r.den && (!DRY.includes(r.type) || r.type === 'ladder' && r.cy === 0) && floodAt(secX(r.cx), r.cy, secZ(r.cz))
export const coldRoom = r => r.type === 'freezer' && hashf(r.seed, 141) < .7 && !wetRoom(r) // seven in ten still run
export const nameOf = r => r.odd > 1 ? 'UNLISTED' : r.pump ? r.name || 'PUMP ROOM' : r.name || ROOMNAME[r.type]
const NEXT = { kept: ['worn', 'worn', 'green'], worn: ['kept', 'kept', 'green', 'foul'], green: ['worn', 'worn', 'foul'], foul: ['green', 'worn', 'worn'] }
export function conditionOf(room) { // single rooms can differ from the corridor outside: somebody sealed a door in time, or did not
  const sx = secX(room.cx), sz = secZ(room.cz), c = sectorCondition(sx, room.cy, sz); if (room.type === 'lift' || room.type === 'tram') return 'worn'; if (room.type === 'core') return 'kept'; if (room.odd) return hashf(room.seed, 92) < .5 ? 'kept' : 'worn'; if (room.kept && (!room.start || hisBay(room)) || room.sealed) return 'kept'; if (room.type === 'freezer') return coldRoom(room) ? 'kept' : 'foul'; if (room.den) return 'worn'; if (room.nest) return 'foul'
  if (room.cond) return room.cond; if (['corridor', 'ladder', 'station', 'duct'].includes(room.type)) return c
  if (room.type === 'arbor') return 'green'
  if (room.type === 'garden') return c === 'foul' ? 'foul' : 'green'
  return hashf(room.seed, 92) < .24 ? NEXT[c][hash(room.seed, 93) % NEXT[c].length] : c
}
// What a room is for, in seven groups. The map, the plan boards and the legend all use these.
export const CATS = { way: ['Passage', '#4b4e47'], live: ['Living', '#735a35'], food: ['Food and growing', '#456a2b'], tech: ['Machines', '#24606b'], med: ['Medical and labs', '#50508a'], store: ['Stores', '#3a3b34'], guard: ['Security', '#7a3028'], view: ['Trams and views', '#6b4566'], odd: ['Not on any plan', '#7a6414'] }
const GROUP = { way: 'corridor bridge ladder stairs atrium lift duct tram', live: 'aquarium planetarium pool drift cinema mall diner quarters lounge washroom shower laundry gym school library chapel', food: 'galley kitchen freezer mess hydro garden arbor', tech: 'fanroom pad dock works valves datahall utility engine workshop control server reactor machinehall shaftroom', med: 'medbay lab cryo morgue', store: 'cargobay storage closet office hold', guard: 'armory brig suitroom', view: 'station overlook observation', odd: 'core hearth modelroom clockroom quiet specimens upside phones tank' }, CAT = {}
for (const k in GROUP) for (const t of GROUP[k].split(' ')) CAT[t] = k
export const catOf = type => CATS[CAT[type]] || CATS.store
// Every section wears its age differently. Rooms join in most of the time.
export function moodOf(room) {
  const sx = secX(room.cx), sz = secZ(room.cz), sy = room.cy; if (room.type === 'lift' || room.type === 'tram' || (room.power || 'on') === 'on' && (room.odd || nearStart(sx, sy, sz, 1, 0) || hashf(room.seed, 62) < .22)) return 'plain'
  if (room.power === 'off') return 'dark'; if (room.power === 'emergency') return 'alarm'
  const l = Math.max(.1, OPT.light); return new Rng(hash(sx, sy, sz, 63)).weighted(sectorCondition(sx, sy, sz) === 'kept' ? { plain: 6, amber: 2, bright: 3 * l } : { plain: 5.2, amber: 1.3, bright: .7 * l, dying: 1.6 / l })
}
export const ROOMNAME = {
  stairs: 'STAIRS', atrium: 'GREAT HALL', corridor: '', quarters: 'BUNKS', washroom: 'WASHROOM', galley: 'GALLEY', kitchen: 'KITCHEN', freezer: 'FREEZER', lounge: 'LOUNGE', closet: 'LOCKER', shaftroom: 'SHAFT', storage: 'STORES', utility: 'UTILITY', medbay: 'MEDBAY', lab: 'LAB', office: 'OFFICE',
  engine: 'ENGINES', workshop: 'WORKSHOP', control: 'CONTROL', server: 'SERVERS', hydro: 'GROW BAY', ladder: 'LADDER', duct: 'AIR TUNNEL', fanroom: 'FAN ROOM', overlook: 'LOOKOUT', observation: 'VIEWPORT', bridge: 'BRIDGE', reactor: 'REACTOR', machinehall: 'MACHINE HALL', hold: 'CARGO HOLD', garden: 'GARDEN', arbor: 'GREAT GARDEN', station: 'TRAM', tram: 'TRAM CAR', chapel: 'CHAPEL', cryo: 'SUSPENSION',
  mess: 'MESS HALL', gym: 'GYM', library: 'LIBRARY', school: 'SCHOOL', shower: 'SHOWERS', laundry: 'LAUNDRY', armory: 'ARMOURY', brig: 'BRIG', morgue: 'MORGUE', suitroom: 'AIRLOCK', pad: 'TRANSFER', lift: 'LIFT', dock: 'DOCK', cargobay: 'CARGO BAY', works: 'MACHINE WORKS', diner: 'DINER', cinema: 'CINEMA', pool: 'BATHS', planetarium: 'PLANETARIUM', aquarium: 'AQUARIUM', mall: 'ARCADE', drift: 'FLYING HALL', datahall: 'DATA HALL', valves: 'PLANT ROOM', hearth: 'LIVING ROOM', modelroom: 'MODEL ROOM', clockroom: 'CLOCKS', quiet: 'QUIET CHAMBER', core: 'UNLISTED', specimens: 'SPECIMENS', upside: 'WRONG WAY UP', phones: 'EXCHANGE', tank: 'THE TANK'
}

// What walks the ship keeps to its own few sections: three along the ship, on one side of one deck. A pure function, so it is the same ones every time.
export const beatOf = (sx, sy, sz) => [Math.floor((sx + 1) / 3), sy, sz >= 0 ? 1 : 0, 0]
export function walkersAt(bx, sy, side, row) { // kinds, or none
  if (starts().some(([x, y, z]) => beatOf(x, y, z).join() === [bx, y, side, row].join() && Math.abs(sy - y) <= 1)) return []; const h = hashf(bx, sy, side, row, 251), p = .14 * OPT.walkers; if (h >= p) return []
  return Array.from({ length: h < p * .16 ? 2 : 1 }, (_, i) => { const k = hashf(bx, sy, side * 8 + row, 252 + i); return k < .56 ? 'lean' : k < .82 ? 'pale' : 'old' })
}
