// What came after the plan: nobody drew these on it. Something has moved into the foulest corners, somebody hid in a
// closet, some doors lost their power with
// a room still behind them, and here and there lies a room that is on no list. Called once by usePlan() (sections.js),
// on the page and in every worker alike:
// all dice come from the seed. Rooms keep their place and their number, only what they are and how one gets in changes.
import { drowned } from '../plan/basin.js'
import { LEVELS } from '../plan/infest.js'
import { OPT } from './core.js'
import { serviceSide } from './crawlway.js'
import { DEPTH, ROOMY } from './odd.js'
import { diceFor } from '../lib/chance.js'
import { KINDS, those } from '../rooms/index.js'

const PLAIN = those('common') // rooms the ship has many of
const NONEST = ['corridor', 'ladder', 'stairs', 'station', 'tram', 'observation', 'lift', 'duct', 'fanroom', 'reactor',
  'cryo', 'armory', 'freezer', 'botbay']
const STEP = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// One person's five pages: cabin, work, meals, company, and a corner to be alone in. See game/lives.js.
const PAGES = [0, 1, 2, 3, 4].map(i => Object.keys(KINDS).filter(t => KINDS[t].pages?.includes(i)))

export function later(P, sections, starts, roomIn, link) {
  const all = [...sections]
  const taken = new Set(P.crawl.hatches.map(h => h.room))
  const near = S => starts.some(([x, y, z]) => y === S.sy && Math.abs(x - S.sx) < 2)
  const other = (d, q) => {
    const a = roomIn(...d.a)
    return a === q ? roomIn(...d.b) : a
  }
  const cut = (S, d) => {
    for (const c of [d.a, d.b]) {
      const q = roomIn(...c)
      q._doors.splice(q._doors.indexOf(d), 1)
    }
    for (const T of all) {
      const i = T.doors.indexOf(d)
      if (i >= 0) T.doors.splice(i, 1)
    }
  }
  const free = q =>
    q && q.h === 1 && !q.odd && !q.den && !q.sealed && !q.nest && !q.start && !q.first && !q.pump &&
    !drowned(P, P.rooms[q.plan]) && !q.lock && !taken.has(q.plan) && !P.rooms[q.plan].vital
  const leaf = q => free(q) && q._doors.length === 1 && ['door', 'stuck', 'open1'].includes(q._doors[0].kind)
  // A crawl hatch does not fit in the thick wall the robots' passage runs in
  const thick = q => {
    const d = q._doors[0]
    const n = other(d, q)
    if (n?.type !== 'corridor') return true
    const a = roomIn(...d.a) === n
    const x = d.a[0] !== d.b[0]
    return serviceSide(n) === (x ? 'x' : 'z') + (a ? 1 : 0)
  }
  // Nests: where the planner says something would settle (src/plan/infest.js), and how many the player asked for. It
  // spreads through the doors: q.infest is how near a room lies, q.hive the section the nest is in
  let left = Math.round(P.nests.usual * OPT.creatures)
  for (const id of P.nests.rooms) {
    if (left < 1) break
    const S = all.find(S => S.rooms.some(q => q.plan === id && q.type !== 'corridor'))
    const q = S?.rooms.find(q => q.plan === id)
    if (!q || S.nest !== undefined || near(S) || !free(q)) continue
    left--
    q.nest = 1
    S.nest = q.i
    const hive = [S.sx, S.sy, S.sz].join()
    let ring = [q]
    q.infest = 0
    for (const level of LEVELS) {
      const next = []
      for (const a of ring) {
        if (a.infest > level) continue
        a.infest = level
        a.hive = hive
        if (level > .6 && !a.start) a.cond = 'foul'
        for (const d of a._doors) {
          const n = other(d, a)
          if (n && !n.start && !n.kept && !drowned(P, P.rooms[n.plan]) && n.type !== 'tram' &&
            !((n.infest || 0) >= level))
          {
            next.push(n)
          }
        }
      }
      ring = next
    }
  }
  for (const S of all) {
    const r = diceFor('later', S.sx, S.sy, S.sz)
    const leaves = r.shuffle(S.rooms.filter(q => leaf(q) && PLAIN.has(q.type) && q.w * q.d > 1 && q.w * q.d < 13))
    const used = new Set()
    const calm = S.nest === undefined && !near(S)
    // A plant room with a hatch behind the pipes, and each hatch leads on to something stranger. Or an odd room behind
    // an ordinary door
    const become = (q, n) => {
      const T = DEPTH[n].filter(t => !used.has(t) && (!ROOMY.includes(t) || q.w > 1 && q.d > 1))
      q.type = r.pick(T.length ? T : ['quiet'])
      used.add(q.type)
      q.odd = n + 1
      delete q.sort
      delete q.name
      delete q.port
      delete q.ports
      delete q.out
    }
    const beside = q => {
      const out = []
      for (let z = q.cz; z < q.cz + q.d; z++) {
        for (let x = q.cx; x < q.cx + q.w; x++) {
          for (const [a, b] of STEP) {
            const p = roomIn(x + a, q.cy, z + b)
            if (p && p !== q && leaves.includes(p) && leaf(p)) out.push([x, z, x + a, z + b, p])
          }
        }
      }
      return out
    }
    if (calm && r.chance(Math.min(1, .3 * OPT.odd))) {
      for (const q of leaves) {
        let near = beside(q)
        let n = 1
        if (!near.length) continue
        q.type = 'valves'
        q.odd = 1
        delete q.sort
        delete q.name
        while (near.length && n < 3) {
          const [x, z, a, b, m] = r.pick(near)
          if (n > 1 && r.chance(.35)) break
          cut(S, m._doors[0])
          const back = a < x || b < z
          back
            ? link([a, b, q.cy], [x, z, q.cy], +(b !== z), 'vent')
            : link([x, z, q.cy], [a, b, q.cy], +(b !== z), 'vent')
          become(m, n++)
          near = beside(m)
        }
        break
      }
    }
    if (calm && r.chance(Math.min(1, .12 * OPT.odd))) {
      const q = leaves.find(leaf)
      if (q) become(q, 0)
    }
    let n = 0
    for (const q of leaves) {
      if (n < 2 && leaf(q) && q.type !== 'quarters' && other(q._doors[0], q)?.type === 'corridor' && r.chance(.1)) {
        q._doors[0].kind = 'dead'
        q.sealed = 1
        n++
      }
    }
    const small = S.rooms.filter(q => q.type === 'closet' && q.w * q.d === 1 && leaf(q) && !thick(q))
    if (small.length && S.nest === undefined && r.chance(.45 * OPT.dens)) {
      const q = r.pick(small)
      q._doors[0].kind = 'vent'
      q.den = 1
      delete q.sort
      delete q.name
    }
    if (S.nest === undefined && (S.rooms.some(q => q.start) || r.chance(.3))) {
      const left = r.shuffle(S.rooms.filter(q => free(q) && !NONEST.includes(q.type) || q.type === 'station'))
      if (left.length > 8) {
        PAGES.forEach((T, i) => {
          const q = left.find(q => T.includes(q.type)) || left[0]
          q.page = i
          left.splice(left.indexOf(q), 1)
        })
      }
    }
  }
}
