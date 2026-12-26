// The ship's own hands: a floor scrubber, a gardener, a welder that lives on the wall, and the hatches they come out of.
// Shapes only, and where they belong. They move in game/robots.js. Unlike everything people brought along they are white, smooth and looked after.
import { M, Geo, curve } from './geo.js'
import { Rng, hash } from './core.js'
import { text } from './signs.js'
const { PANEL, STEEL, RUBBER, FABRIC, LAMP, GLOW, CERAMIC, LEAF, DIRT } = M, TAU = Math.PI * 2, O = { rust: .04, grow: .02 }, SHELL = [.93, .93, .9], S2 = { ...O, ex: 2 }, GREY = [.62, .64, .66]

export function scrubber(g, on = 1) { // low and round, a skirt of brushes and a lamp for a face
  g.set(RUBBER, [1, 1, 1], O).cyl([0, .03, 0], [0, .1, 0], .25, .25, 24); g.set(CERAMIC, SHELL, S2).lathe(0, .1, 0, [[.23, 0], [.245, .04], [.235, .24], [.18, .32], [0, .345]], 28); g.set(CERAMIC, [.9, .5, .08], S2).cyl([0, .2, 0], [0, .225, 0], .2465, .2455, 28, false); g.set(RUBBER, [.5, .5, .5], O).cyl([0, .3, 0], [0, .304, 0], .2445, .24, 28, false)
  g.set(STEEL, [1.2, 1.2, 1.2], O).cyl([0, .42, -.05], [0, .62, -.05], .022, .018, 9); g.set(CERAMIC, SHELL, S2).blob(0, .67, -.03, .115, .075, .08, 16, 0); g.set(RUBBER, [.25, .25, .27], O).cyl([0, .67, .02], [0, .67, .052], .052, .05, 18); g.set(on ? LAMP : RUBBER, on ? [.4, 1, .55] : [.3, .3, .3], { ex: on }).cyl([0, .67, .05], [0, .67, .056], .034, .031, 14)
  g.set(STEEL, GREY, O).box(0, .33, .2, .26, .05, .12, .01); g.set(FABRIC, [1, .95, .8], O); for (let i = 0; i < 18; i++) { const a = i * .349; g.box(Math.cos(a) * .27, .03, Math.sin(a) * .27, .05, .05, .05, .01) }
}
// lift(from) marks the parts on the telescope, tip(from) those that nod with the spout
export function gardener(g, lift = () => {}, tip = () => {}, on = 1) {
  g.set(RUBBER, [.6, .6, .6], O); for (const s of [-1, 1]) for (const z of [-.15, .15]) g.cyl([s * .17, .07, z], [s * .225, .07, z], .07, .07, 16); g.set(CERAMIC, SHELL, S2).slab(-.18, .07, -.25, .18, .2, .25, .05); g.set(CERAMIC, [.35, .6, .3], S2).slab(-.183, .15, -.2, .183, .165, .2, .001)
  g.set(CERAMIC, [.26, .42, .46], { ...O, ex: 2 }).lathe(0, .2, -.05, [[0, 0], [.15, 0], [.155, .02], [.155, .3], [.13, .345], [0, .35]], 24); g.set(STEEL, [1.4, 1.4, 1.4], O); for (const y of [.215, .36, .5]) g.cyl([0, y, -.05], [0, y + .015, -.05], .158, .158, 24, false); g.set(CERAMIC, [.6, .82, .86], S2).cyl([0, .24, -.05], [0, .43, -.05], .1565, .1565, 24, false)
  g.set(STEEL, [1.3, 1.3, 1.3], O).cyl([0, .2, .15], [0, .66, .15], .028, .028, 12) // back pot: it keeps one for itself
  g.set(CERAMIC, [.8, .38, .24], S2).lathe(-.03, .55, -.08, [[0, 0], [.045, 0], [.062, .085], [.066, .085], [.066, .1], [.056, .1], [.05, .075], [0, .075]], 14); g.set(LEAF, [.45, .85, .3], { rust: .3 }); for (let i = 0; i < 7; i++) { const a = i * .9; g.leaf([-.03, .63, -.08], [Math.cos(a), 1.5, Math.sin(a)], .17, .06, 1.3, 4, 1) }
  let n = g.n; g.set(STEEL, [1.6, 1.6, 1.6], O).cyl([0, .5, .15], [0, .93, .15], .019, .019, 12); g.set(CERAMIC, SHELL, S2).blob(0, .99, .15, .1, .085, .09, 18, 0); g.set(RUBBER, [.2, .2, .22], O).blob(0, 1.0, .19, .083, .035, .062, 16, 0); g.set(on ? LAMP : RUBBER, on ? [.45, 1, .5] : [.3, .3, .3], { ex: on }); for (const s of [-1, 1]) g.blob(s * .034, 1.002, .246, .013, .017, .007, 10, 0); g.set(CERAMIC, [.95, .82, .45], S2).lathe(0, 1.045, .14, [[.17, 0], [.165, .008], [.075, .02], [.07, .07], [.05, .085], [0, .088]], 22); lift(n) // the straw hat is not regulation
  n = g.n; g.set(STEEL, [1.9, 1.2, .7], O).tube(curve([[.09, .9, .16], [.15, .95, .28], [.12, 1.1, .42], [.03, 1.13, .54], [0, 1.06, .62]], 14), .0125, 8); g.cyl([0, 1.065, .615], [0, 1.02, .65], .016, .036, 12); g.set(RUBBER, [.7, .7, .7], O).blob(.1, .91, .17, .026, .026, .026, 9, 0); lift(n); tip(n)
}
export function welder(g, leg = () => {}, on = 1) { // flat on a wall: y points out into the room, z is where its torch is. leg null: without legs, game/welders.js moves its own
  g.set(CERAMIC, SHELL, S2).lathe(0, .05, -.02, [[0, 0], [.11, 0], [.135, .03], [.12, .075], [.07, .095], [0, .1]], 20); g.set(CERAMIC, [.95, .5, .06], S2).cyl([0, .077, -.02], [0, .092, -.02], .1365, .1345, 20, false); g.set(STEEL, GREY, O).cyl([-.05, .13, -.05], [.05, .13, -.05], .03, .03, 12); g.set(RUBBER, [.5, .5, .5], O).tube(curve([[.05, .13, -.05], [.12, .16, .02], [.07, .13, .1], [.02, .09, .13]], 10), .011, 7)
  g.set(STEEL, [1.3, 1.3, 1.3], O).cyl([0, .1, .06], [0, .1, .14], .024, .018, 10).cyl([0, .1, .14], [0, .035, .2], .014, .006, 8); g.set(RUBBER, [.2, .2, .2], O).cyl([0, .13, .05], [0, .145, .09], .03, .027, 14); g.set(on ? LAMP : RUBBER, on ? [.3, .7, 1] : [.3, .3, .3], { ex: on }).cyl([0, .145, .089], [0, .147, .093], .018, .016, 12)
  if (leg) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const n = g.n, z = .06 - i * .085, e = .15 - i * .15; g.set(STEEL, GREY, O).tube(curve([[s * .1, .075, z], [s * .19, .15, (z + e) / 2], [s * .265, .02, e]], 8), t => .013 * (1.1 - t * .5), 7); g.set(RUBBER, [.5, .5, .5], O).cyl([s * .265, 0, e], [s * .265, .02, e], .026, .02, 10); leg(n, s, i) }
}
export const HOLE = { w: .66, h: .74 } // of a hatch; the shutter itself is drawn by game/robots.js

const WANTS = { corridor: .55, garden: .8, hydro: .8, lounge: .6, quarters: .32, mess: .5, medbay: .6, library: .5, school: .5, chapel: .4, kitchen: .5, galley: .35, laundry: .5, workshop: .4, station: .7, mall: .7, diner: .5, gym: .3, server: .4, datahall: .5, engine: .3, utility: .4, cryo: .4 }
// k: { c, g, room, W, D, T, sides, crossing, inWall, wet, cond, live, tears }. Runs after the furniture, takes only what floor is left. Returns the hatches.
export function homes(k) {
  const { c, g, room, W, D, T, sides, crossing, inWall, cond } = k, out = [], r = new Rng(hash(room.seed, 135)), was = [g.rng, g.solid, c.r]; if (k.wet || room.nest || room.den || room.sealed || room.space || T < .15) return out
  const free = (P, Q) => { const lo = [Math.min(P[0], Q[0]), Math.min(P[2], Q[2])], hi = [Math.max(P[0], Q[0]), Math.max(P[2], Q[2])], b = g.colliders; for (let i = 0; i < b.length; i += 6) if (b[i] < hi[0] && b[i + 3] > lo[0] && b[i + 2] < hi[1] && b[i + 5] > lo[1] && b[i + 4] > .04 && b[i + 1] < 1) return false; return true }
  g.rng = c.r = r; const want = r.f() < (WANTS[room.type] || .12) * (cond === 'foul' ? .4 : 1) ? room.type === 'corridor' && Math.max(W, D) > 30 ? 2 : 1 : 0
  for (let q = 0, t = 0; q < want && t < 26; t++) inWall(r.pick(room.type === 'corridor' ? (W > D ? ['z0', 'z1'] : ['x0', 'x1']) : ['x0', 'x1', 'z0', 'z1']), (len, side) => {
    const u = r.r(T + .5, len - T - .5), sd = side || 0; if (!free(g.pt([u - .42, 0, T + .02]), g.pt([u + .42, 0, T + 1])) || free(g.pt([u - .4, 0, .02]), g.pt([u - .3, 0, T - .02])) || free(g.pt([u + .3, 0, .02]), g.pt([u + .4, 0, T - .02]))) return
    const p = g.pt([u, 0, T]), e = g.pt([u, 0, T + 1]); if (k.nearFrame(p, .7) || k.uses.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < .7 && o.p[1] < 1) || out.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < 8)) return
    if (k.tears.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < o.w / 2 + .4)) return; const a = HOLE.w / 2, h = HOLE.h; g.push().move(u, 0, T); g.solid = false
    g.set(CERAMIC, [.012, .012, .014], S2).slab(-a, .01, .0, a, h, .075, 0); g.set(CERAMIC, SHELL, S2).slab(-a - .075, 0, 0, -a, h + .13, .13, .018).slab(a, 0, 0, a + .075, h + .13, .13, .018).slab(-a, h, 0, a, h + .13, .15, .018); g.set(RUBBER, [.4, .4, .4], O).slab(-a, h - .012, .07, a, h, .13, 0); g.set(CERAMIC, [.9, .5, .08], S2); for (const s of [-1, 1]) g.slab(s * (a + .038) - .012, .1, .125, s * (a + .038) + .012, .42, .132, .001)
    g.set(STEEL, GREY, O).slab(-a - .02, 0, .02, a + .02, .008, .34, .002); g.set(RUBBER, [.7, .7, .7], O); for (const s of [-.17, .17]) for (let z = .3; z < 1.1; z += .16) if (r.f() < .8) g.slab(s - .024, .001, z, s + .024, .0022, z + .1, 0) // two worn tracks lead up to it
    const tag = 'M' + (10 + hash(room.seed, 136, q) % 89); text(g, tag, -a + .1, h + .068, .1505, .055, SHELL, { ink: 1, pad: 0 }); g.set(k.live ? LAMP : GLOW, k.live ? [.45, 1, .5] : [.05, .09, .06], { ex: k.live ? 1 : 0 }).slab(a - .14, h + .055, .149, a - .04, h + .078, .153, .001); g.pop(); g.solid = true; g.hit(u, h / 2, T + .06, HOLE.w + .15, h, .12)
    c.use('look', [0, 0, 0], { what: 'hatch' }); const me = k.uses[k.uses.length - 1]; me.p = [p[0] + (e[0] - p[0]) * .16, .45, p[2] + (e[2] - p[2]) * .16]; me.label = 'A small hatch'; out.push({ p, tag, n: [Math.round(e[0] - p[0]), Math.round(e[2] - p[2])] }); q++
  })
  if (r.f() < { kept: 0, worn: .025, green: .03, foul: .08 }[cond]) for (let t = 0; t < 14; t++) { // one that never got back to its hatch
    const x = r.r(T + .5, W - T - .5), z = r.r(T + .5, D - T - .5); if (!free([x - .4, 0, z - .4], [x + .4, 0, z + .4]) || crossing.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.4)) continue; const kind = r.i(0, 2); g.solid = false; g.push().move(x, 0, z).rotY(r.r(0, 6)); if (kind === 0) g.move(0, .26, 0).rotX(1.75).move(0, -.1, 0), scrubber(g, 0); else if (kind === 1) g.move(0, .19, 0).rotZ(1.53), gardener(g, undefined, undefined, 0); else g.move(0, .16, 0).rotX(3.05), welder(g, undefined, 0); g.pop(); g.solid = true; g.hit(x, .15, z, .5, .3, .5); c.use('look', [x, .25, z], { what: 'deadbot', label: 'A robot' }); break }
  ;[g.rng, g.solid, c.r] = was; return out
}
