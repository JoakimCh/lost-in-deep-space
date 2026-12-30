// How a room plans itself. When the ship is planned every room makes a light sketch: which lines it needs, and where it wants windows, out into space and into the corridor.
// It reports only that. What else it wants is its own affair, and is worked out when it is built (src/ship/rooms.js), round what it was given here.
// The planner tells it first what lies behind each piece of its walls, and says yes or no to every wish afterwards: only the planner knows what is on the other side.
//   windows: { room, side, x, z, deck, style, cells, across }   panes: { room, x, z, deck, axis }, as with doors: 0 towards high x, 1 towards high z
// side: 0 low x (stern), 1 high x (bow), 2 low z, 3 high z, as everywhere in the plan. x, z: its first cell, and a window runs on over `cells` of them. across: how wide it is, in metres
// style: which builder in src/ship/viewports.js
import { ROOMS } from './aboard.js'
import { manifest } from './manifest.js'
const NEXT = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const BLIND = new Set(['lift', 'stairs', 'ladder', 'duct', 'airwell', 'tram', 'station', 'airlock', 'reactor', 'service', 'suspension']) // shafts, tunnels, locks, and where people slept in the cold
const SHUT = new Set(['closet', 'freezer', 'armory', 'brig', 'morgue', 'shaftroom', 'cryo', 'tank', 'core', 'washroom', 'shower', 'server']) // what the game builds without a view: stores of value, cold rooms, small wet ones
const SOME = new Set(['storage', 'utility', 'engine', 'valves']), HIGH = new Set(['garden', 'arbor', 'mess', 'library', 'gym']) // work rooms have fewer. Of the tall halls only those where people spend time
const COMFORT = new Set(['lounge', 'library', 'hearth', 'chapel', 'mess', 'gym', 'school', 'garden', 'arbor', 'aquarium', 'diner']), WORK = new Set(['engineering', 'cargo', 'life'])
const LIVED = new Set(['homes', 'social', 'command', 'care']) // stretches of corridor where people pass their time
const styleOf = (r, as) => as === 'control' ? 'deck' : COMFORT.has(as) || r.type === 'captain' || r.type === 'senior' ? 'bay' : as === 'quarters' ? 'round' : as === 'storage' ? 'slit' : WORK.has(r.zone) ? 'port' : 'smooth'
const run = (L, most, along) => { for (const w of L) { if (!w.cells) continue; const [u, v] = along(w); for (let n = 1; n < most; n++) { const next = L.find(q => q.cells === 1 && q.side === w.side && q.x === w.x + u * n && q.z === w.z + v * n); if (!next) break; w.cells++; next.cells = 0 } } return L.filter(w => w.cells) } // one broad window over cells beside each other
const beside = w => w.side < 2 ? [0, 1] : [1, 0]

// What the planner tells a room about its walls. A piece of wall is one cell of one side: to is `space` (nothing of the ship in front of it), `way` (a corridor, and the wall between is free) or `shut` (anything else)
export function wallsOf(P, r, OUT) {
  const { get, at, rooms } = P, door = P.doorAt ||= new Set(P.doors.map(q => at(q.x, q.z, q.deck) * 2 + q.axis)), hung = P.hungAt ||= new Set(P.safety.map(s => s.cell * 4 + s.side)), out = []
  for (let z = r.z; z < r.z + r.h; z++) for (let x = r.x; x < r.x + r.w; x++) { if (get(x, z, r.deck) !== r.id) continue
    for (let side = 0; side < 4; side++) { const [u, v] = NEXT[side], b = get(x + u, z + v, r.deck); if (b === r.id) continue; let to = 'shut'
      if (b === OUT) { let clear = true; for (let a = x + u, c = z + v; clear && a >= 0 && c >= 0 && a < P.L && c < P.W; a += u, c += v) clear = get(a, c, r.deck) === OUT; if (clear) to = 'space' }
      else if (rooms[b]?.type === 'corridor') { const c = at(x + u, z + v, r.deck), back = side ^ 1; if (P.service[c] !== back && !hung.has(c * 4 + back) && !door.has(at(x - (side === 0), z - (side === 2), r.deck) * 2 + (side >> 1))) to = 'way' }
      out.push({ side, x, z, to }) } }
  return out
}
// The room's own sketch, from what it is, how large it is, and dice of its own: what changes in one room changes nothing in the next
export function sketch(r, walls, dice, must) {
  const t = ROOMS[r.type], as = t.as || r.type, asks = manifest(r, dice, must), windows = [], panes = []
  const sky = BLIND.has(r.type) || r.shaft !== undefined || SHUT.has(as) || as === 'observation' || (r.tall || 1) > 1 && !HIGH.has(as) ? [] : walls.filter(w => w.to === 'space')
  if (sky.length) {
    const style = styleOf(r, as), big = style === 'bay' || style === 'deck', wide = dice() < .3, few = SOME.has(as) ? .45 : .9, L = sky.map(w => ({ room: r.id, side: w.side, x: w.x, z: w.z, deck: r.deck, style, cells: 1, across: 0 })), rolls = L.map(() => dice())
    let mine = big ? L : L.filter((w, i) => rolls[i] < few); if (!mine.length) mine = [L[Math.floor(rolls[0] * L.length)]]
    const pair = !big && (style === 'smooth' || style === 'port') && dice() < .6, most = big ? [1, 2, 2, 3, 3, 3][Math.floor(dice() * 6)] : pair ? 2 : 1 // a large room may take one broad window or several smaller ones
    for (const w of run(mine, most, beside)) { w.across = pair && w.cells > 1 ? 5 : big ? w.cells * 4 - 1.2 : style === 'round' ? 1.2 : style === 'slit' ? 2.6 : wide ? 2.7 : 1.5; windows.push(w) }
  }
  if (asks.glass) { // into the corridor: up to three in a row, on the side where most of the wall is free
    const by = [[], [], [], []]; for (const w of walls) if (w.to === 'way') by[w.side].push(w); const L = by.sort((a, b) => b.length - a.length)[0], row = []; for (const w of L) { const p = row.at(-1); if (row.length < 3 && (!p || Math.abs(p.x - w.x) + Math.abs(p.z - w.z) === 1)) row.push(w) }
    for (const w of row.slice(0, 1 + Math.floor(dice() * 3))) panes.push({ x: w.x - (w.side === 0), z: w.z - (w.side === 2), deck: r.deck, axis: w.side >> 1, room: r.id, side: w.side })
  }
  return { ...asks, windows, panes }
}
// The planner's yes or no. Nobody may look from a public room straight at the door of somebody's cabin, and two rooms do not stare at each other across a corridor
export function allow(P, wishes) {
  const { get, rooms, at } = P, out = [], cells = new Map()
  for (const w of wishes) { const [u, v] = NEXT[w.side], x = w.x + (w.side === 0), z = w.z + (w.side === 2), way = at(x + u, z + v, w.deck), over = rooms[get(x + u * 2, z + v * 2, w.deck)]
    if (over && ROOMS[over.type]?.beds && P.doorAt.has(at(x + u - (w.side === 0), z + v - (w.side === 2), w.deck) * 2 + w.axis)) continue
    if (cells.has(way) && cells.get(way) !== w.room) continue; cells.set(way, w.room); const { side, ...pane } = w; out.push(pane) }
  return out
}
// The corridors are the planner's own: a window where one ends at the hull, straight ahead. Wide where people live, a plain port where they work
export function wayWindows(P, OUT) {
  const { rooms, get } = P, out = []
  for (const r of rooms) if (r.type === 'corridor') for (const w of wallsOf(P, r, OUT)) if (w.to === 'space') {
    const [u, v] = NEXT[w.side]; if (rooms[get(w.x - u, w.z - v, r.deck)]?.type !== 'corridor' || [[v, u], [-v, -u]].some(([a, b]) => rooms[get(w.x + a, w.z + b, r.deck)]?.type === 'corridor')) continue
    const lived = LIVED.has(r.street?.group); out.push({ room: r.id, side: w.side, x: w.x, z: w.z, deck: r.deck, style: lived ? 'smooth' : 'port', cells: 1, across: lived && !(P.service[P.at(w.x, w.z, r.deck)] >= 0) ? 2.7 : 1.5 }) } // the robots' passage takes a metre of the end wall
  return out
}
