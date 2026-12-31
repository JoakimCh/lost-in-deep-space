// Does every room have what it asked for, and nothing it did not get? Builds rooms of the planned ship and compares
// them with the manifest (src/plan/manifest.js):
// no thing that needs water, a drain, coolant or air stands where the plan lays none, every request was laid, and what
// hangs in the corridors against fire and every window between a room and a corridor is there.
//   node tools/fit.mjs [0 to 4: which fifth of the rooms] [low]     must say 0 wrong
import { planShip } from '../src/plan/planner.js'
import { usePlan, allRooms, linesAt, PLAN as P } from '../src/ship/sections.js'
import { panesOf } from '../src/ship/layout.js'
import { buildRoom } from '../src/ship/rooms.js'
import { PROPS } from '../src/ship/props.js'
import { supplied, needs } from '../src/plan/manifest.js'
import { SOURCES } from '../src/plan/aboard.js'

const part = +process.argv[2] || 0
const low = process.argv.includes('low') ? 2 : 0
let bad = 0
let rooms = 0
let things = 0
const say = t => {
  if (bad++ < 25) console.log(t)
}
usePlan(planShip())
let now = null
let has = null

for (const n in PROPS) {
  if (needs(n)) {
    const f = PROPS[n]
    PROPS[n] = function(...a) {
      if (now?.has) {
        things++
        if (!supplied(n, has)) {
          say(`${now.id} (${now.sort || now.type}): ${n} without ${needs(n)}`)
        }
      }
      return f.apply(this, a)
    }
  }
}

const laid = new Map()
for (const e of P.ends) {
  ;(laid.get(e.room) || laid.set(e.room, new Set()).get(e.room)).add(e.line)
}

for (const r of P.rooms) {
  if (r.shaft === undefined) {
    for (const l of r.asks.lines) {
      if (SOURCES[l] !== r.type /* it comes from there */ && !laid.get(r.id)?.has(l)) {
        say(`${r.type} ${r.id} asked for ${l} and did not get it`)
      }
    }
  }
}

const live = new Set(P.lines.power.flatMap(e => [e.cell, e.parent]))

for (const r of P.rooms) {
  if (r.type !== 'corridor' && r.shaft === undefined) {
    let ok = false
    for (let x = r.x; x < r.x + r.width; x++) {
      for (let z = r.z; z < r.z + r.height; z++) ok ||= live.has(P.at(x, z, r.deck))
    }
    if (!ok) say(`no power cable to ${r.type} ${r.id}`)
  }
}

for (const e of P.ends) {
  const L = linesAt(e.cell % P.cellsLong, Math.floor(e.cell / P.cellsLong) % P.cellsWide,
    Math.floor(e.cell / P.cellsLong / P.cellsWide))
  if (!L?.[e.line]) say(`no ${e.line} at the end of its line in ${P.rooms[e.room].type}`)
}

const glass = new Set(allRooms().flatMap(r => panesOf(r).map(d => d.key)))

for (const w of P.panes) {
  if (!glass.delete(`${w.x},${w.deck},${w.z},${w.axis ? 'z' : 'x'}`)) {
    say(`no window where the blueprint has one: ${w.x},${w.deck},${w.z}`)
  }
}

for (const k of glass) say(`window at ${k} is not on the blueprint`)
let i = 0

for (const r of allRooms()) {
  if (i++ % 5 === part || r.pump || r.kiosks || r.trails || r.sort === 'replicator') {
    now = r
    has = new Set(r.has)
    rooms++
    const d = buildRoom(r, 1, false, low || 1)
    if (r.mounts?.filter(m => m.kind === 'lines').length > d.uses.filter(u => u.what === 'lines').length) {
      say(`${r.id}: no board for the coloured lines`)
    }
    if (r.kiosks?.length > d.uses.filter(u => u.what === 'kiosk').length) {
      say(`${r.id}: a kiosk is missing`)
    }
    if (r.pump && !d.uses.some(u => u.what === 'sump' || u.type === 'sump')) {
      say(`${r.id}: no bilge pump`)
    }
    if (r.sort === 'replicator' && !r.den && !r.nest && !r.odd && !r.sealed &&
      !d.uses.some(u => u.type === 'replicator'))
    {
      say(`${r.id}: no replicator`)
    }
    for (const kind of ['hose', 'extinguisher']) {
      const want = (r.mounts || []).filter(m => m.kind === kind).length +
        (kind === 'extinguisher' && r.must?.includes(kind) && !r.den ? 1 : 0)
      const got = d.uses.filter(u =>
        u.what === (kind === 'hose' ? 'firehose' : kind) || kind === 'extinguisher' && u.label === 'An empty bracket'
      ).length
      if (want !== got)
        say(`${r.id}: ${want} ${kind} on the blueprint, ${got} on the wall`)
    }
    for (const kind of ['firstaid', 'eyewash']) {
      if (r.must?.includes(kind) && !r.den &&
        !d.uses.some(u => u.what === kind || kind === 'firstaid' && u.label === 'A pale square on the wall'))
      {
        say(`${r.id} (${r.sort || r.type}): no ${kind}, which the regulations want`)
      }
    }
  }
}

console.log(`${rooms} rooms, ${things} things that need a line, ${bad} wrong`)
process.exit(bad ? 1 : 0)
