// The windows in the hull. Most rooms that lie against it have one to every cell, and so has every corridor that ends there. The ship builds these and no others.
// side: 0 low x (stern), 1 high x (bow), 2 low z, 3 high z, as everywhere in the plan. x, z: its first cell, and it runs on over `cells` of them. across: how wide it is, in metres
// style: which builder in src/ship/viewports.js. It follows from what the room is for and whose district it is in; rooms where people spend their time get wide ones over two or three cells, others now and then over two
import { ROOMS } from './aboard.js'
const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const BLIND = new Set(['lift', 'stairs', 'ladder', 'duct', 'airwell', 'tram', 'station', 'airlock', 'reactor', 'service', 'suspension']) // shafts, tunnels, locks, and where people slept in the cold
const SHUT = new Set(['closet', 'freezer', 'armory', 'brig', 'morgue', 'shaftroom', 'cryo', 'tank', 'core', 'washroom', 'shower', 'server']) // what the game builds without a view: stores of value, cold rooms, small wet ones
const SOME = new Set(['storage', 'utility', 'engine', 'valves']), HIGH = new Set(['garden', 'arbor', 'mess', 'library', 'gym']) // work rooms have fewer. Of the tall halls only those where people spend time
const COMFORT = new Set(['lounge', 'library', 'hearth', 'chapel', 'mess', 'gym', 'school', 'garden', 'arbor', 'aquarium', 'diner']), WORK = new Set(['engineering', 'cargo', 'life'])
const styleOf = (r, as) => as === 'control' ? 'deck' : COMFORT.has(as) || r.type === 'captain' || r.type === 'senior' ? 'bay' : as === 'quarters' ? 'round' : as === 'storage' ? 'slit' : WORK.has(r.type === 'corridor' ? r.section : r.zone) ? 'port' : 'smooth'
export function windowsOf(P, dice, OUT) {
  const { rooms, get } = P, out = []
  for (const r of rooms) {
    const t = ROOMS[r.type], as = t?.as || r.type, way = r.type === 'corridor'; if (BLIND.has(r.type) || r.shaft !== undefined || !way && (SHUT.has(as) || as === 'observation' || (r.tall || 1) > 1 && !HIGH.has(as))) continue
    const style = styleOf(r, as), big = style === 'bay' || style === 'deck', wide = dice() < .3, few = SOME.has(as) ? .45 : .9, L = []
    for (let z = r.z; z < r.z + r.h; z++) for (let x = r.x; x < r.x + r.w; x++) { if (get(x, z, r.deck) !== r.id) continue; for (let k = 0; k < 4; k++) { const [u, v] = NEXT[k]; let clear = true; for (let a = x + u, b = z + v; clear && a >= 0 && b >= 0 && a < P.L && b < P.W; a += u, b += v) clear = get(a, b, r.deck) === OUT; if (!clear) continue // no other part of the ship in front of it
      if (way) { const back = rooms[get(x - u, z - v, r.deck)], beside = [[v, u], [-v, -u]].some(([a, b]) => rooms[get(x + a, z + b, r.deck)]?.type === 'corridor'); if (back?.type !== 'corridor' || beside) continue } // only straight ahead, where it ends
      L.push({ room: r.id, side: k, x, z, deck: r.deck, style, cells: 1, across: 0 }) } }
    const rolls = L.map(() => dice()), kept = way || big ? L : L.filter((w, i) => rolls[i] < few), mine = kept.length || !L.length ? kept : [L[Math.floor(rolls[0] * L.length)]]
    const pair = !big && !way && (style === 'smooth' || style === 'port') && dice() < .6, most = big ? 3 : 2
    if (big || pair) for (const w of mine) { if (!w.cells) continue; const [u, v] = w.side < 2 ? [0, 1] : [1, 0]; for (let n = 1; n < most; n++) { const next = mine.find(q => q.cells === 1 && q.side === w.side && q.x === w.x + u * n && q.z === w.z + v * n); if (!next) break; w.cells++; next.cells = 0 } } // one broad window over the cells beside each other
    for (const w of mine) if (w.cells) { w.across = pair && w.cells > 1 ? 5 : big ? w.cells * 4 - 1.2 : style === 'round' ? 1.2 : style === 'slit' ? 2.6 : wide && !(way && P.service[P.at(w.x, w.z, w.deck)] >= 0) ? 2.7 : 1.5; out.push(w) } // in a corridor the robots' passage takes a metre of the end wall
  }
  return out
}
// Between a room and the corridor beside it, where the manifest wants one: up to three in a row, a cell each. axis as with doors: 0 towards high x, 1 towards high z
export function panesOf(P, dice) {
  const { rooms, get, at } = P, out = [], door = new Set(P.doors.map(q => at(q.x, q.z, q.deck) * 2 + q.axis)), hung = new Set(P.safety.map(s => s.cell * 4 + s.side))
  for (const r of rooms) if (r.asks.glass) {
    const by = [[], [], [], []]; for (let z = r.z; z < r.z + r.h; z++) for (let x = r.x; x < r.x + r.w; x++) for (let k = 0; k < 4; k++) { const [u, v] = NEXT[k], b = get(x + u, z + v, r.deck); if (rooms[b]?.type !== 'corridor') continue
      const c = at(x + u, z + v, r.deck), back = k ^ 1, q = { x: x - (k === 0), z: z - (k === 2), deck: r.deck, axis: k >> 1, room: r.id }; if (P.service[c] !== back && !hung.has(c * 4 + back) && !door.has(at(q.x, q.z, q.deck) * 2 + q.axis)) by[k].push(q) }
    const L = by.sort((a, b) => b.length - a.length)[0]; let run = []; for (const q of L) { const p = run.at(-1); if (run.length < 3 && (!p || Math.abs(p.x - q.x) + Math.abs(p.z - q.z) === 1)) run.push(q) } out.push(...run.slice(0, 1 + Math.floor(dice() * 3)))
  }
  return out
}
