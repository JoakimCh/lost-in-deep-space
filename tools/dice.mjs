// Is a room furnished the same on a phone as on a computer? Builds rooms both ways, without a browser, and names the line where the dice part.
//   node tools/dice.mjs                      check
//   node tools/dice.mjs new [0 to 8]          every ninth room of the planned ship
//   node tools/dice.mjs find quarters pegs   which rooms of that type hold a use of that kind
import { layout } from '../src/ship/layout.js'
import { buildRoom } from '../src/ship/rooms.js'
import { Rng } from '../src/ship/core.js'
import { usePlan, allRooms } from '../src/ship/sections.js'
import { planShip } from '../src/plan/planner.js'
const [mode, type, what] = process.argv.slice(2), NEAR = [[0, 25, 2], [0, 25, 3], [1, 25, 2], [0, 24, 2], [1, 24, 2], [0, 26, 2], [0, 23, 2], [1, 25, 6], [0, 24, 6], [-1, 26, 6], [0, 24, 4], [-1, 25, 6], [4, 38, -7], [-2, 25, 2]]
if (mode === 'new') usePlan(planShip())
const rooms = mode === 'new' ? allRooms().filter((r, i) => i % 9 === +(type || 0)) : NEAR.flatMap(q => layout(...q).rooms), sig = d => JSON.stringify([d.items?.map(i => [i.t, i.p]), d.uses.map(u => [u.t, u.what, u.p?.map(v => +v.toFixed(2))]), d.colliders.length])
if (mode === 'find') { for (const r of rooms) if (r.type === type) { const d = buildRoom(r), u = d.uses.filter(u => u.what === what || u.t === what); if (u.length) console.log(r.id, d.size.join(' x '), u.map(u => u.p.map(v => v.toFixed(1)).join()).join('  ')) } process.exit() }
if (mode !== 'new') { // and three of every type of room that is not in those sections (stations, docks, great halls ...)
  const n = {}; for (const r of rooms) n[r.type] = (n[r.type] || 0) + 1; for (let i = 0, t = performance.now(); i < 6000 && performance.now() - t < 25000; i++) { const q = [(i * 7) % 61 - 30, (i * 13) % 60, (i * 5) % 14 - 7]; for (const r of layout(...q).rooms) if ((n[r.type] || 0) < 3) { n[r.type] = (n[r.type] || 0) + 1; rooms.push(r) } }
}
Error.stackTraceLimit = 9; let log = null; const f = Rng.prototype.f, apart = Rng.prototype.apart
Rng.prototype.f = function () { if (log) log.push(new Error().stack.split('\n').slice(2).map(l => (l.match(/(\w+\.js:\d+):\d+/) || [])[1]).filter(l => l && !/^core/.test(l)).slice(0, 4).join(' < ') + '#' + this.s); return f.call(this) }
Rng.prototype.apart = function (g) { return apart.call(this, () => { const was = log; log = null; g(); log = was }) } // in there they may differ
const at = new Map(); let bad = 0
for (const r of rooms) { const full = sig(buildRoom(r, 1)), low = [1, 2].find(q => sig(buildRoom(r, .4, false, q)) !== full) /* simple and simplest shapes (gfx.js) */; if (!low) continue; bad++; const run = (d, q) => { const l = log = []; buildRoom(r, d, false, q); log = null; return l }, A = run(1, 0), B = run(.4, low); let i = 0; const s = q => q?.split('#')[1], n = q => q?.split('#')[0]; while (i < A.length && s(A[i]) === s(B[i])) i++; const k = `after ${n(A[i - 1])}:  ${n(A[i])}  |  ${n(B[i])}`; at.set(k, [...(at.get(k) || []), `${r.type} ${r.id}`]) }
console.log(`${rooms.length} rooms, ${bad} differ`); for (const [k, v] of at) console.log(v.length, v[0], k); process.exitCode = bad ? 1 : 0
