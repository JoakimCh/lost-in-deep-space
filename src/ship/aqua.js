// Aquariums. The glass is four quads of WATER; everything behind it (fish, weed, sand, light) is drawn in the shader, see id 21 in render/lib.js.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { Rng, hash } from './core.js'
const { CERAMIC, STEEL, LAMP, WATER, GLOW, FABRIC, TIMBER, RUBBER } = M, SHELL = [.95, .95, .92], NEAT = { rust: .1, grow: .1 }, O = { rust: .3, grow: .35 }
export const Y0 = .6, Y1 = 2.3
// The glass round x, z in the current frame. ix: half length .5 + ix * .25 (0-11), iz: half depth .3 + iz * .2 (0-4). sides: which faces to draw
export function glass(g, x, z, ix, iz, on, sides = 'fblr') {
  const hx = .5 + ix * .25, hz = .3 + iz * .2, c = g.pt([x, 0, z]), a = g.pt([x + 1, 0, z]), swap = Math.abs(a[2] - c[2]) > .5, was = g.solid, uv = p => { const q = g.pt(p); return [q[0] - c[0] + 10, q[2] - c[2] + 10] }; g.solid = false
  if (on) g.set(WATER, [1, 1, 1], { rust: 0, grow: 0, ex: 132 + ix + 12 * iz + (swap ? 60 : 0) }); else g.set(CERAMIC, [.035, .06, .035], { rust: 0, grow: .2, ex: 2 })
  const F = { f: [[-hx, hz], [hx, hz], [0, 0, 1]], b: [[hx, -hz], [-hx, -hz], [0, 0, -1]], r: [[hx, hz], [hx, -hz], [1, 0, 0]], l: [[-hx, -hz], [-hx, hz], [-1, 0, 0]] }
  for (const s of sides) { const [p, q, n] = F[s], A = [x + p[0], Y0, z + p[1]], B = [x + q[0], Y0, z + q[1]], C = [x + q[0], Y1, z + q[1]], D = [x + p[0], Y1, z + p[1]]; g.quad(A, B, C, D, n, [...uv(A), ...uv(B), ...uv(C), ...uv(D)]) } g.solid = was; return [hx, hz]
}
export const AQUA = {
  aquarium(k) { // one long tank down the middle, from hip to over his head, and seats to look at it from
    const { c, g, W, D, H, T, room } = k, r = new Rng(hash(room.seed, 222)), along = W >= D, L = along ? W : D, Q = along ? D : W, on = c.lampState(.88) ? 1 : 0, ix = Math.max(2, Math.min(11, Math.floor((L / 2 - T - 1.9 - .5) / .25))), iz = Math.max(0, Math.min(4, Math.floor((Q / 2 - T - 1.75 - .3) / .2)))
    g.push().move(W / 2, 0, D / 2); if (!along) g.rotY(Math.PI / 2); const [hx, hz] = glass(g, 0, 0, ix, iz, on), E = { ...O, ex: 4 }
    g.set(CERAMIC, SHELL, E).slab(-hx - .09, 0, -hz - .09, hx + .09, .12, hz + .09, .02).slab(-hx - .05, .12, -hz - .05, hx + .05, Y0 - .05, hz + .05, .03).slab(-hx - .11, Y0 - .06, -hz - .11, hx + .11, Y0, hz + .11, .025).slab(-hx - .11, Y1, -hz - .11, hx + .11, Y1 + .09, hz + .11, .03).slab(-hx - .04, Y1 + .08, -hz - .04, hx + .04, H, hz + .04, .03); g.hit(0, 1.2, 0, hx * 2 + .16, 2.4, hz * 2 + .16)
    g.solid = false; g.set(STEEL, [.5, .52, .52], NEAT); for (const a of [-1, 1]) for (const b of [-1, 1]) g.slab(a * hx - .014, Y0, b * hz - .014, a * hx + .014, Y1, b * hz + .014, .003)
    g.set(LAMP, on ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, ex: on }); for (const s of [-1, 1]) g.slab(-hx, Y1 + .02, s * (hz + .108), hx, Y1 + .035, s * (hz + .115), 0); if (on) { const n = hx > 1.8 ? 2 : 1; for (const s of [-1, 1]) for (let i = 0; i < n; i++) c.lamp([(i - (n - 1) / 2) * hx, 1.5, s * (hz + .45)], [.28, 1.05, 1.2], 1, 7) }
    const N = ['CARP', 'TETRA', 'BLEAK', 'LOACH', 'MINNOW'], a = r.i(0, 4); for (const s of [-1, 1]) { g.push().rotY(s > 0 ? 0 : Math.PI); for (const u of [-1, 1]) { const x = u * hx * .55; g.set(STEEL, [1.5, 1.3, .8], NEAT).slab(x - .2, Y0 - .2, hz + .05, x + .2, Y0 - .09, hz + .058, .002); text(g, N[(a + (s + u + 2) / 2 + (u > 0 ? 2 : 0)) % 5], x, Y0 - .145, hz + .06, .055, [.12, .1, .06], { ink: 1 }) } g.pop() }
    for (const s of [-1, 1]) { c.use('look', [0, 1.45, s * hz], { what: on ? 'aquarium' : 'aquadead', label: 'The fish' }); const z = s * (hz + 1.15); g.solid = true; g.set(CERAMIC, SHELL, E).slab(-.75, 0, z - .17, .75, .34, z + .17, .07); g.set(FABRIC, r.pick([[.12, .28, .34], [.35, .14, .1], [.5, .4, .22]]), O).slab(-.8, .34, z - .23, .8, .43, z + .23, .04); g.hit(0, .21, z, 1.6, .42, .46); g.solid = false; if (on) c.use('seat', [0, 1.03, z], { what: 'aquaseat', f: [0, 0, -s] }) }
    g.pop(); g.solid = true; let i = 0; k.each(() => { const q = i++ % 3; if (q === 1) { g.set(CERAMIC, SHELL, E).lathe(0, 0, .34, [[0, 0], [.2, 0], [.27, .1], [.3, .5], [.27, .56], [.24, .5], [0, .5]], 26); for (let j = 0; j < 3; j++) c.plant([r.r(-.1, .1), .5, .34 + r.r(-.1, .1)], r.r(.5, .95)); g.hit(0, .3, .34, .55, .6, .55) } else if (q === 0) { const s = c.lampState(.75); g.solid = false; g.set(CERAMIC, SHELL, E).slab(-.32, 1.9, 0, .32, 1.96, .12, .02); g.set(LAMP, s ? [1, .75, .45] : [.09, .09, .09], { rust: 0, grow: 0, ex: s }).slab(-.29, 1.885, .03, .29, 1.9, .1, 0); if (s) c.lamp([0, 1.8, .25], [.9, .6, .34], s, 5); g.solid = true } })
  }
}
export function aquawall(c) { // a smaller one in its cabinet, against a wall
  const { g } = c, r = new Rng(hash(c.seed, 223)), on = c.lampState(.75) ? 1 : 0, ix = 2, z = .36, E = { ...O, ex: 4 }; const [hx, hz] = glass(g, 0, z, ix, 0, on, 'flr')
  g.set(CERAMIC, SHELL, E).slab(-hx - .06, 0, .02, hx + .06, Y0, z + hz + .04, .035).slab(-hx - .06, Y1, .02, hx + .06, Y1 + .16, z + hz + .04, .035); g.hit(0, 1.2, .35, hx * 2 + .12, 2.4, .7); g.solid = false; g.set(STEEL, [.5, .52, .52], NEAT); for (const s of [-1, 1]) { g.slab(s * hx - .012, Y0, z + hz - .012, s * hx + .012, Y1, z + hz + .012, .003); const x = s * hx * .5; g.set(CERAMIC, [.8, .8, .77], E).slab(x - hx * .47, .08, z + hz + .04, x + hx * .47, Y0 - .06, z + hz + .052, .006); g.set(STEEL, [.5, .52, .52], NEAT) }
  g.set(LAMP, on ? [.5, .95, 1] : [.08, .09, .09], { rust: 0, grow: 0, ex: on }).slab(-hx, Y1 - .012, z + hz + .01, hx, Y1, z + hz + .03, 0); g.solid = true; if (on) c.lamp([0, 1.4, z + hz + .4], [.24, .9, 1.02], 1, 5.5); c.use('look', [0, 1.45, z + hz], { what: on ? 'aquarium' : 'aquadead', label: 'The fish' }); r.f()
}
