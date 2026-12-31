// The plan of the whole ship: which room is where, how they connect, what the pipes are for and how wet it has become.
// Pure arithmetic, no drawing: the same options always give the same ship. World, map and signs only read what comes
// out of here.
// A cell is one 4 x 4 m square of one deck. x runs from the stern (0) to the bow, z across the ship, deck from the
// lowest up.
// In order: hull, corridors, shafts, districts, rooms, doors, lines, damp, condition. The rooms themselves are listed
// in aboard.js.
// It follows the planner of the owner's project procedural-webgpu-voxel-engine (js/ship.js there).
import { Dice, numberFrom } from '../lib/chance.js'
import { rulesFor, mustSprinkle } from './rules.js'
import { safetyOf } from './safety.js'
import { wallsOf, sketch, allow, wayWindows } from './sketch.js'
import { streetsOf, besides } from './streets.js'
import { nestsOf } from './infest.js'
import { shopsFor, kiosksOf } from './kiosks.js'
import { trailsOf } from './trails.js'
import { ROOMS, ZONES, FEATURES, SOURCES } from './aboard.js'
import { wire, wearOut } from './power.js'
import { basinOf, drowned } from './basin.js'
import { serviceWalls, crawlways } from './crawl.js'
import { tunnels, tunnelDoors, lofts } from './air.js'

export const CELL = 4
export const DEFAULTS = { seed: 1, length: 120, width: 23, decks: 7, without: [], extra: [] }
// in cells; the width is odd, so that there is a middle row
export const LIMITS = { length: [60, 180], width: [15, 27], decks: [2, 9] }
// a cell outside the hull, and the open space above the floor of a tall room
export const OUT = -1
export const VOID = -2
// the four walls of a cell: 0 low x, 1 high x, 2 low z, 3 high z
export const sideOf = (a, b) => a < 0 ? 0 : a > 0 ? 1 : b < 0 ? 2 : 3
const FREE = -3
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// A door lies between cell x, z and the next one along x (axis 0) or z (axis 1). Kinds: arch (open), door, bulkhead
// (heavy, across a corridor),
// gallery (onto the walkway of a tall room) and hatch.
const SHAFTS = ['lift', 'stairs', 'ladder']
const PRIVATE = [...SHAFTS, 'tram', 'station', 'airlock', 'pods', 'duct', 'airwell']

// A is the top deck
export const deckLetter = (deck, decks) => String.fromCharCode(64 + decks - deck)

// "D 14 P2": deck D, 14 cells from the bow, port side, second row from the middle. S is starboard, C the middle.
export const codeAt = (P, x, z, deck) => {
  const m = (P.W - 1) / 2
  return `${deckLetter(deck, P.D)} ${P.L - x} ${z < m ? 'P' + (m - z) : z > m ? 'S' + (z - m) : 'C'}`
}

const codeOf = (P, r) => {
  const m = (P.W - 1) / 2
  return codeAt(P, r.x + r.w - 1, Math.min(Math.max(m, r.z), r.z + r.h - 1), r.deck)
}

const ramp = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

export function fit(options = {}) { // options as they can be built
  const o = { ...DEFAULTS }
  for (const k in options) {
    if (options[k] !== undefined) o[k] = options[k]
  }
  for (const k in LIMITS) {
    o[k] = Math.max(LIMITS[k][0], Math.min(LIMITS[k][1], Math.round(o[k]) || DEFAULTS[k]))
  }
  if (!(o.width & 1)) o.width++
  o.seed = Math.round(o.seed) || 1
  for (const list of ['without', 'extra']) {
    o[list] = Object.keys(FEATURES).filter(k => !!FEATURES[k].extra === (list === 'extra') && o[list]?.includes(k))
  }
  return o
}

// Two tall halls without walkways can wall in a few rooms on the deck above. It happens on one ship in some twenty:
// then it is laid out anew with other dice
export function planShip(options) {
  let P
  for (let turn = 0; turn < 8; turn++) {
    if ((P = layOut(options, turn))) return P
  }
  return layOut(options, 0, true)
}

function layOut(options, turn, anyway) {
  const o = fit(options)
  const lacks = new Set(o.without)
  const gone = new Set(o.without.flatMap(k => FEATURES[k].rooms || []))
  const possible = Object.values(ROOMS).filter(t => !gone.has(t.id))
  const L = o.length
  const W = o.width
  const D = o.decks
  const N = L * W * D
  const luck = (what, ...where) => {
    const d = new Dice(numberFrom(o.seed, what, turn, ...where))
    return () => d.f()
  }
  const dice = luck('layout')
  const pick = a => a[Math.floor(dice() * a.length)]
  const middle = (W - 1) / 2
  const at = (x, z, deck) => x + L * (z + W * deck)
  const inside = (x, z, deck) => x >= 0 && z >= 0 && deck >= 0 && x < L && z < W && deck < D
  // the room of each cell; and which tall room a VOID belongs to
  const cell = new Int32Array(N).fill(OUT)
  const above = new Int32Array(N).fill(-1)
  const get = (x, z, deck) => inside(x, z, deck) ? cell[at(x, z, deck)] : OUT
  const own = a => cell[a] === VOID ? above[a] : cell[a]
  const rooms = []
  const doors = []
  const typeAt = (x, z, deck) => rooms[get(x, z, deck)]?.type
  const isWay = id => id >= 0 && rooms[id].type === 'corridor'

  // ---- hull: blunt stern, pointed bow, longest and widest amidships
  const fullest = (D - 1) * .55
  for (let deck = 0; deck < D; deck++) {
    const off = Math.abs(deck - fullest) / Math.max(1, D - 1)
    const a = Math.round(off * L * .1)
    const b = L - 1 - Math.round(off * L * .16)
    for (let x = a; x <= b; x++) {
      const t = (x - a) / (b - a)
      const wide = Math.min(t < .06 ? .8 : 1, 1 - .72 * Math.max(0, (t - .72) / .28) ** 2) * (1 - .22 * off)
      const half = Math.max(2, Math.round(middle * wide))
      for (let z = middle - half; z <= middle + half; z++) cell[at(x, z, deck)] = FREE
    }
  }

  // a small ship does without what is optional
  const floor = cell.reduce((n, c) => n + (c === FREE), 0)
  const TYPES = possible.filter(t => floor >= (t.optional || 0))

  const add = (type, deck, x, z, w, h, more) => {
    const r = { id: rooms.length, type, zone: ROOMS[type].zone, deck, x, z, w, h, tall: 1, ...more }
    rooms.push(r)
    for (let a = x; a < x + w; a++) {
      for (let b = z; b < z + h; b++) {
        cell[at(a, b, deck)] = r.id
        for (let e = 1; e < r.tall; e++) {
          cell[at(a, b, deck + e)] = VOID
          above[at(a, b, deck + e)] = r.id
        }
      }
    }
    return r
  }
  const sweep = () => { // takes out what was marked as gone, and numbers the rest again
    const left = rooms.filter(r => !r.gone)
    rooms.length = 0
    for (const r of left) {
      r.id = rooms.length
      rooms.push(r)
      for (let a = r.x; a < r.x + r.w; a++) {
        for (let b = r.z; b < r.z + r.h; b++) {
          cell[at(a, b, r.deck)] = r.id
          for (let e = 1; e < r.tall; e++) above[at(a, b, r.deck + e)] = r.id
        }
      }
    }
  }
  const takeBack = n => {
    while (rooms.length > n) {
      const r = rooms.pop()
      for (let e = 0; e < r.tall; e++) {
        for (let a = r.x; a < r.x + r.w; a++) {
          for (let b = r.z; b < r.z + r.h; b++) {
            cell[at(a, b, r.deck + e)] = FREE
            above[at(a, b, r.deck + e)] = -1
          }
        }
      }
    }
  }
  const around = (x, z, w, h, f) => { // every cell that touches these, with the one it touches
    for (let a = x; a < x + w; a++) {
      f(a, z - 1, a, z)
      f(a, z + h, a, z + h - 1)
    }
    for (let b = z; b < z + h; b++) {
      f(x - 1, b, x, b)
      f(x + w, b, x + w - 1, b)
    }
  }
  const empty = (x, z, w, h, deck, x0 = 0, x1 = L - 1) => {
    if (x < x0 || x + w - 1 > x1) return false
    for (let a = x; a < x + w; a++) {
      for (let b = z; b < z + h; b++) {
        if (get(a, b, deck) !== FREE) return false
      }
    }
    return true
  }

  // ---- corridors: two along the ship, one across at every border between districts, and great halls in the middle
  // inner: how deep the rooms between a corridor and the great hall are
  const inner = W >= 23 ? 3 : 2
  const port = middle - 2 - inner
  const starboard = middle + 2 + inner
  const count = Math.max(3, Math.round(L / 16))
  const cross = Array.from({ length: count - 1 }, (_, k) => Math.round((k + 1) * L / count))
  const hallDecks = D > 2 ? [1, D - 2] : [0, D - 1]
  const hall = [cross[Math.floor(count * .25)], cross[Math.min(count - 2, Math.ceil(count * .62))]]
  for (let deck = 0; deck < D; deck++) {
    const ok = (x, z) => get(x, z, deck) === FREE
    const wide = x => ok(x, port) && ok(x, starboard) && ok(x, port - 1)
    let a = 0
    let b = L - 1
    while (a < L && !wide(a)) a++
    while (b > a && !wide(b)) b--
    a += 2
    b--
    for (let x = a; x <= b; x++) {
      for (const z of [port, starboard]) add('corridor', deck, x, z, 1, 1)
    }
    for (const x of cross) {
      if (x >= a && x <= b) {
        for (let z = port + 1; z < starboard; z++) add('corridor', deck, x, z, 1, 1)
      }
    }
    if (deck === hallDecks[0]) {
      for (let k = 0; k < cross.length - 1; k++) {
        if (cross[k] >= hall[0] && cross[k] < hall[1]) {
          const x = cross[k] + 1
          const w = cross[k + 1] - x
          let tall = 1
          while (deck + tall <= hallDecks[1] && empty(x, middle - 1, w, 3, deck + tall)) tall++
          add('atrium', deck, x, middle - 1, w, 3, { tall })
        }
      }
    }
  }
  // ---- tram: on ships of 360 m or more a tunnel under the great halls, with a stop at every crossing
  let tram = null
  // a platform of 5 x 2 cells at each crossing, and the tunnel beside it. The corridor from the other side ends at the
  // tunnel
  if (!lacks.has('tram') && L >= 90 && hallDecks[0] > 0) {
    const deck = hallDecks[0] - 1
    const z = middle - 1
    const xs = cross.filter(x =>
      isWay(get(x, middle, deck)) && empty(x - 2, middle, 2, 2, deck) && empty(x + 1, middle, 2, 2, deck)
    )
    if (xs.length > 2) {
      const old = new Set(xs.flatMap(x => [z, middle, middle + 1].map(b => get(x, b, deck))))
      for (const id of old) {
        const r = rooms[id]
        cell[at(r.x, r.z, deck)] = FREE
        r.gone = 1
      }
      const a = xs[0] - 2
      const b = xs.at(-1) + 2
      for (let x = a; x <= b; x++) {
        if (get(x, z, deck) !== FREE) {
          for (const c of cross) {
            if (c === x && get(c, z, deck) >= 0) {
              rooms[get(c, z, deck)].gone = 1
              cell[at(c, z, deck)] = FREE
            }
          }
        }
      }
      add('tram', deck, a, z, b - a + 1, 1)
      for (const x of xs) add('station', deck, x - 2, middle, 5, 2)
      tram = { deck, z, stops: xs.map(x => ({ x })) }
      sweep()
    }
  }
  // ---- shafts: lifts on the starboard side, stairs on the other, and a ladder between every two crossings. Each goes
  // straight through all decks it reaches
  const shafts = []
  const shaft = (type, x, side) => {
    const [w, h] = ROOMS[type].size
    const z = side < 0 ? port - h : starboard + 1
    const decks = []
    for (let deck = 0; deck < D; deck++) {
      if (empty(x, z, w, h, deck) && isWay(get(x, side < 0 ? port : starboard, deck))) {
        if (decks.length && decks.at(-1) !== deck - 1) {
          if (decks.length > 1) break
          decks.length = 0
        }
        decks.push(deck)
      }
    }
    if (decks.length < 2) return false
    for (const deck of decks) add(type, deck, x, z, w, h, { shaft: shafts.length })
    shafts.push({ type, x, z: side < 0 ? port - 1 : starboard + 1, from: decks[0], to: decks.at(-1), stuck: false,
      blocked: [] })
    return true
  }
  cross.forEach((x, k) => {
    shaft('lift', x, 1)
    if (!(k % 2) || cross.length < 4) shaft('stairs', x, -1)
  })
  for (let k = 0; k < count; k++) {
    const a = k ? cross[k - 1] : 0
    const b = cross[k] ?? L - 1
    const m = a + b >> 1
    const side = k & 1 ? -1 : 1
    for (const off of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      if (shaft('ladder', m + off, side)) break
    }
  }

  // ---- districts: each stretch between two crossings, on each deck, gets a zone, near where that zone belongs
  const edges = [-1, ...cross, L - 1]
  const districts = []
  for (let deck = 0; deck < D; deck++) {
    for (let k = 0; k < count; k++) {
      let n = 0
      for (let x = edges[k] + 1; x <= edges[k + 1]; x++) {
        for (let z = 0; z < W; z++) {
          if (get(x, z, deck) === FREE) n++
        }
      }
      if (n) {
        districts.push({ deck, part: k, x0: edges[k] + 1, x1: edges[k + 1], cells: n, zone: null })
      }
    }
  }
  const names = Object.keys(ZONES).filter(z => ZONES[z].share)
  const left = Object.fromEntries(names.map(z => [z, Math.max(1, Math.round(ZONES[z].share * districts.length))]))
  const give = (q, z) => {
    q.zone = z
    left[z]--
  }
  const wishes = districts.flatMap(q =>
    names.map(zone => {
      const [a, b] = ZONES[zone].at
      return { q, zone,
        far: Math.hypot(((q.x0 + q.x1) / 2 / L - a) * 1.25, q.deck / Math.max(1, D - 1) - b) + dice() * .14 }
    })
  ).sort((a, b) => a.far - b.far)
  // the engines are at the stern of every deck
  if (districts.length >= 12) {
    for (const q of districts) {
      if (q.part === 0) give(q, 'engineering')
    }
  }
  for (const zone of names) {
    if (!districts.some(q => q.zone === zone)) {
      const mine = wishes.filter(p => p.zone === zone && !p.q.zone)
      const p = mine.find(p => p.q.cells >= Math.min(54, W * 3)) || mine[0]
      if (p) give(p.q, zone)
    }
  }
  for (const p of wishes) {
    if (!p.q.zone && left[p.zone] > 0 && p.far < .62) give(p.q, p.zone)
  }
  for (const p of wishes) p.q.zone ||= p.zone

  // ---- the large air tunnels take the outermost row of a few districts, before anything else is placed there
  const trunks = lacks.has('tunnels') ? [] : tunnels({ districts, empty, get, add, floor, W, D, dice, FREE })

  // ---- rooms: what the ship cannot do without, then the big ones, each on the best free spot; then small ones until
  // nothing is left
  const area = t => t.size[0] * t.size[1]
  const byType = {}
  const alike = t => {
    const c = byType[t.id] ||= { n: 0, list: [] }
    if (c.n > rooms.length) {
      c.n = 0
      c.list = []
    }
    while (c.n < rooms.length) {
      const r = rooms[c.n++]
      if (r.type === t.id) c.list.push(r)
    }
    return c.list
  }
  const gap = (t, x, z, deck) => {
    let m = 1e9
    for (const r of alike(t)) {
      m = Math.min(m, Math.hypot(r.x + r.w / 2 - x, r.z + r.h / 2 - z, (r.deck - deck) * 9))
    }
    return m
  }
  // must: at a corridor. to: beside this room. apart: cells from its like. high: decks it must have. hull: at an outer
  // wall. ban: spots already tried
  const place = (t, q, { must = false, to = -1, apart = 0, high = 1, hull = false, ban = null } = {}) => {
    let best = null
    for (const [w, h] of t.view
      ? [2, 3, 4].map(h => [t.size[0], h])
      : t.size[0] === t.size[1]
      ? [t.size]
      : [t.size, [t.size[1], t.size[0]]])
    {
      for (let x = q.x0; x <= q.x1 - w + 1; x++) {
        for (let z = 0; z <= W - h; z++) {
          if (!empty(x, z, w, h, q.deck, q.x0, q.x1)) continue
          let ways = 0
          let windows = 0
          let outer = 0
          let mates = 0
          let tight = 0
          let sky = 0
          around(x, z, w, h, (a, b) => {
            const c = get(a, b, q.deck)
            if (isWay(c)) {
              ways++
              return
            }
            if (c === FREE) return
            if (c === OUT) {
              outer++
              windows++
              if (a >= x && a < x + w) sky++
              return
            }
            if (c === VOID) {
              windows++
            } else {
              tight++
            }
            if (to < 0 ? rooms[own(at(a, b, q.deck))].type === t.likes : c === to) mates++
          })
          if (must && !ways || (t.front || 0) > ways || to >= 0 && !mates || hull && !outer || t.view && sky < w ||
            ban?.has(x + ',' + z + ',' + w))
          {
            continue
          }
          let tall = 1
          while (tall < (t.tall || 1) && empty(x, z, w, h, q.deck + tall, q.x0, q.x1)) tall++
          if (tall < high) continue
          const far = apart ? gap(t, x + w / 2, z + h / 2, q.deck) : 0
          if (apart && far < apart) continue
          const score = (ways ? t.inside ? -6 : 4 : 0) + tall * 5 + (mates ? 5 : 0) + tight * .12 +
            Math.min(far, 36) * .2 + dice() * .8 -
            (t.view ? h * 2 : 0) + (t.likes === 'window'
              ? Math.min(windows, 4)
              : t.likes === 'inner'
              ? -windows
              : t.likes === 'stern'
              ? -x * 2
              : t.likes === 'bow'
              ? x * 2 - Math.abs(z + h / 2 - W / 2)
              : t.likes === 'stack' && typeAt(x, z, q.deck - 1) === t.id
              ? 9
              : 0)
          if (!best || score > best.score)
            best = { score, x, z, w, h, tall }
        }
      }
    }
    return best &&
      add(t.id, q.deck, best.x, best.z, best.w, best.h, { tall: best.tall, ...(to < 0 ? {} : { parent: to }) })
  }
  const members = (r, q) => {
    let lost = 0
    for (const k of ROOMS[r.type].with || []) {
      const t = ROOMS[k]
      const c = place(t, q, { to: r.id, must: !t.inside }) || place(t, q, { to: r.id })
      if (c) {
        lost += members(c, q)
      } else {
        lost++
      }
    }
    return lost
  }
  // A group goes down as a whole. If one part finds no space the group moves on, and the last try takes what it gets.
  const group = (t, q, how = {}) => {
    const ban = new Set()
    const n = rooms.length
    const tries = t.with ? 7 : 1
    for (let k = 0; k < tries; k++) {
      const last = k === tries - 1
      const r = place(t, q, { must: true, ...how, ban: last ? null : ban })
      if (!r) {
        if (k && !last) {
          k = tries - 2
          continue
        }
        return false
      }
      const lost = members(r, q)
      if (!lost || last && !how.whole) return true
      ban.add(r.x + ',' + r.z + ',' + r.w)
      takeBack(n)
    }
    return false
  }
  const besideHall = q =>
    rooms.some(r => r.type === 'atrium' && r.x >= q.x0 && r.x <= q.x1 && r.deck <= q.deck && r.deck + r.tall > q.deck)
  const homes = t =>
    districts.map(q => ({ q, s: (q.zone === t.zone ? 100 : 0) + (t.likes === 'atrium' && besideHall(q) ? 40 : 0) -
      Math.max(0, q.deck + (t.tall || 1) - D) * 30 + (t.likes === 'bow'
        ? q.x1 + q.deck
        : t.likes === 'stern'
        ? -q.x0
        : Math.min(gap(t, (q.x0 + q.x1) / 2, W / 2, q.deck), 90) * .67) +
      dice() * 6 })
    ).sort((a, b) => b.s - a.s).map(e => e.q)

  // how many it is built for
  const people = Math.round(districts.filter(q => q.zone === 'living').reduce((n, q) => n + q.cells, 0) * .6)
  for (const q of districts) {
    if (q.part === 0 && q.zone === 'engineering' &&
      !rooms.some(r => r.type === 'engines' && r.deck + r.tall > q.deck))
    {
      for (let k = 0; k < 2; k++) group(ROOMS.engines, q, { apart: 4 })
    }
  }
  if (!rooms.some(r => r.type === 'engines')) {
    for (const q of homes(ROOMS.engines)) {
      if (group(ROOMS.engines, q)) break
    }
  }
  const vital = t =>
    t.feeds || t.level || t.id === 'switchgear' || t.id === 'cryo' || t.once && t.zone !== 'medical' && area(t) > 9
      ? 1
      : 0
  for (const t of TYPES.filter(t => (t.once || t.per)).sort((a, b) => vital(b) - vital(a) || area(b) - area(a))) {
    for (let n = 0,
      all = t.once || (t.id === 'shop' ? shopsFor(people) : Math.max(t.level ? D : 1, Math.round(people / t.per)));
      n < all; n++)
    {
      // The best first: the whole group, full height, at the hull, far from its like. Then less and less.
      const high = t.tall || 1
      const hull = !!t.hull
      const apart = n ? { washroom: 6, shop: 1.5 }[t.id] ?? 13 : 0
      const first = !n
      const forced = vital(t) && first
      let done = false
      for (const how of [{ apart, high, hull, whole: 1 }, { apart, hull, whole: 1 }, { apart, hull },
        ...(first ? [{}] : [])])
      {
        for (const q of homes(t)) {
          if (t.level && n < D && q.deck !== n) continue
          if (q.zone !== t.zone && !(forced && !how.hull && !how.whole)) break
          if (done = group(t, q, how)) break
        }
        if (done) break
      }
      // small ships have shallow rows: long and narrow, then
      if (!done && first && t.size[1] > 2) {
        for (let long = Math.ceil(area(t) / 2); long > 2 && !done; long--) {
          for (const q of homes(t)) {
            if (q.zone !== t.zone && !forced) break
            if (done = group({ ...t, size: [long, 2] }, q)) break
          }
        }
      }
    }
  }

  // Side corridors: straight branches into blocks so deep that the rooms at the back could only be reached through
  // others.
  // Each goes where it opens up the most cells for the space it takes, until none is worth it.
  // They have slim walls and no crawlway. One that comes out in another corridor is worth more than a dead end
  const REACH = 2
  const GAIN = .5
  const PRICE = .6
  const WORTH = 1
  const LOOP = 1.5
  for (let deck = 0; deck < D; deck++) {
    // this deck in short: 1 free, 2 corridor
    const what = new Uint8Array(L * W)
    const look = (x, z) => x >= 0 && z >= 0 && x < L && z < W ? what[x + L * z] : 0
    const open = (x, z) => look(x, z) === 1
    const way = (x, z) => look(x, z) === 2
    for (let z = 0; z < W; z++) {
      for (let x = 0; x < L; x++) {
        const c = get(x, z, deck)
        what[x + L * z] = c === FREE ? 1 : isWay(c) ? 2 : 0
      }
    }
    const isCut = (x, z) =>
      open(x, z) && !SIDES.some(([a, b]) => {
        for (let k = 1; k <= REACH; k++) {
          if (way(x + a * k, z + b * k)) return true
          if (!open(x + a * k, z + b * k)) return false
        }
        return false
      })
    // worked out once for each corridor dug: it was a quarter of the whole planning
    const cut = new Uint8Array(L * W)
    const cutOff = (x, z) => x >= 0 && z >= 0 && x < L && z < W && cut[x + L * z]
    for (;;) {
      let best = null
      for (let z = 0; z < W; z++) {
        for (let x = 0; x < L; x++) cut[x + L * z] = isCut(x, z) ? 1 : 0
      }
      for (let z = 0; z < W; z++) {
        for (let x = 0; x < L; x++) {
          if (way(x, z)) {
            for (const [u, v] of SIDES) {
              const won = new Set()
              for (let k = 1; k <= 10; k++) {
                // never two side by side
                const a = x + u * k
                const b = z + v * k
                if (!open(a, b) || way(a + v, b + u) || way(a - v, b - u)) break
                for (let e = 1; e <= REACH; e++) {
                  for (const [p, q] of [[a + v * e, b + u * e], [a - v * e, b - u * e]]) {
                    if (cutOff(p, q)) won.add(at(p, q, deck))
                  }
                }
                won.delete(at(a, b, deck))
                const score = won.size * GAIN - PRICE * k - (u ? .6 : 0) + (won.size && way(a + u, b + v) ? LOOP : 0) +
                  dice() * .1
                if (score > WORTH && (!best || score > best.score)) best = { score, x, z, u, v, k }
                if (way(a + u, b + v)) break
              }
            }
          }
        }
      }
      if (!best) break
      for (let k = 1; k <= best.k; k++) {
        const x = best.x + best.u * k
        const z = best.z + best.v * k
        add('corridor', deck, x, z, 1, 1, { lane: true })
        what[x + L * z] = 2
      }
    }
  }
  // Escape pods for everyone aboard, 30 people to a room, along the hull of every deck: one per district in turn until
  // all have a seat
  let seats = Math.ceil(people * 1.5 / 30)
  for (const how of [{ must: true, hull: true, apart: 4 }, { must: true, hull: true }, { must: true }]) {
    for (let on = districts; seats > 0 && on.length;) {
      on = on.filter(q => seats > 0 && place(ROOMS.pods, q, how) && seats--)
    }
  }
  for (const q of districts) {
    for (const t of TYPES) {
      if (t.every && t.but !== q.zone) {
        for (let n = Math.max(1, Math.round(q.cells / t.every)); n > 0; n--) {
          place(t, q, { must: true, apart: 4 }) || n === 1 && place(t, q, { must: true })
        }
      }
    }
    const fill = TYPES.filter(t => t.fill && t.zone === q.zone)
    const more = t => !t.most || alike(t).length < Math.max(1, people / t.most)
    const bag = () => fill.filter(more).flatMap(t => Array(t.fill).fill(t))
    const touches = (x, z, w, h) => {
      let yes = false
      around(x, z, w, h, (a, b) => {
        if (isWay(get(a, b, q.deck))) yes = true
      })
      return yes
    }
    // What no corridor touches is first covered by rooms that reach from there to one, so that few have to lie behind
    // another
    for (let x = q.x0; x <= q.x1; x++) {
      for (let z = 0; z < W; z++) {
        if (get(x, z, q.deck) !== FREE || touches(x, z, 1, 1)) continue
        const can = []
        for (const t of fill.filter(more)) {
          for (const [w, h] of [t.size, [t.size[1], t.size[0]]]) {
            for (let a = x - w + 1; a <= x; a++) {
              for (let b = z - h + 1; b <= z; b++) {
                if (empty(a, b, w, h, q.deck, q.x0, q.x1) && touches(a, b, w, h)) {
                  can.push([t.id, q.deck, a, b, w, h])
                }
              }
            }
          }
        }
        if (can.length) add(...pick(can))
      }
    }
    for (let miss = 0, was = null; miss < 14;) {
      let t = pick(bag())
      if (t === was && !t.beds) t = pick(bag())
      if (place(t, q, { must: true })) {
        miss = 0
        was = t
      } else {
        miss++
      }
    }
    // What is left over goes to the rooms beside it, where a whole side can move out. So few corners end as closets
    const grow = () => {
      for (let on = true; on;) {
        on = false
        for (const r of rooms) {
          if (r.deck === q.deck && r.x >= q.x0 && r.x <= q.x1 && r.tall === 1 && r.shaft === undefined &&
            r.type !== 'corridor' && !PRIVATE.includes(r.type))
          {
            for (const [u, v] of SIDES) {
              const x = u < 0 ? r.x - 1 : u > 0 ? r.x + r.w : r.x
              const z = v < 0 ? r.z - 1 : v > 0 ? r.z + r.h : r.z
              const w = u ? 1 : r.w
              const h = v ? 1 : r.h
              if ((r.w + (u ? 1 : 0)) * (r.h + (v ? 1 : 0)) > 12 ||
                Math.max(r.w + Math.abs(u), r.h + Math.abs(v)) > 5 || !empty(x, z, w, h, q.deck, q.x0, q.x1))
              {
                continue
              }
              for (let a = x; a < x + w; a++) {
                for (let b = z; b < z + h; b++) cell[at(a, b, q.deck)] = r.id
              }
              r.x = Math.min(r.x, x)
              r.z = Math.min(r.z, z)
              r.w += Math.abs(u)
              r.h += Math.abs(v)
              on = true
            }
          }
        }
      }
    }
    const bySize = [...fill].sort((a, b) => area(b) - area(a))
    const small = t => area(t) < 3 && q.zone !== 'living'
    for (const t of bySize) {
      if (!small(t)) {
        while (more(t) && place(t, q));
      }
    }
    grow()
    for (const t of bySize) {
      if (small(t)) {
        while (more(t) && place(t, q));
      }
    }
    grow()
    for (let x = q.x0; x <= q.x1; x++) {
      for (let z = 0; z < W; z++) {
        if (get(x, z, q.deck) === FREE) {
          let w = 1
          let h = 1
          while (w < 3 && empty(x, z, w + 1, 1, q.deck, q.x0, q.x1)) w++
          if (w === 1) {
            while (h < 3 && empty(x, z, 1, h + 1, q.deck, q.x0, q.x1)) h++
          }
          add('closet', q.deck, x, z, w, h, { zone: q.zone })
        }
      }
    }
  }
  // A small ship may have had no space left for something vital: then an ordinary room gives way
  for (const t of TYPES) {
    if (t.vital && !rooms.some(r => r.type === t.id)) {
      const could = rooms.filter(r =>
        ROOMS[r.type].fill && r.w * r.h > 1 && r.parent === undefined && !rooms.some(q => q.parent === r.id)
      )
      const worth = r => (r.zone === t.zone ? 3 : 0) + Math.min(area(t), r.w * r.h) - Math.max(0, r.w * r.h - area(t))
      could.sort((a, b) => worth(b) - worth(a))
      if (could.length) {
        could[0].type = t.id
        could[0].zone = t.zone
      }
    }
  }
  // Now that everything lies somewhere: no noise against a room where people sleep or think, no water over what must
  // stay dry. Two rooms of a zone and of about the same size trade places
  // where that helps. (Weighing it while they are placed was tried: the space is nearly full by then, and it gained
  // nothing)
  const cellsAround = (r, f) => {
    around(r.x, r.z, r.w, r.h, (a, b) => f(get(a, b, r.deck) === VOID ? -1 : get(a, b, r.deck), 0))
    for (let a = r.x; a < r.x + r.w; a++) {
      for (let b = r.z; b < r.z + r.h; b++) {
        if (r.deck) f(own(at(a, b, r.deck - 1)), 1)
        if (r.deck + r.tall < D) f(own(at(a, b, r.deck + r.tall)), 2)
      }
    }
  }
  const touching = new Map()
  const touch = r => {
    let L = touching.get(r.id)
    if (!L) {
      const S = new Map()
      cellsAround(r, (c, how) => {
        if (c >= 0 && c !== r.id && rooms[c].type !== 'corridor') S.set(c * 3 + how, 1)
      })
      touching.set(r.id, L = [...S.keys()].map(k => [rooms[Math.floor(k / 3)], k % 3]))
    }
    return L
  }
  const hush = t => t.quiet || t.beds
  const harm = (t, o, how) =>
    (t.loud && hush(o) || o.loud && hush(t) ? how ? .7 : 1 : 0) +
    (how === 1 && t.uses?.includes('water') && o.dry || how === 2 && o.uses?.includes('water') && t.dry ? 1.5 : 0)
  // which stretch of its deck: what every stretch must have stays in it
  const stretch = r => cross.findIndex(x => x > r.x)
  const bother = (r, type, skip) => {
    const t = ROOMS[type]
    let sum = 0
    for (const [o, how] of touch(r)) {
      if (o !== skip) sum += harm(t, ROOMS[o.type], how)
    }
    return sum
  }
  const free = rooms.filter(r => {
    const t = ROOMS[r.type]
    return (t.fill || t.per || t.every) && !t.with && !t.hull && !t.front && !t.level && !t.vital && !t.likes &&
      !t.tall && r.shaft === undefined && r.tall === 1 && r.parent === undefined && r.w * r.h > 1
  })
  {
    const kids = new Set(rooms.map(r => r.parent))
    for (let i = free.length; i--;) {
      if (kids.has(free[i].id)) free.splice(i, 1)
    }
  }
  for (let round = 0; round < 3; round++) {
    for (const r of free) {
      const now = bother(r, r.type)
      if (!now) continue
      let best = null
      let won = .5
      for (const o of free) {
        if (o.type !== r.type && (o.zone === r.zone || o.deck === r.deck && stretch(o) === stretch(r)) &&
          Math.abs(o.w * o.h - r.w * r.h) < 2 && Math.min(o.w, o.h) === Math.min(r.w, r.h))
        {
          const gain = now + bother(o, o.type, r) - bother(r, o.type, o) - bother(o, r.type, r)
          if (gain > won) {
            won = gain
            best = o
          }
        }
      }
      if (best) [r.type, r.zone, best.type, best.zone] = [best.type, best.zone, r.type, r.zone]
    }
  }
  // On every deck a room or two at the hull becomes an airlock, with the suits in it
  const neighbours = r => {
    const out = new Map()
    around(r.x, r.z, r.w, r.h, (a, b, u, v) => {
      const c = get(a, b, r.deck)
      if (c >= 0) (out.get(c) || out.set(c, []).get(c)).push([a, b, u, v])
    })
    return out
  }
  for (let deck = 0; deck < D; deck++) {
    const could = rooms.filter(r =>
      r.deck === deck && r.w * r.h >= 4 && r.w * r.h <= 9 && Math.min(r.w, r.h) > 1 && r.parent === undefined &&
      ROOMS[r.type].fill && !ROOMS[r.type].beds &&
      (get(r.x, r.z - 1, deck) === OUT || get(r.x, r.z + r.h, deck) === OUT) && [...neighbours(r).keys()].some(isWay)
    )
    for (let k = 0; k < 2 && could.length; k++) {
      const r = could.splice(Math.floor(dice() * could.length), 1)[0]
      r.type = 'airlock'
      r.zone = 'transit'
    }
  }

  // which wall of a corridor has the crawlway behind it
  const service = serviceWalls({ rooms, get, at, N })

  // ---- doors: corridors run on, every room gets a way out, and some neighbours are joined, so that there are loops
  const linked = new Map()
  const key = (a, b) => Math.min(a, b) * 65536 + Math.max(a, b)
  const has = (a, b) => linked.has(key(a, b))
  const shut = r => ROOMS[r.type].inside && r.parent !== undefined
  const join = (a, b, deck, [x, z, u, v], kind) => {
    doors.push({ deck, x: Math.min(x, u), z: Math.min(z, v), axis: x === u ? 1 : 0, kind })
    linked.set(key(a, b), kind)
  }
  const near = rooms.map(neighbours)
  for (const r of rooms) {
    // not through the crawlway, if there is another way
    const S = near[r.id]
    const ways = [...S].filter(([c]) => isWay(c))
    const plain = ways.filter(([, [[a, b, u, v]]]) => service[at(a, b, r.deck)] !== sideOf(u - a, v - b))
    if (r.type === 'corridor') {
      for (const [c, w] of ways) {
        if (c > r.id) {
          const q = rooms[c]
          const x = Math.max(r.x, q.x)
          join(r.id, c, r.deck, w[0],
            r.x !== q.x && r.z === q.z && !r.lane && !q.lane && cross.includes(x - 1) ? 'bulkhead' : 'arch')
        }
      }
      continue
    }
    // where the car stands
    if (r.type === 'tram') {
      for (const [c, w] of S) {
        if (rooms[c].type === 'station') join(r.id, c, r.deck, w[2], 'door')
      }
      continue
    }
    if (r.type === 'duct' || r.type === 'airwell') continue
    if (r.type === 'atrium' || r.type === 'station') {
      for (const [c, w] of ways) join(r.id, c, r.deck, w[0], 'arch')
      continue
    }
    if (r.parent !== undefined) {
      join(r.id, r.parent, r.deck, pick(S.get(r.parent)), ROOMS[r.type].open ? 'arch' : 'door')
    }
    if (shut(r)) continue
    if (r.shaft !== undefined) {
      const s = shafts[r.shaft]
      const [c, w] = ways.find(([c]) => rooms[c].x === s.x && Math.abs(rooms[c].z - s.z) === 1)
      join(r.id, c, r.deck, w[0], r.type === 'ladder' ? 'arch' : 'door')
      continue
    }
    if (plain.length) {
      ways.length = 0
      ways.push(...plain)
    }
    const big = r.w * r.h >= 12
    let last = null
    // a second door as far from the first as possible
    for (let k = big ? 2 : 1; k > 0 && ways.length; k--) {
      const far = last
        ? ways.map(([c], i) => [Math.hypot(rooms[c].x - last.x, rooms[c].z - last.z), i]).sort((a, b) =>
          b[0] - a[0]
        )[0][1]
        : Math.floor(dice() * ways.length)
      const [c, w] = ways.splice(far, 1)[0]
      last = rooms[c]
      join(r.id, c, r.deck, w[0], big ? 'arch' : 'door')
    }
    for (const [c, w] of S) {
      const q = rooms[c]
      if (isWay(c) || PRIVATE.includes(q.type) || shut(q) || has(r.id, c)) continue
      // nobody walks to work through a bedroom
      if (q.type === 'atrium'
        ? r.type === 'shop' || dice() < .3
        : c > r.id && !ROOMS[r.type].beds && !ROOMS[q.type].beds && r.zone === q.zone && r.w * r.h + q.w * q.h > 7 &&
          dice() < .16)
      {
        join(r.id, c, r.deck, pick(w), 'door')
      }
    }
  }
  // A tall room has a walkway round it on every deck above its floor, which opens to a corridor that passes there
  for (const r of rooms) {
    if (!ROOMS[r.type].bare) {
      for (let e = 1; e < r.tall; e++) {
        const deck = r.deck + e
        const found = []
        around(r.x, r.z, r.w, r.h, (a, b, u, v) => {
          const c = get(a, b, deck)
          if (isWay(c)) found.push([c, [a, b, u, v]])
        })
        if (!found.length) continue
        if (r.type === 'atrium') {
          for (const end of [r.x - 1, r.x + r.w]) {
            const list = found.filter(([, w]) => w[0] === end)
            if (list.length) {
              const [c, w] = pick(list)
              join(r.id, c, deck, w, 'gallery')
            }
          }
        } else {
          const [c, w] = pick(found)
          join(r.id, c, deck, w, 'gallery')
        }
      }
    }
  }
  tunnelDoors({ trunks, rooms, near, join, has, get, dice, PRIVATE })
  const next = rooms.map(() => [])
  const relink = () => {
    for (const a of next) a.length = 0
    const both = (a, b) => {
      next[a].push(b)
      next[b].push(a)
    }
    for (const k of linked.keys()) both(Math.floor(k / 65536), k % 65536)
    for (const t of trunks) {
      for (const w of t.wells) both(get(w.x, w.z, w.deck), get(w.x, w.z, w.deck + 1))
    }
    for (const s of shafts) {
      for (let deck = s.from; deck < s.to; deck++) {
        if (!s.blocked.includes(deck)) both(get(s.x, s.z, deck), get(s.x, s.z, deck + 1))
      }
    }
  }
  const walk = (closed = () => false) => {
    relink()
    const first = rooms.find(r => r.type === 'corridor').id
    const seen = new Set([first])
    for (const a of seen) {
      for (const b of next[a]) {
        if (!closed(rooms[a], rooms[b])) seen.add(b)
      }
    }
    return seen
  }
  // Whatever cannot be reached gets a door to a neighbour that can. A small room that lies trapped becomes a service
  // space behind a hatch
  let seen = walk()
  for (let k = 0; k < 60 && seen.size < rooms.length; k++) {
    const now = new Set(seen)
    let done = false
    for (const r of rooms) {
      if (!now.has(r.id)) {
        const can = [...near[r.id]].filter(([c]) =>
          now.has(c) && (k > 20 || !(k > 9 ? SHAFTS : PRIVATE).includes(rooms[c].type))
        )
        const good = can.filter(([c]) => !ROOMS[rooms[c].type].inside && !ROOMS[rooms[c].type].beds)
        const fair = can.filter(([c]) => !ROOMS[rooms[c].type].inside)
        const use = good.length ? good : fair.length ? fair : k > 9 ? can : []
        if (use.length) {
          const [c, w] = pick(use)
          const trapped = !good.length && ROOMS[r.type].fill && !ROOMS[r.type].beds
          if (trapped) {
            r.type = 'service'
            r.zone = 'transit'
          }
          join(r.id, c, r.deck, pick(w), trapped ? 'hatch' : 'door')
          now.add(r.id)
          done = true
          continue
        }
        const over = []
        around(r.x, r.z, r.w, r.h, (a, b, u, v) => {
          if (get(a, b, r.deck) === VOID && now.has(above[at(a, b, r.deck)]) &&
            !ROOMS[rooms[above[at(a, b, r.deck)]].type].bare)
          {
            over.push([a, b, u, v])
          }
        })
        if (over.length) {
          const w = pick(over)
          join(r.id, above[at(w[0], w[1], r.deck)], r.deck, w, 'gallery')
          now.add(r.id)
          done = true
        }
      }
    }
    seen = walk()
    if (!done && k > 20) break
  }
  if (seen.size < rooms.length && !anyway) return null
  const basin = lacks.has('bilge')
    ? null
    : basinOf({ rooms, doors, linked, key, near, join, get, walk, relinked: relink, dice: luck('basin') })
  relink()
  // A bedroom that still lies behind another one is part of the same home
  for (const r of rooms) {
    if ((r.type === 'cabin' || r.type === 'cabins') && next[r.id].length === 1) {
      const p = rooms[next[r.id][0]]
      if (['cabin', 'cabins'].includes(p.type) && !p.kind) {
        r.kind = r.w * r.h > 2 ? 'second bedroom' : "children's room"
        r.parent = p.id
      }
    }
  }
  // In a tall room ladders lead from walkway to walkway and down to its floor, on a wall that is blank on both decks
  const ladders = []
  const doorKeys = new Set(doors.map(q => [q.deck, q.x, q.z, q.axis].join()))
  for (const r of rooms) {
    if (!ROOMS[r.type].bare) {
      for (let e = 1; e < r.tall; e++) {
        const spots = []
        const deck = r.deck + e
        around(r.x, r.z, r.w, r.h, (a, b, x, z) => {
          const axis = a === x ? 1 : 0
          const free = d => get(a, b, d) !== OUT && !doorKeys.has([d, Math.min(a, x), Math.min(b, z), axis].join())
          if (free(deck) && free(deck - 1) && !ladders.some(l => l.x === x && l.z === z && l.room === r.id)) {
            spots.push({ x, z, deck: deck - 1, wall: axis ? b < z ? 2 : 3 : a < x ? 0 : 1, room: r.id })
          }
        })
        if (spots.length) ladders.push(spots[Math.floor(spots.length * (e & 1 ? .3 : .7))])
      }
    }
  }

  // ---- ranks: officers live near the bridge, with a view if there is one. Bunkrooms lie far from it, without a view
  const outer = r => {
    let n = 0
    for (let e = 0; e < r.tall; e++) {
      around(r.x, r.z, r.w, r.h, (a, b) => {
        if (get(a, b, r.deck + e) === OUT) n++
      })
    }
    return n
  }
  const bridge = rooms.find(r => r.type === 'bridge') || rooms[0]
  const byBridge = type => {
    const far = r => Math.abs(bridge.x - r.x) + Math.abs(bridge.deck - r.deck) * 9
    return rooms.filter(r => r.type === type && !r.kind).sort((a, b) => far(a) - far(b))
  }
  const viewFirst = a => [...a.filter(outer), ...a.filter(r => !outer(r))]
  const single = byBridge('cabin')
  const family = byBridge('cabins')
  const part = (a, k) => a.slice(0, Math.ceil(a.length * k))
  for (const r of viewFirst(part(single, .3)).slice(0, Math.ceil(single.length * .15))) {
    r.type = 'officer'
  }
  for (const r of viewFirst(part(family, .12)).slice(0, Math.ceil(family.length * .05))) {
    r.type = 'senior'
  }
  for (const r of [...family].reverse().filter(r => r.type === 'cabins' && !outer(r)).slice(0,
    Math.floor(family.length * .15)))
  {
    r.type = 'bunks'
  }
  // What sort of store, laboratory or grow bay: the one whose like is farthest away, a deck counted as three cells, so
  // that no two neighbours are the same
  const sorts = new Map()
  for (const r of rooms) {
    const K = ROOMS[r.type].kinds
    if (!K) continue
    let best = -1
    for (const k of K) {
      let far = 60
      for (const q of sorts.get(k) || []) {
        far = Math.min(far, Math.abs(q.x - r.x) + Math.abs(q.z - r.z) + Math.abs(q.deck - r.deck) * 3)
      }
      far += dice() * 6
      if (far > best) {
        best = far
        r.kind = k
      }
    }
    sorts.has(r.kind) ? sorts.get(r.kind).push(r) : sorts.set(r.kind, [r])
  }
  const kiosks = lacks.has('shops') ? [] : kiosksOf(rooms, people, CELL, luck('kiosks'))

  // ---- lines: air, water, coolant and power, each from its source to every room that needs it, along corridors, up
  // and down in shafts
  // (straight through the floor of a corridor only where a deck has no shaft).
  // So every pipe belongs to a way from a source to a user, and none stops in the middle of nowhere
  const spread = (from, air = false) => {
    const dist = new Float64Array(N).fill(1e9)
    const back = new Int32Array(N).fill(-1)
    const Q = [[]]
    for (const a of from) {
      dist[a] = 0
      Q[0].push(a)
    }
    const price = rooms.map(r =>
      r.type === 'corridor' || r.type === 'station'
        ? 2
        : air && (r.type === 'duct' || r.type === 'airwell')
        ? 1
        : r.shaft !== undefined || r.type === 'tram'
        ? 3
        : r.tall > 1
        ? 30
        : 12
    )
    for (let c = 0; c < Q.length; c++) {
      for (const a of Q[c] || []) {
        if (dist[a] !== c) continue
        const x = a % L
        const z = Math.floor(a / L) % W
        const deck = Math.floor(a / L / W)
        const here = cell[a]
        const go = (b, w) => {
          if (c + w < dist[b]) {
            dist[b] = c + w
            back[b] = a
            ;(Q[c + w] ||= []).push(b)
          }
        }
        // 60: along the walkway of a tall room
        for (const [u, v] of SIDES) {
          const t = get(x + u, z + v, deck)
          if (t >= 0 || t === VOID) go(at(x + u, z + v, deck), t === here ? 4 : price[t] ?? 60)
        }
        if (isWay(here)) {
          for (const e of [-1, 1]) {
            if (isWay(get(x, z, deck + e))) go(at(x, z, deck + e), 150)
          }
        }
        if (here >= 0 && rooms[here].shaft !== undefined) {
          for (const e of [-1, 1]) {
            const t = get(x, z, deck + e)
            if (t >= 0 && rooms[t].shaft === rooms[here].shaft) go(at(x, z, deck + e), 3)
          }
        }
      }
    }
    return { dist, back }
  }
  // ---- the rooms are asked. First the planner hangs up what the regulations want in the corridors; then every room
  // sketches itself, knowing its walls, and says what it needs and where it wants windows
  const safety = safetyOf({ rooms, doors, L, W, D, at, get, service, dice: luck('safety') })
  const early = { basin, L, W, D, rooms, doors, safety, service, cross, at, get }
  for (const r of rooms) {
    if (r.type === 'corridor') {
      r.asks = { lines: [], must: [], sprinkler: false }
    } else {
      r.asks = sketch(r, wallsOf(early, r, OUT), luck('room', r.id), mustSprinkle(r))
      r.asks.must = rulesFor(r)
    }
  }
  const lines = {}
  const ends = []
  const power = wire({ rooms, W, at, get, districts, spread })
  lines.power = power.edges
  for (const line of Object.keys(SOURCES)) {
    if (line === 'power') continue
    const { dist, back } = spread(
      rooms.filter(r => r.type === SOURCES[line]).map(r => at(r.x + (r.w >> 1), r.z + (r.h >> 1), r.deck)),
      line === 'air'
    )
    const load = new Map()
    for (const r of rooms) {
      if (r.shaft !== undefined || r.type === SOURCES[line] || !r.asks.lines.includes(line)) {
        continue
      }
      let b = -1
      for (let x = r.x; x < r.x + r.w; x++) {
        for (let z = r.z; z < r.z + r.h; z++) {
          const a = at(x, z, r.deck)
          if (b < 0 || dist[a] < dist[b]) b = a
        }
      }
      if (dist[b] > 1e8) continue
      ends.push({ line, room: r.id, cell: b, from: back[b] })
      while (back[b] >= 0) {
        load.set(b, (load.get(b) || 0) + 1)
        b = back[b]
      }
    }
    if (line === 'fire') {
      for (const h of safety) {
        let b = h.cell
        if (h.kind !== 'hose' || dist[b] > 1e8) continue
        ends.push({ line, room: cell[b], cell: b, hose: 1 })
        while (back[b] >= 0) {
          load.set(b, (load.get(b) || 0) + 1)
          b = back[b]
        }
      }
    }
    lines[line] = [...load].map(([a, n]) => ({ a, b: back[a], n })) // n: how many rooms it serves
  }

  // ---- damp: from wet rooms and burst pipes. It passes doors easily, walls badly, and seeps down through the decks
  const damp = new Float32Array(N)
  const leaks = []
  const level = lines.water.filter(e => Math.abs(e.a - e.b) < L * W)
  for (let k = lacks.has('leaks') ? 0 : Math.round(N / 450); k > 0 && level.length; k--) {
    const a = pick(level).a
    const wet = .8 + .25 * dice()
    leaks.push(a)
    damp[a] = Math.max(damp[a], wet)
  }
  const cellsOf = (r, f) => {
    for (let z = r.z; z < r.z + r.h; z++) {
      for (let x = r.x; x < r.x + r.w; x++) f(at(x, z, r.deck))
    }
  }
  for (const r of rooms) {
    if (ROOMS[r.type].damp) {
      const wet = ROOMS[r.type].damp * (.55 + .7 * dice())
      cellsOf(r, a => {
        damp[a] = Math.max(damp[a], wet)
      })
    }
  }
  for (const r of rooms) {
    if (drowned({ basin }, r))
      cellsOf(r, a => {
        damp[a] = 1
      })
  }
  const between = new Map(doors.map(q => [at(q.x, q.z, q.deck) * 2 + q.axis, q.kind]))
  const pass = (a, b, axis) =>
    own(a) === own(b)
      ? .965
      : { arch: .86, door: .65, gallery: .8, bulkhead: .45, hatch: .4 }[between.get(Math.min(a, b) * 2 + axis)] || .28
  for (let turn = 0, moved = true; moved && turn < 80; turn++) {
    moved = false
    for (let a = 0; a < N; a++) {
      const v = damp[a]
      if (v < .05 || cell[a] === OUT) continue
      const x = a % L
      const z = Math.floor(a / L) % W
      const deck = Math.floor(a / L / W)
      const give = (b, k) => {
        if (cell[b] !== OUT && v * k > damp[b] + .002) {
          damp[b] = v * k
          moved = true
        }
      }
      if (x + 1 < L) give(a + 1, pass(a, a + 1, 0))
      if (x) give(a - 1, pass(a, a - 1, 0))
      if (z + 1 < W) give(a + L, pass(a, a + L, 1))
      if (z) give(a - L, pass(a, a - L, 1))
      if (deck) give(a - L * W, cell[a] === VOID ? .9 : .6)
      if (deck + 1 < D) give(a + L * W, .15)
    }
  }

  // ---- condition: follows from damp, daylight and what the room is made of
  const burnt = new Set()
  const hot = rooms.filter(r => ROOMS[r.type].fire)
  if (o.extra.includes('fires')) {
    for (let k = Math.max(1, Math.round(hot.length * .22)); k > 0; k--) {
      burnt.add(pick(hot).id)
    }
  }
  for (const r of rooms) {
    const t = ROOMS[r.type]
    let s = 0
    cellsOf(r, a => {
      s += damp[a]
    })
    const wet = r.damp = s / (r.w * r.h)
    r.windows = r.shaft === undefined ? outer(r) : 0
    r.light = Math.max(t.light || 0, r.windows ? .75 : .12)
    r.growth = ramp(.3, .75, wet) * r.light
    r.mould = ramp(.35, .8, wet) * (1 - r.light)
    r.rust = ramp(.15, .6, wet)
    r.rot = t.wood ? ramp(.12, .55, wet) : 0
    r.state = burnt.has(r.id) && wet < .75
      ? 'burnt'
      : wet > .78
      ? 'flooded'
      : r.growth > .35
      ? 'overgrown'
      : r.rot > .4
      ? 'rotten'
      : r.mould > .4
      ? 'mouldy'
      : wet > .3
      ? 'rusted'
      : wet > .12
      ? 'worn'
      : 'dusty'
    // whose colours it wears
    r.section = r.zone !== 'transit'
      ? r.zone
      : districts.find(q => q.deck === r.deck && r.x >= q.x0 && r.x <= q.x1)?.zone || 'transit'
  }
  const P = { basin, options: o, L, W, D, seed: o.seed, cell, above, rooms, doors, shafts, ladders, districts, lines,
    ends, safety, leaks, damp, power, tram, kiosks, service, trunks, floor, cross, at, get,
    own: (x, z, deck) => inside(x, z, deck) ? own(at(x, z, deck)) : OUT }
  P.people = rooms.reduce((n, r) => n + (ROOMS[r.type].beds || 0), 0)
  P.sleepers = rooms.reduce((n, r) => n + Math.round((ROOMS[r.type].sleepers || 0) * r.w * r.h * r.tall / 2), 0)
  for (const r of rooms) r.code = codeOf(P, r)
  wearOut(P, dice, !lacks.has('faults'))
  if (tram) {
    tram.stops.forEach((s, k) => {
      s.name = `T${k + 1} ${districts.find(q => q.deck === tram.deck + 1 && s.x >= q.x0 && s.x <= q.x1).zone}`
    })
  }
  // Some lifts are stuck and some stairs buried. If a room could then not be reached without a lift, the rubble is
  // taken away again
  const lot = luck('lifts')
  const climb = () => walk((a, b) => a.type === 'lift' && b.type === 'lift').size
  for (const s of shafts) {
    if (s.type === 'stairs' && lacks.has('stairs')) {
      for (let deck = s.from; deck <= s.to; deck++) {
        rooms[get(s.x, s.z, deck)].kind = 'ladder well'
      }
    } else if (s.type === 'stairs' && !lacks.has('broken')) {
      for (let deck = s.from; deck < s.to; deck++) {
        if (lot() < .3) s.blocked.push(deck)
      }
    } else if (s.type === 'lift' && !lacks.has('broken')) s.stuck = lot() < .35
    // where it stands, in decks: a stuck one hangs in between
    if (s.type === 'lift') {
      s.car = s.stuck
        ? s.from + Math.floor(lot() * (s.to - s.from)) + .35 + .3 * lot()
        : s.from + Math.floor(lot() * (s.to - s.from + 1))
    }
  }
  P.climbable = climb()
  if (P.climbable < rooms.length) {
    for (const s of shafts) s.blocked = []
    P.climbable = climb()
  }
  P.crawl = crawlways(P, luck('crawlways'))
  P.air = lofts(P, luck('air'))
  P.doorAt = early.doorAt
  P.hungAt = early.hungAt
  P.streets = streetsOf(P, luck('streets'))
  P.windows = [...rooms.flatMap(r => r.asks.windows || []), ...wayWindows(P, OUT)]
  P.panes = allow(P, rooms.flatMap(r => r.asks.panes || []))
  besides(P)
  P.nests = nestsOf(P)
  P.trails = trailsOf(P)
  delete P.doorAt
  delete P.hungAt
  for (const r of rooms) {
    delete r.asks.windows
    delete r.asks.panes
  }
  P.reached = walk().size
  return P
}
