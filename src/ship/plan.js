// The plan of the ship: what each part was for, and what has become of it. Everything here is a pure function of position.
import { hash, hashf, Rng, SX, VOID_Z } from './core.js'

export const DISTRICTS = { // rooms, sign colour (linear), wall paints
  habitat: { rooms: { quarters: 7, washroom: 2, galley: 2, lounge: 2, closet: 1, storage: 1, chapel: .5 }, col: [.55, .27, .05], walls: [[.95, .9, .76], [.86, .74, .56]] },
  medical: { rooms: { medbay: 5, lab: 2, cryo: 2, washroom: 1, office: 1, storage: 1 }, col: [.5, .07, .06], walls: [[1.02, 1.04, 1], [.72, .88, .84]] },
  engineering: { rooms: { engine: 4, utility: 5, workshop: 3, control: 2, storage: 1 }, col: [.62, .17, .02], walls: [[.62, .64, .62], [.74, .6, .42]] },
  science: { rooms: { lab: 5, server: 3, office: 2, control: 1, hydro: 1 }, col: [.05, .17, .42], walls: [[.85, .89, .92], [.6, .68, .76]] },
  farm: { rooms: { hydro: 7, storage: 2, utility: 1, galley: 1, lab: 1 }, col: [.07, .3, .08], walls: [[.8, .86, .68], [.62, .72, .6]] },
  cargo: { rooms: { storage: 7, workshop: 2, utility: 2, office: 1 }, col: [.3, .19, .08], walls: [[.7, .64, .5], [.58, .58, .56]] },
  command: { rooms: { control: 4, office: 3, server: 3, quarters: 1, lounge: 1, chapel: .4 }, col: [.2, .08, .3], walls: [[.88, .86, .82], [.56, .58, .66]] }
}
const mod = (a, n) => ((a % n) + n) % n
// Rows run outward from the Hollow: people live by the view, freight and engines sit against the hull, low down and aft.
export const rowOf = sz => sz >= 0 ? sz - VOID_Z : -VOID_Z - 1 - sz
const BY_ROW = [
  { habitat: 6, medical: 2, farm: 2, command: 1 }, { habitat: 3, medical: 2, science: 2, farm: 2 },
  { farm: 3, science: 3, cargo: 2, habitat: 1 }, { engineering: 3, cargo: 3, science: 1, farm: 1 }, { engineering: 4, cargo: 4 }
]
export function districtOf(sx, sy, sz) {
  if (sz >= -VOID_Z && sz < VOID_Z) return 'habitat'
  const bx = sx >> 1, by = sy >> 2; if (bx === 0 && by === 6 && sz === VOID_Z) return 'habitat'
  const w = { ...BY_ROW[Math.min(4, rowOf(sz))] }
  if (sy < 14) { w.engineering = (w.engineering || 0) + 4; w.cargo = (w.cargo || 0) + 3 } if (sy > 46) w.command = (w.command || 0) + 6
  if (sx < -SX * .6) w.engineering = (w.engineering || 0) + 6
  return new Rng(hash(bx, by, sz, 77)).weighted(w)
}
// "FARM 42C": the number grows towards the bow, the letter is the row (A to E starboard, V to Z port).
export const sectionCode = (sx, sz) => String((sx >> 1) + 42).padStart(2, '0') + (sz >= 0 ? 'ABCDE'[sz - VOID_Z] : 'VWXYZ'[-VOID_Z - 1 - sz])
export const sectionName = (sx, sy, sz) => districtOf(sx, sy, sz).toUpperCase() + ' ' + sectionCode(sx, sz)

// What became of a place. rust, grow, grime scale the shader layers; the rest drives the room builder.
export const COND = {
  kept: { rust: .1, grow: .03, grime: .12, wet: .1, flesh: 0, plants: .02, lit: .93, broken: .08, debris: .05 },
  worn: { rust: .5, grow: .3, grime: .5, wet: .4, flesh: 0, plants: .28, lit: .62, broken: .5, debris: .6 },
  green: { rust: .7, grow: 1.6, grime: .75, wet: .8, flesh: 0, plants: 1.15, lit: .5, broken: .9, debris: .8 },
  foul: { rust: 1.1, grow: 1, grime: 1.7, wet: 1.3, flesh: 1, plants: .9, lit: .34, broken: 1.5, debris: 1.6 }
}
export function sectorCondition(sx, sy, sz) {
  if (sx === 0 && sz === VOID_Z && sy === 25) return 'worn'
  if (sz >= -VOID_Z && sz < VOID_Z) return 'green'
  const w = { kept: 2.6, worn: 4.4, green: 2.4, foul: 1.8 }, d = districtOf(sx, sy, sz)
  if (d === 'farm') w.green += 5; if (d === 'medical' || d === 'command') w.kept += 2; if (d === 'engineering') w.foul += 1.4; if (d === 'cargo') w.worn += 3
  return new Rng(hash(sx >> 1, sy >> 1, sz, 91)).weighted(w)
}
const NEXT = { kept: ['worn', 'worn', 'green'], worn: ['kept', 'kept', 'green', 'foul'], green: ['worn', 'worn', 'foul'], foul: ['green', 'worn', 'worn'] }
export function conditionOf(room) { // single rooms can differ from the corridor outside: somebody sealed a door in time, or did not
  const sx = Math.floor(room.cx / 12), sz = Math.floor(room.cz / 12), c = sectorCondition(sx, room.cy, sz); if (room.kept) return 'kept'
  if (['corridor', 'bridge', 'ladder', 'overlook', 'station'].includes(room.type)) return c
  if (room.type === 'garden') return c === 'foul' ? 'foul' : 'green'
  return hashf(room.seed, 92) < .24 ? NEXT[c][hash(room.seed, 93) % NEXT[c].length] : c
}
// Tram stops: every fourth sector along both walls of the Hollow, on every fifth deck.
export const isStation = (sx, sy, sz) => mod(sx, 4) === 0 && mod(sy, 5) === 0 && Math.abs(sx) <= SX && (sz === VOID_Z || sz === -VOID_Z - 1)
export const ROOMNAME = {
  corridor: '', quarters: 'BUNKS', washroom: 'WASHROOM', galley: 'GALLEY', lounge: 'LOUNGE', closet: 'LOCKER', shaftroom: 'SHAFT', storage: 'STORES', utility: 'UTILITY', medbay: 'MEDBAY', lab: 'LAB', office: 'OFFICE',
  engine: 'ENGINES', workshop: 'WORKSHOP', control: 'CONTROL', server: 'SERVERS', hydro: 'GROW BAY', ladder: 'LADDER', overlook: 'LOOKOUT', observation: 'VIEWPORT', bridge: 'BRIDGE', reactor: 'REACTOR', machinehall: 'MACHINE HALL', garden: 'GARDEN', station: 'TRAM', chapel: 'CHAPEL', cryo: 'SUSPENSION'
}
