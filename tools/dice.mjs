// Is a room furnished the same on a phone as on a computer? Builds rooms both ways, without a browser, and names the
// line where the dice part.
//   node tools/dice.mjs [0 to 8]             every ninth room, beginning at that one
//   node tools/dice.mjs find quarters pegs   which rooms of that type hold a use of that kind
import { buildRoom } from '../src/ship/rooms.js'
import { Dice } from '../src/lib/chance.js'
import { usePlan, allRooms } from '../src/ship/sections.js'
import { planShip } from '../src/plan/planner.js'

const [mode, type, what] = process.argv.slice(2)
usePlan(planShip())
const rooms = allRooms().filter((r, i) => mode === 'find' || i % 9 === +(mode || 0))
const sig = d =>
  JSON.stringify([d.items?.map(i => [i.type, i.pos]), d.uses.map(u => [u.type, u.what, u.pos?.map(v => +v.toFixed(2))]),
    d.colliders.length])

if (mode === 'find') {
  for (const r of rooms) {
    if (r.type === type) {
      const d = buildRoom(r)
      const u = d.uses.filter(u => u.what === what || u.type === what)
      if (u.length) {
        console.log(r.id, d.size.join(' x '), u.map(u => u.pos.map(v => v.toFixed(1)).join()).join('  '))
      }
    }
  }
  process.exit()
}

Error.stackTraceLimit = 9
let log = null
const f = Dice.prototype.random
const apart = Dice.prototype.apart

Dice.prototype.random = function() {
  if (log) {
    log.push(
      new Error().stack.split('\n').slice(2).map(l => (l.match(/(\w+\.js:\d+):\d+/) || [])[1]).filter(l =>
        l && !/^chance/.test(l)
      ).slice(0, 4).join(' < ') + '#' + this.state
    )
  }
  return f.call(this)
}

// in there they may differ
Dice.prototype.apart = function(g) {
  return apart.call(this, () => {
    const was = log
    log = null
    g()
    log = was
  })
}

const at = new Map()
let bad = 0

for (const r of rooms) {
  const full = sig(buildRoom(r, 1))
  const low = [1, 2].find(q => sig(buildRoom(r, .4, false, q)) !== full) /* simple and simplest shapes (gfx.js) */
  if (!low) continue
  bad++
  const run = (d, q) => {
    const l = log = []
    buildRoom(r, d, false, q)
    log = null
    return l
  }
  const A = run(1, 0)
  const B = run(.4, low)
  let i = 0
  const s = q => q?.split('#')[1]
  const n = q => q?.split('#')[0]
  while (i < A.length && s(A[i]) === s(B[i])) i++
  const k = `after ${n(A[i - 1])}:  ${n(A[i])}  |  ${n(B[i])}`
  at.set(k, [...(at.get(k) || []), `${r.type} ${r.id}`])
}

console.log(`${rooms.length} rooms, ${bad} differ`)
for (const [k, v] of at) console.log(v.length, v[0], k)
process.exitCode = bad ? 1 : 0
