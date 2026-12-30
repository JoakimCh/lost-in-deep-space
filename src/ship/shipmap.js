// The two maps on the corridor walls of the planned ship. Both are drawn from the plan itself, so neither can show anything but what is there.
// nearby: the rooms of this section, numbered, turned so that what is to his right hangs to the right. PROPS.directory draws it.
// shipMap: an enamel plate with the whole deck, and the ship seen from the side under it with this deck marked. The idea of the deck plan comes from the voxel engine (js/poster.js).
import { CELL, secX, secZ } from './core.js'
import { M } from './geo.js'
import { P, allRooms } from './sections.js'
import { roomColour } from '../plan/draw.js'
import { ZONES } from '../plan/aboard.js'
import { nameOf, catOf } from './plan.js'
import { text } from './signs.js'

const { CERAMIC, STEEL } = M, css = (v, k = 1) => [1, 3, 5].map(i => (parseInt(v.slice(i, i + 2), 16) / 255) ** 2.2 * k), GREY = '#5b6f69'
const colourOf = q => q.type === 'corridor' || q.plan === undefined ? GREY : roomColour(P.rooms[q.plan])
const onDeck = y => allRooms().filter(q => q.cy <= y && q.cy + (q.h || 1) > y) // a hall shows on every deck it reaches

export function nearby(g, room) { // g stands in the wall, facing the corridor
  const o = g.pt([0, 0, 0]), a = g.pt([1, 0, 0]), b = g.pt([0, 0, -1]), R = [Math.round(a[0] - o[0]), Math.round(a[2] - o[2])], U = [Math.round(b[0] - o[0]), Math.round(b[2] - o[2])], turn = (x, z) => [x * R[0] + z * R[1], -(x * U[0] + z * U[1])] // right and down on the board
  const sx = secX(room.cx), sz = secZ(room.cz), L = onDeck(room.cy).filter(q => secX(q.cx) === sx && secZ(q.cz) === sz), names = [...new Map(L.filter(nameOf).map(q => [nameOf(q), catOf(q.type)[1]]))].sort((a, b) => a[0] < b[0] ? -1 : 1), has = new Set(L)
  const F = L.map(q => { const p = turn(q.cx, q.cz), e = turn(q.cx + q.w, q.cz + q.d); return [Math.min(p[0], e[0]), Math.min(p[1], e[1]), Math.abs(p[0] - e[0]), Math.abs(p[1] - e[1])] }), x0 = Math.min(...F.map(f => f[0])), y0 = Math.min(...F.map(f => f[1])), x1 = Math.max(...F.map(f => f[0] + f[2])), y1 = Math.max(...F.map(f => f[1] + f[3]))
  const K = Math.min(1.05 / (x1 - x0), 1.04 / (y1 - y0), .087), me = turn(room.cx + o[0] / CELL, room.cz + o[2] / CELL)
  const gates = q => q._doors.filter(d => d.kind !== 'vent' && d.a[1] === room.cy && inside(q, d.a)).map(d => { const p = turn((d.a[0] + d.b[0] + 1) / 2, (d.a[2] + d.b[2] + 1) / 2); return [p[0] - x0, p[1] - y0] })
  return { K, names, me: [me[0] - x0, me[1] - y0], rooms: L.map((q, i) => [F[i][0] - x0, F[i][1] - y0, F[i][2], F[i][3], catOf(q.type)[1], names.findIndex(e => e[0] === nameOf(q)), gates(q)]) }
}
const inside = (q, c) => c[0] >= q.cx && c[0] < q.cx + q.w && c[2] >= q.cz && c[2] < q.cz + q.d

export function shipMap(c, room) { // 2.4 m wide, centred, its back at z = 0. Always the bow to the right
  const { g } = c, y = room.cy, W = 2.24, q = W / P.L, x = a => (a - P.L / 2) * q, top = 1.98, down = b => top - b * q * 1.15, O = { rust: 0, grow: .15, ex: 2 }, PAPER = [.86, .84, .76], DARK = [.07, .09, .09], RED = [.8, .05, .03], o = g.pt([0, 0, 0]), mine = room.cx + o[0] / CELL
  const flat = (a, b, e, f, z, col) => { g.set(CERAMIC, col, O); g.quad([a, e, z], [b, e, z], [b, f, z], [a, f, z], [0, 0, 1], [a, e, b, e, b, f, a, f]) }, bed = .034, was = g.solid
  g.set(STEEL, [.5, .5, .5], { rust: .4 }).slab(-1.2, .94, 0, 1.2, 2.3, .028, .01); g.solid = false; g.set(CERAMIC, PAPER, O).slab(-1.18, .96, .02, 1.18, 2.28, bed, .012); for (const a of [-1.14, 1.14]) for (const b of [1, 2.24]) g.set(STEEL, [1.2, 1.2, 1.1], { rust: .3 }).cyl([a, b, bed], [a, b, bed + .005], .011, .009, 8)
  text(g, `DECK ${y}`, -.92, 2.14, bed + .003, .13, DARK, { grow: .1 }); text(g, 'YOU ARE HERE', .86, 2.14, bed + .003, .062, RED, { grow: .1 }); text(g, '← STERN', -1, down(P.W) - .05, bed + .003, .055, PAPER, { ink: 1, pad: 0, grow: .1 }); text(g, 'BOW →', 1.03, down(P.W) - .05, bed + .003, .055, PAPER, { ink: 1, pad: 0, grow: .1 })
  // this deck: a dark outline first, then every room on it with a hair of the dark showing round it
  const L = onDeck(y), gap = Math.min(.0012, q * .08); for (const r of L) flat(x(r.cx) - .004, x(r.cx + r.w) + .004, down(r.cz + r.d) - .004, down(r.cz) + .004, bed + .002, DARK)
  for (const r of L) { const way = r.type === 'corridor'; flat(x(r.cx) + (way ? 0 : gap), x(r.cx + r.w) - (way ? 0 : gap), down(r.cz + r.d) + (way ? 0 : gap), down(r.cz) - (way ? 0 : gap), bed + .0035, way ? [.72, .72, .66] : ['lift', 'stairs'].includes(r.type) ? [.03, .22, .5] : css(colourOf(r), .85)) }
  const dot = (a, b, s) => { for (const [k, z, col] of [[1.7, .005, PAPER], [1, .0065, RED]]) g.set(CERAMIC, col, O).cyl([a, b, bed + z - .001], [a, b, bed + z], s * k, s * k, 14) }; dot(x(mine), down(room.cz + o[2] / CELL), .011)
  // from the side: one bar for each deck, coloured by what that part of it is for. Halls stand up through the decks, lifts are the thin blue lines
  const h = Math.min(.055, .34 / P.D), y0 = 1.03, at = k => y0 + k * h; for (const s of P.districts) { const on = s.deck === y; flat(x(s.x0) + .001, x(s.x1 + 1) - .001, at(s.deck) + .002, at(s.deck + 1) - .002, bed + .002, css(ZONES[s.zone].colour, on ? .95 : .3)) }
  for (const s of P.shafts) if (s.type === 'lift') flat(x(s.x + .1), x(s.x + .9), at(s.from) + .008, at(s.to + 1) - .008, bed + .0035, [.03, .22, .5])
  for (const [a, b] of [[at(y) - .003, at(y) + .001], [at(y + 1) - .001, at(y + 1) + .003]]) flat(x(0) - .03, x(P.L) + .03, a, b, bed + .0035, RED); dot(x(mine), at(y + .5), Math.min(.011, h * .3))
  for (let k = 0; k < P.D; k++) text(g, String(k), -1.145, at(k + .5), bed + .003, h * .8, k === y ? RED : PAPER, { ink: k === y ? 0 : 1, pad: .1, grow: .1 })
  g.solid = was; g.hit(0, 1.62, .02, 2.4, 1.36, .05)
}
