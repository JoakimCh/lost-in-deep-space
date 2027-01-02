// Are the files of the rooms (src/rooms) in order? And does the ship have such a room?
//   node tools/rooms.mjs            all of them. Must say 0 wrong
//   node tools/rooms.mjs pottery    this one too: where it lies on the usual ship, and what the planner gave it
import { readdirSync } from 'node:fs'
import { KINDS, PLANNED, VARIANTS } from '../src/rooms/index.js'

const S = '../src/ship/'
await import(S + 'rooms.js')
const { MATERIAL: M } = await import(S + 'geo.js')
const { PROPS } = await import(S + 'props.js')
const { MIDDLE } = await import(S + 'middle.js')
const { CROPS } = await import(S + 'crops.js')
const { ZONES } = await import('../src/plan/aboard.js')
const TOP =
  'sign group letter enter notes never rattles crumbs ring rank plan windows highWindows bays hurts burns drain floor walls lamps light door lining wall centre behind moss steam steamLeft lush posters screens loot toy tapes seeds bobble crowbar tracker rail robots sight stack camera worth cosy common pages kinds sorts pieces'
    .split(' ')
const SORT = 'plan wall centre middle lamps crop farm wares as kinds'.split(' ')
const PLAN =
  'never busy work crew food street name zone size tall once per every but fill most level vital optional likes hull view front with inside open bare beds comfort sleepers wood damp light uses feeds fire glass dry splash hurts loud quiet'
    .split(' ')
const LAMPS = 'warm cold green red sodium'.split(' ')
let wrong = 0

const no = (file, text) => {
  wrong++
  console.log(`src/rooms/${file}.js: ${text}`)
}

const near = (w, L) => {
  const far = (a, b) => {
    const d = [...Array(b.length + 1).keys()]
    for (let i = 1; i <= a.length; i++) {
      let p = d[0]
      d[0] = i
      for (let j = 1; j <= b.length; j++) {
        const t = d[j]
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1]))
        p = t
      }
    }
    return d[b.length]
  }
  const [best] = L.map(x => [far(w, x), x]).sort((a, b) => a[0] - b[0])
  return best && best[0] < 4 ? ` Did you mean ${best[1]}?` : ''
}

const keys = (f, o, L, where) => {
  for (const k in o) {
    if (!L.includes(k)) no(f, `nobody reads "${k}"${where}.${near(k, L)}`)
  }
}

const things = (f, o, where) => {
  for (const n in o || {}) {
    if (!PROPS[n] && !MIDDLE[n] && !['hydro2', 'crop', 'wares', 'tree' /* growth.js */].includes(n)) {
      no(f, `there is no furniture called "${n}"${where}.${near(n, Object.keys(PROPS))}`)
    }
    if (!(o[n] > 0)) {
      no(f, `"${n}"${where} needs a number above 0: how often, next to the others`)
    }
  }
}

const plan = (f, p, where) => {
  keys(f, p, PLAN, where)
  if (!ZONES[p.zone]) {
    no(f, `the zone${where} must be one of ${Object.keys(ZONES).join(', ')}`)
  }
  if (!(p.size?.length === 2)) no(f, `size${where} must be two numbers, in cells of 4 m`)
  for (const k of p.with || []) {
    if (!PLANNED[k]) {
      no(f, `it wants a "${k}" with it${where}, which is no room.${near(k, Object.keys(PLANNED))}`)
    }
  }
}

const vary = (f, v, where) => {
  keys(f, v, SORT, where)
  things(f, v.wall, where)
  things(f, v.centre, where)
  for (const l of v.lamps || []) {
    if (!LAMPS.includes(l)) {
      no(f, `there is no lamp called "${l}"${where}: ${LAMPS.join(', ')}`)
    }
  }
  if (v.crop && !CROPS[v.crop]) no(f, `there is no crop called "${v.crop}"${where}`)
  if (v.as && !KINDS[v.as]) no(f, `there is no room called "${v.as}"${where}`)
  for (const k in v.kinds) vary(f, v.kinds[k], ` in "${k}"`)
}

for (const f of readdirSync(new URL('../src/rooms/', import.meta.url)).map(f => f.replace('.js', ''))) {
  if (f !== 'index' && !KINDS[f]) {
    no(f, 'not in src/rooms/index.js, so the ship does not know it')
  }
}

for (const [f, k] of Object.entries(KINDS)) {
  keys(f, k, TOP, '')
  if (k.sign === undefined && k.plan) no(f, 'no sign: what stands over the door')
  if (!k.group && k.plan) no(f, 'no group: what colour it has on the map')
  for (const w of ['floor', 'walls']) {
    if (M[k[w]] === undefined) no(f, `${w}: there is no material called "${k[w]}"`)
  }
  vary(f, { wall: k.wall, centre: k.centre, lamps: k.lamps, kinds: k.kinds }, '')
  if (k.plan) plan(f, k.plan, '')
  for (const s in k.sorts) {
    if (!k.sorts[s].plan) {
      no(f, `"${s}" has no plan, so it lies nowhere`)
    } else {
      plan(f, k.sorts[s].plan, ` in "${s}"`)
    }
    vary(f, k.sorts[s], ` in "${s}"`)
  }
  for (const [n, p] of Object.entries(k.pieces || {})) {
    if (n.slice(f.length + 1).includes('.')) no(f, `"${n}": no dot in the name of a piece`)
    if (!(p.size?.length === 3)) {
      no(f, `"${n}" needs a size: [wide, high, deep] in metres`)
    } else if (p.size[0] > 2.7) {
      no(f, `"${n}" is ${p.size[0]} m wide. A place along the wall is at most 2.7`)
    }
    if (typeof p.draw !== 'function') no(f, `"${n}" has no draw()`)
  }
}

console.log(
  `${Object.keys(KINDS).length} kinds of room, ${Object.keys(PLANNED).length} the planner can place, ${
    Object.keys(VARIANTS).length
  } variations, ${wrong} wrong`
)

const ask = process.argv[2]

if (ask) {
  const { allRooms, usePlan } = await import(S + 'sections.js')
  const { planShip } = await import('../src/plan/planner.js')
  const P = planShip()
  usePlan(P)
  const L = allRooms().filter(r => P.rooms[r.plan]?.type === ask || r.type === ask)
  if (!L.length) {
    console.log(
      PLANNED[ask]
        ? `The usual ship has no ${ask}. Too large, or no space left: try a smaller size, or once: 1 with vital: 1`
        : `There is no room called ${ask}`
    )
  }
  for (const r of L.slice(0, 8)) {
    const q = P.rooms[r.plan]
    console.log(
      `${ask}: room ${r.id} (${q.code}), deck ${q.deck}, ${r.width * 4} x ${r.depth * 4} m, ${q.state}, gets ${
        r.has.join(', ')
      }`
    )
  }
  if (L.length > 8) console.log(`and ${L.length - 8} more`)
}

process.exit(wrong ? 1 : 0)
