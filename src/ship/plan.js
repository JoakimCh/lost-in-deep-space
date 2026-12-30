// The plan of the ship: what each part was for, and what has become of it. Everything here is a pure function of position.
import { hash, hashf, Rng, SX, VOID_Z, HULL_Z, DECKS, OPT, BAY, secX, secZ } from './core.js'
import { P as SHIP, sectionAt, bays, basinAt, basinLevel } from './sections.js'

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
// Between the streets lie four blocks. Each gets a program: rooms that belong together, biggest first, then filler.
const P = (need, fill) => ({ need, fill })
const PROGRAMS = {
  habitat: {
    cabins: [4, P([['lounge', 2, 2], ['galley', 2, 1], ['washroom', 1, 2]], { quarters: 9, closet: .6 })], mess: [2, P([['mess', 4, 3], ['kitchen', 3, 2], ['freezer', 2, 1]], { quarters: 4, lounge: 1 })],
    baths: [2, P([['shower', 2, 2], ['laundry', 2, 2], ['washroom', 1, 2]], { quarters: 6, closet: 1 })], commons: [2, P([['gym', 3, 2], ['library', 2, 3], ['chapel', 2, 2]], { lounge: 2, office: 1, quarters: 2 })], fish: [.7, P([['aquarium', 3, 2], ['lounge', 2, 2], ['washroom', 1, 2]], { quarters: 5, lounge: 1 })],
    school: [1, P([['school', 3, 2], ['library', 2, 2], ['washroom', 1, 2]], { quarters: 4, lounge: 1 })]
  },
  medical: { ward: [3, P([['medbay', 3, 2], ['medbay', 2, 2], ['office', 1, 2], ['washroom', 1, 2]], { medbay: 2, storage: 1 })], suspension: [2, P([['cryo', 4, 2], ['control', 2, 1], ['morgue', 2, 2]], { cryo: 2, storage: 1 })], clinic: [2, P([['lab', 2, 2], ['office', 2, 1], ['shower', 1, 2]], { medbay: 2, quarters: 2, lab: 1 })] },
  engineering: { plant: [3, P([['engine', 4, 3], ['control', 2, 1], ['workshop', 2, 2]], { utility: 4, shaftroom: 1 })], works: [2, P([['workshop', 3, 2], ['storage', 2, 2], ['office', 1, 2]], { utility: 3, engine: 1 })], crew: [1, P([['lounge', 2, 2], ['shower', 1, 2], ['laundry', 1, 2]], { quarters: 3, utility: 1 })], security: [.4, P([['armory', 2, 2], ['brig', 3, 2], ['office', 1, 2]], { storage: 2, utility: 1 })] },
  science: { labs: [3, P([['lab', 3, 2], ['lab', 2, 2], ['office', 1, 2]], { lab: 3, storage: 1 })], data: [2, P([['server', 3, 3], ['control', 2, 1]], { server: 2, office: 1 })], archive: [1.5, P([['library', 3, 3], ['office', 2, 1]], { office: 2, lab: 1 })], glass: [.9, P([['aquarium', 3, 3], ['hydro', 3, 2], ['lab', 2, 2]], { hydro: 1, lab: 1 })] },
  farm: { bays: [4, P([['hydro', 4, 3], ['hydro', 3, 2], ['utility', 1, 2]], { hydro: 4, storage: 1 })], kitchen: [1.5, P([['kitchen', 3, 2], ['mess', 3, 3], ['freezer', 2, 2]], { storage: 2, hydro: 1 })], hands: [1, P([['shower', 2, 2], ['galley', 1, 2], ['laundry', 1, 2], ['lounge', 2, 2]], { quarters: 4 })] },
  cargo: { hold: [4, P([['storage', 4, 4], ['office', 1, 2]], { storage: 5, closet: .5 })], dock: [2, P([['suitroom', 3, 2], ['workshop', 2, 2], ['office', 1, 2]], { storage: 3, utility: 1 })], security: [.6, P([['armory', 2, 2], ['brig', 3, 2], ['office', 1, 2]], { storage: 3 })] },
  command: { watch: [3, P([['control', 3, 2], ['server', 2, 2], ['office', 1, 2]], { office: 2, control: 1 })], security: [2.5, P([['armory', 2, 2], ['brig', 3, 2], ['office', 2, 1]], { office: 1, storage: 1 })], officers: [2, P([['lounge', 3, 2], ['library', 2, 2], ['washroom', 1, 2]], { quarters: 4, office: 1 })] }
}
export const SIZE = { quarters: [1, 2, 2, 2], closet: [1, 1, 1, 1], washroom: [1, 1, 1, 2], storage: [2, 3, 2, 3], utility: [1, 2, 2, 3], hydro: [2, 3, 2, 3], medbay: [2, 3, 2, 2], shaftroom: [1, 1, 1, 2] } // filler: w and d ranges in cells
// Where he can wake up: a suspension bay each, spread over the ship. He starts a new life in another one than the last. Around every one of them it is
// quiet: worn but not foul, no nests, no walkers, a ladder, and an armoury and a crowbar in the next section towards the bow.
let STARTS = [[0, 25, 2], [-31, 33, 2], [27, 19, -3], [-14, 41, 3], [46, 29, -4], [61, 38, 2], [-24, 14, 2], [7, 31, -3]]
export const starts = () => SHIP ? bays() : STARTS
export const startAt = (sx, sy, sz) => starts().some(q => q[0] === sx && q[1] === sy && q[2] === sz)
export const hisBay = room => !!room.start && [secX(room.cx), room.cy, secZ(room.cz)].join() === (starts()[BAY] || starts()[0]).join() // the others were left long ago
export const nearStart = (sx, sy, sz, dx, dy, dz = 0) => starts().some(q => Math.abs(q[2] - sz) <= dz && Math.abs(q[0] - sx) <= dx && Math.abs(q[1] - sy) <= dy)
export function programsFor(sx, sy, sz, r) { // one program per block
  const T = PROGRAMS[districtOf(sx, sy, sz)], out = []; for (let i = 0; i < 4; i++) { const w = {}; for (const k in T) w[k] = T[k][0] * (out.includes(k) ? .25 : 1); out.push(r.weighted(w)) }
  if (isTown(sx, sy, sz)) { out[0] = out[0] === 'town' ? out[0] : 'town'; out[3] = 'town2' }
  if (startAt(sx, sy, sz)) out[2] = 'waking' // a bay to wake up in
  if (startAt(sx - 1, sy, sz)) out[3] = 'security' // there is an armoury one section from every pod
  return out.map(k => k === 'town' ? P([['diner', 3, 3], ['lounge', 2, 2], ['washroom', 1, 2]], { quarters: 3, storage: 1 }) : k === 'town2' ? P([['library', 3, 2], ['gym', 3, 2], ['chapel', 2, 2]], { lounge: 2, quarters: 2, office: 1 }) : k === 'waking' ? P([['cryo', 4, 2], ['medbay', 2, 2], ['washroom', 1, 2], ['quarters', 2, 1]], { office: 2, quarters: 2, storage: 1 }) : (T[k] || PROGRAMS.command[k])[1])
}
// The town: neighbourhoods where people went after their watch. The first is a short walk towards the bow from the pod.
export const isTown = (sx, sy, sz) => !SHIP && (sz === VOID_Z || sz === -VOID_Z - 1 || hashf(sz, 163) < .25) && districtOf(sx, sy, sz) === 'habitat' && (sx >> 1 === 1 && sy >> 2 === 6 && sz === VOID_Z || hashf(sx >> 1, sy >> 2, sz, 161) < .2)
// Halls four decks high against the hull. `at` is the deck counted from its floor.
export function giantAt(sx, sy, sz) {
  if (SHIP || sz !== HULL_Z && sz !== -HULL_Z - 1 || sy < 4) return null; const b = sy & ~3; if (b + 3 >= DECKS || Math.abs(sx) > SX || hashf(sx, b, sz, 171) > .3) return null
  const w = 8 + hash(sx, b, sz, 172) % 5, d = sz > 0 ? 5 : 4; return { type: new Rng(hash(sx, b, sz, 173)).weighted({ dock: 5, arbor: 3, cargobay: 3, works: 2 }), at: sy - b, x: (12 - w) >> 1, z: sz > 0 ? 7 : 0, w, d, seed: hash(sx, b, sz, 174) }
}
// Air tunnels: they take the outermost row of cells (z 11) in three to six sections in a row, on two to four decks, and close the streets that would have crossed
// there. { lo, hi, y, n }: the first and the last section, the lowest deck and how many. The drops between decks are in different sections: airDrop().
const trunks = new Map()
export function ductAt(sx, sy, sz) {
  if (SHIP || !(sz >= VOID_Z && sz < HULL_Z || sz >= -HULL_Z - 1 && sz < -VOID_Z - 1) || Math.abs(sx) > SX || sy < 0) return null; const y = sy & ~3
  const first = y === 24 && sz === VOID_Z && sx >= -4 && sx <= 6, b = first ? 0 : Math.floor((sx + hash(y, sz, 190) % 8) / 8), key = first ? 'first' : b + ',' + y + ',' + sz; let t = trunks.get(key)
  if (t === undefined) { t = null; const h = hash(b, y, sz, 191), n = 3 + (h >>> 8) % 4, lo = b * 8 - hash(y, sz, 190) % 8 + (h >>> 12) % (8 - n); if (first) t = { lo: 0, hi: 2, y, n: 3 }; else if (h % 100 < 42 && !(y === 24 && sz === VOID_Z && lo <= 6 && lo + n > -4)) { const deep = 2 + (h >>> 20) % 3; t = { lo, hi: lo + n - 1, y, n: deep }; for (let x = lo; x < lo + n; x++) for (let d = 0; d < deep; d++) if (y + d >= DECKS || Math.abs(x) > SX || floodAt(x, y + d, sz) || nestAt(x, y + d, sz)) t = null } if (trunks.size > 3000) trunks.clear(); trunks.set(key, t) }
  return t && sx >= t.lo && sx <= t.hi && sy < y + t.n ? t : null
}
export const airBig = (t, sy, sz) => t.y === 24 && sz === VOID_Z && t.lo === 0 ? !(sy & 1) : hashf(t.lo, sy, sz, 199) < .45 // a tunnel to walk in, or one to crawl in: each deck was built for its own fans
export const airDrop = (t, sy) => sy < t.y || sy >= t.y + t.n - 1 ? null : sy & 1 ? t.hi : t.lo + 1 // the section with the ladder from deck sy to the one above
// The section of a tunnel deck where a weaver has its funnel, or null. Not where somebody still cleans.
export function weaverAt(t, sy, sz) { if (t.y === 24 && sz === VOID_Z && t.lo === 0) return sy === 26 ? 1 : null; if (hashf(t.lo, sy, sz, 200) > .42) return null; const x = t.lo + hash(t.lo, sy, sz, 201) % (t.hi - t.lo + 1); return sectorCondition(x, sy, sz) === 'kept' ? null : x }
const mod = (a, n) => ((a % n) + n) % n
// Rows run outward from the Hollow: people live by the view, freight and engines sit against the hull, low down and aft.
export const rowOf = sz => SHIP ? 0 : sz >= 0 ? sz - VOID_Z : -VOID_Z - 1 - sz
const BY_ROW = [
  { habitat: 6, medical: 2, farm: 2, command: 1 }, { habitat: 3, medical: 2, science: 2, farm: 2 },
  { farm: 3, science: 3, cargo: 2, habitat: 1 }, { engineering: 3, cargo: 3, science: 1, farm: 1 }, { engineering: 4, cargo: 4 }
]
export function districtOf(sx, sy, sz) {
  if (SHIP) return sectionAt(sx, sy, sz)?.district || 'habitat'
  if (sz >= -VOID_Z && sz < VOID_Z) return 'habitat'
  const bx = sx >> 1, by = sy >> 2; if ((bx === 0 || bx === 1) && by === 6 && sz === VOID_Z) return 'habitat'
  const w = { ...BY_ROW[Math.min(4, rowOf(sz))] }
  if (sy < 14) { w.engineering = (w.engineering || 0) + 4; w.cargo = (w.cargo || 0) + 3 } if (sy > 46) w.command = (w.command || 0) + 6
  if (sx < -SX * .6) w.engineering = (w.engineering || 0) + 6
  return new Rng(hash(bx, by, sz, 77)).weighted(w)
}
// "FARM 42C": the number grows towards the bow, the letter is the row (A to E starboard, V to Z port).
export const sectionCode = (sx, sz) => SHIP ? String(sx + 1).padStart(2, '0') + (sz ? 'S' : 'P') : String((sx >> 1) + 42).padStart(2, '0') + ((sz >= 0 ? 'ABCDE'[sz - VOID_Z] : 'VWXYZ'[-VOID_Z - 1 - sz]) || '') // no letter out in the Hollow
// the address of a post station, 24:43A: deck, then section. where() reads it again
export const address = (sx, sy, sz) => String(sy).padStart(2, '0') + ':' + sectionCode(sx, sz)
export const where = a => { if (SHIP) { const m = /^(\d\d):(\d\d)([PS])$/.exec(a || ''), q = m && [+m[2] - 1, +m[1], m[3] === 'S' ? 1 : 0]; return q && sectionAt(...q) ? q : null } const m = /^(\d\d):(\d\d)([A-EV-Z])$/.exec(a || ''); if (!m) return null; const i = 'ABCDE'.indexOf(m[3]), sx = (+m[2] - 42) * 2, sz = i >= 0 ? VOID_Z + i : -VOID_Z - 1 - 'VWXYZ'.indexOf(m[3]); return +m[1] < DECKS && Math.abs(sx) <= SX + 1 ? [Math.max(-SX, Math.min(SX, sx)), +m[1], sz] : null }
export const sectionName = (sx, sy, sz) => districtOf(sx, sy, sz).toUpperCase() + ' ' + sectionCode(sx, sz)

// What became of a place. rust, grow, grime scale the shader layers; the rest drives the room builder.
export const COND = {
  kept: { rust: .1, grow: .03, grime: .12, wet: .1, flesh: 0, plants: .02, lit: .93, broken: .08, debris: .05 },
  worn: { rust: .5, grow: .3, grime: .5, wet: .4, flesh: 0, plants: .28, lit: .62, broken: .5, debris: .6 },
  green: { rust: .7, grow: 1.6, grime: .75, wet: .8, flesh: 0, plants: 1.15, lit: .5, broken: .9, debris: .8 },
  foul: { rust: 1.1, grow: 1, grime: 1.7, wet: 1.3, flesh: 1, plants: .9, lit: .34, broken: 1.5, debris: 1.6 }
}
export function sectorCondition(sx, sy, sz) {
  if (SHIP) return sectionAt(sx, sy, sz)?.cond || 'worn'
  if (nearStart(sx, sy, sz, 1, 0)) return 'worn'
  if (sz >= -VOID_Z && sz < VOID_Z) return 'green'
  const w = { kept: 2.6, worn: 4.4, green: 2.4, foul: 1.8 }, d = districtOf(sx, sy, sz)
  if (d === 'farm') w.green += 5; if (d === 'medical' || d === 'command') w.kept += 2; if (d === 'engineering') w.foul += 1.4; if (d === 'cargo') w.worn += 3
  if (floodAt(sx, sy, sz)) { w.kept = 0; w.foul += 1 }
  const k = OPT.decay; if (k !== 1) { w.kept /= Math.max(.05, k); w.green *= k; w.foul *= k }
  return new Rng(hash(sx >> 1, sy >> 1, sz, 91)).weighted(w)
}
// Something has moved into some of the foul sections. A pure function too, so what they leave behind can spill into the next section.
export const nestAt = (sx, sy, sz) => SHIP ? sectionAt(sx, sy, sz)?.nest !== undefined : !nearStart(sx, sy, sz, 2, 1, 1) && !floodAt(sx, sy, sz) && sectorCondition(sx, sy, sz) === 'foul' && hashf(sx, sy, sz, 95) < .6 * OPT.creatures
// Water has run down for a century and gathers in the bilges, the lowest decks. Every section there is walled off from the next by
// watertight doors that shut by themselves when the water came, so each holds its own level. The rows along the Hollow stay dry.
export const DEEP = 2.3 // over his head, and nearly up to the tops of the doors: he has to dive to get from room to room
export const FLOOD = .28, COAMING = .34
export const bilgeTop = () => SHIP ? 0 : OPT.water ? Math.max(1, Math.round(2 * OPT.water)) : 0 // decks below this one can hold water
export const floodAt = (sx, sy, sz) => SHIP ? basinAt(sx, sy) : sy < bilgeTop() && sy >= 0 && rowOf(sz) > 0 && !(sz >= -VOID_Z && sz < VOID_Z) && sz >= -HULL_Z - 1 && sz <= HULL_Z && Math.abs(sx) <= SX
export function levelAt(sx, sy, sz) { // metres of water when he first comes there
  if (!floodAt(sx, sy, sz)) return 0; if (SHIP) return basinLevel(); const h = hashf(sx, sy, sz, 97); return sy ? h < .45 ? 0 : FLOOD : h < .2 ? 0 : h < .42 ? FLOOD : h < .66 ? .55 : h < .84 ? .95 : DEEP
}
const DRY = ['ladder', 'bridge', 'station', 'tram', 'overlook', 'lift'] // above the lowest deck a sill keeps water out of the ladder shafts
export const wetRoom = r => !!r && !r.den && (!DRY.includes(r.type) || r.type === 'ladder' && r.cy === 0) && floodAt(secX(r.cx), r.cy, secZ(r.cz))
// One lift shaft from top to bottom in every sixth section along the Hollow. The cab is the same room on every deck.
export const liftAt = (sx, sz) => !SHIP && (sz === VOID_Z || sz === -VOID_Z - 1) && mod(sx, 6) === 1 && Math.abs(sx) <= SX
export const liftStops = (sx, sy, sz) => SHIP ? !!sectionAt(sx, sy, sz)?.rooms.some(r => r.type === 'lift') : sy === 25 || sy < 2 || hashf(sx, sy, sz, 131) > .12
export const coldRoom = r => r.type === 'freezer' && hashf(r.seed, 141) < .7 && !wetRoom(r) // seven in ten still run
export const nameOf = r => r.odd > 1 ? 'UNLISTED' : r.pump ? r.name || 'PUMP ROOM' : r.name || ROOMNAME[r.type]
const NEXT = { kept: ['worn', 'worn', 'green'], worn: ['kept', 'kept', 'green', 'foul'], green: ['worn', 'worn', 'foul'], foul: ['green', 'worn', 'worn'] }
export function conditionOf(room) { // single rooms can differ from the corridor outside: somebody sealed a door in time, or did not
  const sx = secX(room.cx), sz = secZ(room.cz), c = sectorCondition(sx, room.cy, sz); if (room.type === 'lift' || room.type === 'tram') return 'worn'; if (room.type === 'core') return 'kept'; if (room.odd) return hashf(room.seed, 92) < .5 ? 'kept' : 'worn'; if (room.kept && (!room.start || hisBay(room)) || room.sealed) return 'kept'; if (room.type === 'freezer') return coldRoom(room) ? 'kept' : 'foul'; if (room.den) return 'worn'; if (room.nest) return 'foul'
  if (room.cond) return room.cond; if (['corridor', 'bridge', 'ladder', 'overlook', 'station', 'duct'].includes(room.type)) return c
  if (room.type === 'arbor') return 'green'
  if (room.type === 'garden') return c === 'foul' ? 'foul' : 'green'
  return hashf(room.seed, 92) < .24 ? NEXT[c][hash(room.seed, 93) % NEXT[c].length] : c
}
// Transfer plates: about one in sixty sections has one, in the dry and away from the nests, plus one straight above where he wakes.
const padCache = new Map()
export function padsIn(bx, by, side) { // blocks of 4 sections, 3 decks and one side of the ship
  const k = bx + ',' + by + ',' + side; let P = padCache.get(k); if (P) return P; P = []
  for (let n = 0; n < Math.ceil(OPT.pads); n++) if (OPT.pads >= 1 || hashf(bx, by, side, 121) < OPT.pads) for (let t = 0; t < 8; t++) {
    const h = hash(bx, by, side, 122 + n, t), x = bx * 4 + h % 4, y = by * 3 + (h >>> 4) % 3, z = (h >>> 8) % (HULL_Z - VOID_Z + 1) + (side ? VOID_Z : -HULL_Z - 1)
    if (Math.abs(x) <= SX && y < DECKS && !floodAt(x, y, z) && !nestAt(x, y, z)) { P.push([x, y, z]); break }
  }
  if (OPT.pads && bx === 0 && by === 8 && side) P.push([0, 26, VOID_Z]); padCache.set(k, P); return P
}
export const padAt = (sx, sy, sz) => !SHIP && !(sz >= -VOID_Z && sz < VOID_Z) && padsIn(sx >> 2, Math.floor(sy / 3), sz >= 0 ? 1 : 0).some(p => p[0] === sx && p[1] === sy && p[2] === sz)
// Tram stops: every fourth sector along both walls of the Hollow, on every fifth deck.
export const isStation = (sx, sy, sz) => SHIP ? !!sectionAt(sx, sy, sz)?.rooms.some(r => r.type === 'station') : sy > 0 && mod(sx, 4) === 2 && mod(sy, 5) === 4 && // one deck under the footbridges, and never in their sections
   Math.abs(sx) <= SX && (sz === VOID_Z || sz === -VOID_Z - 1)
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

// What walks the ship keeps to its own few sections: three along the ship, two deep, on one deck. A pure function, so it is the same ones every time.
export const beatOf = (sx, sy, sz) => [Math.floor((sx + 1) / 3), sy, sz >= 0 ? 1 : 0, rowOf(sz) >> 1]
export function walkersAt(bx, sy, side, row) { // kinds, or none
  if (row < 0 || sy < bilgeTop() || starts().some(([x, y, z]) => beatOf(x, y, z).join() === [bx, y, side, row].join() && Math.abs(sy - y) <= 1)) return []; const h = hashf(bx, sy, side, row, 251), p = .14 * OPT.walkers; if (h >= p) return []
  return Array.from({ length: h < p * .16 ? 2 : 1 }, (_, i) => { const k = hashf(bx, sy, side * 8 + row, 252 + i); return k < .56 ? 'lean' : k < .82 ? 'pale' : 'old' })
}
