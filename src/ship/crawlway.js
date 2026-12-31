// The robots' own way through the ship, inside one wall of the main corridors. The plan (src/plan/crawl.js) says which
// wall, and where the hatches are.
// That wall stands BY metres further into the corridor than the other one (the frame of that side in rooms.js is
// moved), and the passage lies behind it.
// Doorways in it are deep recesses, and the passage opens into them on both sides: there a robot crosses, and there a
// crouched person gets in. A
// pressure door ends it, for that wall must hold. The hatches in the face of the wall are the robots' (homes in
// bots.js). Inside is z -BY + .04 to IN.
import { M } from './geo.js'
import { CELL } from './core.js'
import { P } from './sections.js'
import { roomAt, doorsOf } from './layout.js'
import { HOLE } from './bots.js'
import { diceFor } from '../lib/chance.js'

const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC, GRATE } = M
const SHELL = [.88, .88, .85]
// IN: how far behind the wall's face (at T) it is hollow, from the wall's own plane. HIGH: clear height, as low as
// somebody crouching (.95 and a little) gets through
export const BY = .48
export const IN = .29
export const HIGH = 1.06
const SIDE = ['x0', 'x1', 'z0', 'z1']
const cellsOf = r =>
  Array.from({ length: Math.max(r.w, r.d) }, (_, i) =>
    r.cx + (r.along === 'x' ? i : 0) + P.L * (r.cz + (r.along === 'x' ? 0 : i) + P.W * r.cy))

export function serviceSide(room) { // 'x0', 'x1', 'z0' or 'z1', or null
  if (!P?.crawl || !room?.main) return null
  for (const c of cellsOf(room)) {
    const s = P.service[c]
    if (P.crawl.used[c] && s >= 0 && s >> 1 === (room.along === 'x' ? 1 : 0)) return SIDE[s]
  }
  return null
}

// Does the passage go on into the next piece of the corridor at this end (e: 0 at the low end, 1 at the high one)?
export function goesOn(room, e) {
  const X = room.along === 'x'
  const x = room.cx + (X ? e ? room.w : -1 : 0)
  const z = room.cz + (X ? 0 : e ? room.d : -1)
  const n = roomAt(x, room.cy, z)
  if (!n || n.along !== room.along || (X ? n.cz !== room.cz : n.cx !== room.cx) ||
    serviceSide(n) !== serviceSide(room))
  {
    return false
  }
  return doorsOf(room).some(d =>
    d.kind === 'open' && [d.a, d.b].some(c => c[0] === x && c[1] === room.cy && c[2] === z)
  )
}

export const hatchesOf = (room, side, W, D, out = true) =>
  P.crawl.hatches.filter(h =>
    !!h.out === out && h.deck === room.cy && h.x >= room.cx && h.x < room.cx + room.w && h.z >= room.cz &&
    h.z < room.cz + room.d
  ).map(h => {
    const x = (h.x - room.cx + .5) * CELL
    const z = (h.z - room.cz + .5) * CELL
    return side === 'z0' ? x : side === 'z1' ? W - x : side === 'x0' ? D - z : z
  })

// The hatches from a passage into the room behind it: [side of the room, [places along that wall]], or null
export function backHatches(room, W, D) {
  if (!P?.crawl || room.type === 'corridor') return null
  const by = {}
  for (const h of P.crawl.hatches) {
    if (h.out || h.room !== room.plan) continue
    const k = h.side
    const x = h.x + (k === 0 ? -1 : k === 1 ? 1 : 0)
    const z = h.z + (k === 2 ? -1 : k === 3 ? 1 : 0)
    const side = SIDE[k ^ 1]
    const u = (x - room.cx + .5) * CELL
    const v = (z - room.cz + .5) * CELL
    if (!serviceSide(roomAt(h.x, h.deck, h.z))) continue
    ;(by[side] ||= []).push(side === 'z0' ? u : side === 'z1' ? W - u : side === 'x0' ? D - v : v)
  }
  const side = Object.keys(by).sort((a, b) => by[b].length - by[a].length)[0]
  return side ? [side, by[side]] : null
}

// the inside, between two doorways, in the frame of the wall. doors: [hatches into the corridor, hatches into the rooms
// behind]. shut: [at a, at b], a wall across it
export function passage({ c, g, room, T, live, cond, doors }, a, b, shut) {
  const r = diceFor('crawlway', room.seed, a * 10 | 0)
  const z0 = .04 - BY
  const L = b - a
  const n = Math.max(1, Math.round(L / 1.3))
  const w = L / n
  const O = { rust: { kept: .05, worn: .25, green: .25, foul: .5 }[cond],
    grow: { kept: 0, worn: .1, green: .5, foul: .3 }[cond], ex: 2 }
  g.own(r, c)
  for (let i = 0; i < n; i++) {
    const x0 = a + i * w + .003
    const x1 = a + (i + 1) * w - .003
    const t = SHELL.map(v => v * r.r(.55, .66))
    g.set(CERAMIC, t, O).slab(x0, .06, z0 - .03, x1, HIGH, z0, .004).slab(x0, .06, IN, x1, HIGH, IN + .02, .004).slab(
      x0,
      HIGH,
      z0 - .03,
      x1,
      HIGH + .02,
      IN + .02,
      .004
    )
  }
  // worn bright by wheels
  g.set(PANEL, [.3, .31, .32], { rust: .3, grow: .1 }).slab(a, .001, z0 - .03, b, .008, IN + .02, .001)
  g.set(STEEL, [1.2, 1.2, 1.18], { rust: .1, grow: 0 })
  for (const z of [.2, .54]) g.slab(a, .008, z0 + z - .035, b, .011, z0 + z + .035, .001)
  g.set(GRATE, [.8, .8, .8], { rust: .4 }).slab(a, .87, z0, b, .885, z0 + .12, .002)
  for (let i = 0; i < 3; i++) {
    g.set(RUBBER, [[.5, .2, .1], [.16, .16, .17], [.12, .25, .35]][i], { rust: 0, grow: .1 }).cyl([a, .903,
      z0 + .025 + i * .036], [b, .903, z0 + .025 + i * .036], .015, .015, 7)
  }
  for (let i = 0; i < n; i++) {
    const m = a + (i + .5) * w
    g.set(live ? LAMP : GLOW, live ? [.2, .75, .45] : [.03, .05, .04], { ex: live ? 1 : 0, rust: 0, grow: 0 }).slab(
      m - .05,
      .3,
      z0,
      m + .05,
      .312,
      z0 + .008,
      .001
    )
  }
  if (live && L > 1.5) {
    for (let k = Math.max(1, Math.round(L / 6)), j = 0; j < k; j++) {
      c.lamp([a + L * (j + .5) / k, .55, z0 + .3], [.035, .12, .075], 1, 2.6)
    }
  }
  // from in here
  doors.forEach((L, back) => {
    for (const u of L) {
      if (u > a + .45 && u < b - .45) {
        const m = HOLE.w / 2
        const h = HOLE.h
        const s = back ? 1 : -1
        const z = back ? z0 : IN
        const q = (x0, y0, d0, x1, y1, d1, e) =>
          g.slab(x0, y0, Math.min(z + s * d0, z + s * d1), x1, y1, Math.max(z + s * d0, z + s * d1), e)
        g.set(CERAMIC, SHELL, O)
        q(u - m - .06, .01, 0, u - m, h + .06, .022, .006)
        q(u + m, .01, 0, u + m + .06, h + .06, .022, .006)
        q(u - m, h, 0, u + m, h + .06, .022, .006)
        for (let i = 0; i < 7; i++) {
          g.set(CERAMIC, i & 1 ? [.6, .61, .6] : [.72, .72, .7], O)
          q(u - m, .012 + i * .104, 0, u + m, .108 + i * .104, .01, .003)
        }
        g.set(live ? LAMP : GLOW, live ? [.45, 1, .5] : [.05, .09, .06], { ex: live ? 1 : 0, rust: 0, grow: 0 })
        q(u + m - .12, h + .02, .021, u + m - .03, h + .04, .024, .001)
      }
    }
  })
  g.solid = true
  g.hit((a + b) / 2, HIGH + .06, (IN - BY) / 2, L, .12, BY + IN)
  g.hit((a + b) / 2, HIGH / 2, .02 - BY, L, HIGH, .04)
  shut.forEach((s, i) => {
    if (!s) return
    const x = i ? b : a
    const d = i ? -.05 : .05
    g.solid = false
    g.set(PANEL, [.42, .44, .45], O).slab(Math.min(x, x + d), 0, z0 - .03, Math.max(x, x + d), HIGH, IN + .02, .006)
    g.solid = true
    g.hit(x + d / 2, HIGH / 2, (IN - BY) / 2, .05, HIGH, BY + IN)
  })
  g.back()
}
