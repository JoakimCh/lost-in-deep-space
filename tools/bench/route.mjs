// The walk every speed test takes: always the same rooms in the same ship. `node tools/bench/route.mjs` shows it.
// Along the middle of corridors, a step into rooms beside them and a look around, then on, about 60 metres. Worked out
// from the plan of the ship, so it follows when the layout changes
import { doorsOf, layout } from '../../src/ship/layout.js'
import { CELL, DECK, secX, secZ } from '../../src/ship/core.js'
import { starts } from '../../src/ship/plan.js'
import { usePlan } from '../../src/ship/sections.js'
import { planShip } from '../../src/plan/planner.js'

usePlan(planShip())
const SHUT = new Set(['dead', 'stuck', 'fan', 'vent'])
const inside = (r, c) => c[0] >= r.cx && c[0] < r.cx + r.width && c[2] >= r.cz && c[2] < r.cz + r.depth && c[1] === r.cy

export function route(sec = starts()[0], far = 60) {
  const all = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([x, z]) =>
    layout(sec[0] + x, sec[1], sec[2] + z).rooms
  )
  const of = c => all.find(r => inside(r, c))
  const len = r => Math.max(r.width, r.depth) * CELL
  const ways = r =>
    doorsOf(r).filter(d => !SHUT.has(d.kind) && !d.lock && d.from[1] === d.to[1]).map(d => {
      const [me, ot] = inside(r, d.from) ? [d.from, d.to] : [d.to, d.from]
      return { key: d.key, to: of(ot), at: [(me[0] + ot[0] + 1) / 2 * CELL, (me[2] + ot[2] + 1) / 2 * CELL],
        dir: [Math.sign(ot[0] - me[0]), Math.sign(ot[2] - me[2])] }
    }).filter(d => d.to).sort((a, b) => a.key < b.key ? -1 : 1)
  let r =
    all.filter(r => r.type === 'corridor' && inSec(r, sec)).sort((a, b) => len(b) - len(a) || (a.id < b.id ? -1 : 1))[0]
  const mid = r => [(r.cx + r.width / 2) * CELL, (r.cz + r.depth / 2) * CELL]
  const P = []
  const seen = new Set()
  const rooms = []
  let sum = 0
  // the spot on its middle line beside p
  const go = (p, what) => {
    const o = P.at(-1)
    if (o) sum += Math.hypot(p[0] - o.p[0], p[1] - o.p[1])
    P.push({ p: [+p[0].toFixed(2), +p[1].toFixed(2)], ...what })
  }
  const along = (r, p) => {
    const m = mid(r)
    return r.width >= r.depth ? [p[0], m[1]] : [m[0], p[1]]
  }
  {
    const m = mid(r)
    go(r.width >= r.depth ? [r.cx * CELL + 2, m[1]] : [m[0], r.cz * CELL + 2])
  }
  while (sum < far && r) {
    seen.add(r.id)
    rooms.push(r.type)
    const W = ways(r)
    const here = () => P.at(-1).p
    const gap = d => Math.hypot(d.at[0] - here()[0], d.at[1] - here()[1])
    for (const d of W.filter(d =>
      d.to.type !== 'corridor' && !seen.has(d.to.id) &&
      !['ladder', 'lift', 'bridge', 'station', 'overlook'].includes(d.to.type)
    ).sort((a, b) => gap(a) - gap(b)).slice(0, 2)) {
      seen.add(d.to.id)
      rooms.push(d.to.type)
      go(along(r, d.at))
      go([d.at[0] + d.dir[0] * 1.3, d.at[1] + d.dir[1] * 1.3], { door: d.key, look: 1 })
      go(along(r, d.at))
    }
    const next = W.filter(d =>
      d.to.type === 'corridor' && !seen.has(d.to.id)
    ).sort((a, b) => len(b.to) - len(a.to) || gap(b) - gap(a))[0]
    if (!next)
      break
    go(along(r, next.at))
    go(next.at, { door: next.key })
    go(along(next.to, next.at))
    r = next.to
  }
  return { start: P[0].p, y: sec[1] * DECK, P, metres: Math.round(sum), rooms }
}

const inSec = (r, s) => secX(r.cx) === s[0] && secZ(r.cz) === s[2]

if (process.argv[1]?.endsWith('route.mjs')) {
  const q = route()
  console.log(q.metres + ' m:', q.rooms.join(', '))
  console.log(q.P.map(x => x.p.join(' ') + (x.look ? ' look' : '')).join(' | '))
}
