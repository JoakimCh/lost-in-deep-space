// What people planted round the tree in the garden halls: grass and flowers on the mound, a path of flat stones and benches to sit on.
// Own random stream and own numbers, so nothing here moves the tree or what stands along the walls.
import { M } from './geo.js'
import { Rng, hash, CELL } from './core.js'
import { doorsOf } from './layout.js'
import { grass } from './giant.js'
const { STEEL, TILE, BARK, LEAF } = M, BLOOM = [[2.6, .5, .45], [2.6, 1.9, .5], [1.5, .8, 2.6], [2.6, 2.4, 2.3], [2.6, 1, 1.6]]

function bench(c, g) { // origin on the floor, facing +z
  g.set(BARK, [1.5, 1.2, .9], { rust: 0, grow: .3 }); for (let i = 0; i < 4; i++) g.slab(-.95, .44, -.3 + i * .15, .95, .48, -.17 + i * .15, .012); g.push().move(0, .5, -.36).rotX(-.2); for (let i = 0; i < 3; i++) g.slab(-.95, .08 + i * .15, -.03, .95, .2 + i * .15, .01, .012); g.pop()
  g.set(STEEL, [.7, .7, .72], { rust: .4 }); for (const x of [-.75, .75]) { g.slab(x - .03, 0, -.28, x + .03, .44, .28, .01); g.slab(x - .03, .4, -.4, x + .03, .95, -.34, .01) } g.hit(0, .24, 0, 1.9, .48, .66); g.hit(0, .72, -.37, 1.9, .5, .1); c.use('look', [0, .8, 0], { what: 'yard', label: 'A bench' })
}
function flowers(g, r, x, y, z, s, col) { // a clump of one kind
  const n = g.low ? 5 : 9; for (let i = 0; i < n; i++) {
    const a = r.r(0, 6.283), q = Math.sqrt(r.f()) * s, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, h = r.r(.16, .34), t = r.r(-.05, .05); g.set(LEAF, [.35, .6, .22], { rust: 0 }).leaf([X, y - .03, Z], [t, 1, t], h + .05, .024, .1, 2, .8); for (let k = 0; k < 2; k++) g.leaf([X, y, Z], [Math.cos(a + k * 3), .9, Math.sin(a + k * 3)], h * .6, h * .16, .9, 2, .5)
    g.set(LEAF, col.map(v => v * r.r(.8, 1.15)), { rust: 0 }); for (let k = 0; k < 5; k++) { const b = a + k * 1.257; g.leaf([X + t * h, y + h, Z + t * h], [Math.cos(b), .45, Math.sin(b)], .065, .045, .5, 2, 1) }
  }
}
export function yard(c, g, room, x, z, W, D) {
  const ways = doorsOf(room).map(({ a, b }) => { const i = [0, 2].every(k => a[k] >= [room.cx, 0, room.cz][k] && a[k] < [room.cx + room.w, 0, room.cz + room.d][k]), p = i ? a : b, q = i ? b : a; return [(p[0] - room.cx + .5 + (q[0] - p[0]) * .5) * CELL, (p[2] - room.cz + .5 + (q[2] - p[2]) * .5) * CELL] })
  const r = new Rng(hash(room.seed, 91)), was = [g.rng, g.solid, c.r], R = Math.min(W, D) * .32, k = { g, room }, top = q => .5 * Math.sqrt(Math.max(0, 1 - (q / R) ** 2)) - .04; g.rng = c.r = r; g.solid = false
  for (let i = Math.round(R * R * 5); i--;) { const a = r.r(0, 6.283), q = Math.sqrt(r.r(.06, .92)) * R; grass(k, x + Math.cos(a) * q, top(q), z + Math.sin(a) * q, 7, r.r(.16, .34)) }
  for (let i = Math.round(R * 3.6); i--;) { const a = r.r(0, 6.283), q = r.r(.4, .9) * R; flowers(g, r, x + Math.cos(a) * q, top(q), z + Math.sin(a) * q, r.r(.2, .45), r.pick(BLOOM)) }
  const P = R + .62, n = Math.round(P * 6.283 / .72); for (let i = 0; i < n; i++) { if (r.chance(.1)) continue; const a = i / n * 6.283, p = P + r.r(-.06, .06), X = x + Math.cos(a) * p, Z = z + Math.sin(a) * p; if (X < .9 || Z < .9 || X > W - .9 || Z > D - .9) continue; g.push().move(X, 0, Z).rotY(-a + r.r(-.12, .12)).rotX(r.r(-.02, .02)); g.set(TILE, [1.05, 1, .88].map(v => v * r.r(.75, 1.15)), { rust: .1, grow: 0 }).slab(-.4, -.02, -.29, .4, r.r(.03, .05), .29, .014); g.pop() }
  g.solid = true; const off = r.i(0, 1); let n2 = 0; for (const j of [off, off + 2, off + 1, off + 3]) { if (n2 > 1) break; const a = .785 + j * 1.571, q = P + 1.05, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (X < 1.7 || Z < 1.7 || X > W - 1.7 || Z > D - 1.7 || ways.some(p => Math.hypot(p[0] - X, p[1] - Z) < 3.2)) continue; g.push().move(X, 0, Z).rotY(-a - Math.PI / 2); bench(c, g); g.pop(); n2++ } // across a corner, out of the way of the doors
  ;[g.rng, g.solid, c.r] = was
}
