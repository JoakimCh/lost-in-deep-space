// The robots' own way through the ship, inside one wall of the main corridors. The plan (src/plan/crawl.js) says which wall, and where the hatches are.
// That wall stands BY metres further into the corridor than the other one (the frame of that side in rooms.js is moved), and the passage lies behind it.
// Doorways in it are deep recesses, and the passage opens into them on both sides: there a robot crosses, and there a crouched person gets in. A
// pressure door ends it, for that wall must hold. The hatches in the face of the wall are the robots' (homes in bots.js). Inside is z -BY + .04 to IN.
import { M } from './geo.js'
import { Rng, hash, CELL } from './core.js'
import { P } from './sections.js'
import { roomAt, doorsOf } from './layout.js'
const { PANEL, STEEL, RUBBER, LAMP, GLOW, CERAMIC, GRATE } = M, SHELL = [.88, .88, .85]
export const BY = .48, IN = .29, HIGH = 1.14 // IN: how far behind the wall's face (at T) it is hollow, from the wall's own plane. HIGH: clear height
const SIDE = ['x0', 'x1', 'z0', 'z1'], cellsOf = r => Array.from({ length: Math.max(r.w, r.d) }, (_, i) => r.cx + (r.along === 'x' ? i : 0) + P.L * (r.cz + (r.along === 'x' ? 0 : i) + P.W * r.cy))

export function serviceSide(room) { // 'x0', 'x1', 'z0' or 'z1', or null
  if (!P?.crawl || !room?.main) return null; for (const c of cellsOf(room)) { const s = P.service[c]; if (P.crawl.used[c] && s >= 0 && s >> 1 === (room.along === 'x' ? 1 : 0)) return SIDE[s] } return null
}
// Does the passage go on into the next piece of the corridor at this end (e: 0 at the low end, 1 at the high one)?
export function goesOn(room, e) {
  const X = room.along === 'x', x = room.cx + (X ? e ? room.w : -1 : 0), z = room.cz + (X ? 0 : e ? room.d : -1), n = roomAt(x, room.cy, z); if (!n || n.along !== room.along || (X ? n.cz !== room.cz : n.cx !== room.cx) || serviceSide(n) !== serviceSide(room)) return false
  return doorsOf(room).some(d => d.kind === 'open' && [d.a, d.b].some(c => c[0] === x && c[1] === room.cy && c[2] === z))
}
export const hatchesOf = (room, side, W, D) => P.crawl.hatches.filter(h => h.out && h.deck === room.cy && h.x >= room.cx && h.x < room.cx + room.w && h.z >= room.cz && h.z < room.cz + room.d).map(h => { const x = (h.x - room.cx + .5) * CELL, z = (h.z - room.cz + .5) * CELL; return side === 'z0' ? x : side === 'z1' ? W - x : side === 'x0' ? D - z : z })

export function passage({ c, g, room, T, live, cond }, a, b, shut) { // the inside, between two doorways, in the frame of the wall. shut: [at a, at b], a wall across it
  const r = new Rng(hash(room.seed, 411, a * 10 | 0)), was = [g.rng, g.solid, c.r], z0 = .04 - BY, L = b - a, n = Math.max(1, Math.round(L / 1.3)), w = L / n, O = { rust: { kept: .05, worn: .25, green: .25, foul: .5 }[cond], grow: { kept: 0, worn: .1, green: .5, foul: .3 }[cond], ex: 2 }; g.rng = c.r = r; g.solid = false
  for (let i = 0; i < n; i++) { const x0 = a + i * w + .003, x1 = a + (i + 1) * w - .003, t = SHELL.map(v => v * r.r(.55, .66)); g.set(CERAMIC, t, O).slab(x0, .06, z0 - .03, x1, HIGH, z0, .004).slab(x0, .06, IN, x1, HIGH, IN + .02, .004).slab(x0, HIGH, z0 - .03, x1, HIGH + .02, IN + .02, .004) }
  g.set(PANEL, [.3, .31, .32], { rust: .3, grow: .1 }).slab(a, .001, z0 - .03, b, .008, IN + .02, .001); g.set(STEEL, [1.2, 1.2, 1.18], { rust: .1, grow: 0 }); for (const z of [.2, .54]) g.slab(a, .008, z0 + z - .035, b, .011, z0 + z + .035, .001) // worn bright by wheels
  g.set(GRATE, [.8, .8, .8], { rust: .4 }).slab(a, .95, z0, b, .965, z0 + .12, .002); for (let i = 0; i < 3; i++) g.set(RUBBER, [[.5, .2, .1], [.16, .16, .17], [.12, .25, .35]][i], { rust: 0, grow: .1 }).cyl([a, .983, z0 + .025 + i * .036], [b, .983, z0 + .025 + i * .036], .015, .015, 7)
  for (let i = 0; i < n; i++) { const m = a + (i + .5) * w; g.set(live ? LAMP : GLOW, live ? [.2, .75, .45] : [.03, .05, .04], { ex: live ? 1 : 0, rust: 0, grow: 0 }).slab(m - .05, .3, z0, m + .05, .312, z0 + .008, .001) } if (live && L > 1.5) for (let k = Math.max(1, Math.round(L / 6)), j = 0; j < k; j++) c.lamp([a + L * (j + .5) / k, .55, z0 + .3], [.035, .12, .075], 1, 2.6)
  g.solid = true; g.hit((a + b) / 2, HIGH + .06, (IN - BY) / 2, L, .12, BY + IN); g.hit((a + b) / 2, HIGH / 2, .02 - BY, L, HIGH, .04)
  shut.forEach((s, i) => { if (!s) return; const x = i ? b : a, d = i ? -.05 : .05; g.solid = false; g.set(PANEL, [.42, .44, .45], O).slab(Math.min(x, x + d), 0, z0 - .03, Math.max(x, x + d), HIGH, IN + .02, .006); g.solid = true; g.hit(x + d / 2, HIGH / 2, (IN - BY) / 2, .05, HIGH, BY + IN) })
  ;[g.rng, g.solid, c.r] = was
}
