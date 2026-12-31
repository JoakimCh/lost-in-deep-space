// Checks the plan of the new ship (src/plan) without a browser: node tools/plan.mjs [first seed] [how many ships]
// Every room must be reachable, also without lifts; nothing may overlap; what the ship cannot do without must be there;
// robots must get home.
import { planShip, LIMITS } from '../src/plan/planner.js'
import { VOID } from '../src/plan/cells.js'
import { drowned } from '../src/plan/basin.js'
import { ROOMS, FEATURES } from '../src/plan/aboard.js'

const [first = 1, count = 40] = process.argv.slice(2).map(Number)
const bad = []
const start = Date.now()
let basins = 0
let tunnels = 0
let lofts = 0
let rooms = 0
let slowest = 0
let away = 0
let bays = 0
let trams = 0
let over = 0
let cells = 0
const SIZES = [{}, { length: 60, width: 15, decks: 2 }, { length: 72, width: 17, decks: 3 }, { length: 120, width: 21,
  decks: 6 }, { length: 66, width: 27, decks: 2 }, { length: 150, width: 15, decks: 4 }, { length: 180, width: 27,
  decks: 9 }, { length: 60, width: 19, decks: 9 }]

for (let k = 0; k < count; k++) {
  // the largest takes seconds, so once is enough
  const size = SIZES[k % SIZES.length]
  if (size.length === LIMITS.length[1] && k > SIZES.length) continue
  const o = { ...size, seed: first + k, without: Object.keys(FEATURES).filter((f, i) =>
    !FEATURES[f].extra && k >= SIZES.length && (k * 7 + i * 5) % 9 === 0
  ), extra: k % 5 === 4 ? ['fires'] : [] }
  const tell = what =>
    bad.push(`${what}: ${JSON.stringify(o)}`)
  const t = performance.now()
  let P
  try {
    P = planShip(o)
  } catch (e) {
    tell(e.stack.split('\n').slice(0, 2).join(' '))
    continue
  }
  slowest = Math.max(slowest, performance.now() - t)
  rooms += P.rooms.length
  if (P.reached < P.rooms.length) {
    tell(`${P.rooms.length - P.reached} rooms cannot be reached`)
  }
  if (P.climbable < P.rooms.length) {
    tell(`${P.rooms.length - P.climbable} rooms cannot be reached without a lift`)
  }
  for (const r of P.rooms) {
    for (let e = 0; e < r.tall; e++) {
      for (let x = r.x; x < r.x + r.width; x++) {
        for (let z = r.z; z < r.z + r.depth; z++) {
          if (P.own(x, z, r.deck + e) !== r.id || (P.get(x, z, r.deck + e) === VOID) !== e > 0) {
            tell(`${r.type} ${r.code} overlaps something`)
          }
        }
      }
    }
  }
  const has = new Set(P.rooms.map(r => r.type))
  for (const id of [...Object.keys(ROOMS).filter(id => ROOMS[id].vital), 'pods', 'lift']) {
    if (!has.has(id)) tell('no ' + ROOMS[id].name)
  }
  if (has.has('replicator') === o.without.includes('replicators')) tell('replicators')
  if (has.has('tram')) trams++
  tunnels += P.trunks.length
  lofts += P.air.used.reduce((n, u) => n + (u > 0), 0)
  for (const r of P.rooms) {
    if (r.state === 'burnt' && !o.extra.length) tell('a burnt room nobody asked for')
  }
  for (const r of P.rooms) {
    if (r.type === 'bots') {
      bays++
      if (P.crawl.hatches.find(h => h.bay === r.id)?.room !== r.id) away++
    }
  }
  const goal = new Set(P.crawl.runs.map(q => q.from))
  for (const h of P.crawl.hatches) {
    if (h.kind !== 'bay' && !goal.has(h.cell) && !P.crawl.runs.some(q => q.to === h.cell)) {
      tell(`hatch ${h.name} leads nowhere`)
    }
  }
  P.crawl.used.forEach((u, a) => {
    if (u) {
      cells++
      if (P.crawl.over(a)) over++
    }
  })
  for (const n of P.power.nodes) {
    if (n.kind !== 'reactor' && n.parent < 0) tell(`${n.kind} ${n.name} hangs on nothing`)
  }
  if (P.basin) {
    basins++
    for (const q of P.doors) {
      if (!q.deck && q.kind !== 'bulkhead') {
        const a = P.rooms[P.own(q.x, q.z, 0)]
        const b = P.rooms[q.axis ? P.own(q.x, q.z + 1, 0) : P.own(q.x + 1, q.z, 0)]
        if (a && b && drowned(P, a) !== drowned(P, b)) {
          tell(`water would run out from ${a.type} to ${b.type}`)
        }
      }
    }
    if (P.rooms[P.basin.pump].type !== 'bilge') tell('no bilge pump')
  }
  const wired = new Set(P.ends.filter(e => e.line === 'network').map(e => e.room))
  for (const r of P.rooms) {
    if (r.type !== 'corridor' && r.type !== 'server' && r.shaft === undefined && !wired.has(r.id)) {
      tell(`${r.type} ${r.id} has no network`)
    }
  }
}

const same = JSON.stringify(planShip({ seed: first }).rooms) === JSON.stringify(planShip({ seed: first }).rooms)
if (!same) bad.push('the same seed gives two ships')

console.log(
  `${rooms} rooms, slowest ship ${Math.round(slowest)} ms, all in ${
    Date.now() - start
  } ms. ${trams} with a tram, ${basins} with water below. ${tunnels} large air tunnels, ${
    lofts * 4
  } m of small ones. ${bays} robot bays, ${away} of them on the other side of the corridor from the crawlway. The crawlway is cut by a doorway in ${
    Math.round(100 * over / cells)
  } % of its cells.`
)

console.log(bad.length ? `FAIL, ${bad.length}\n` + bad.slice(0, 25).join('\n') : 'All ships are fine')
process.exit(bad.length ? 1 : 0)
