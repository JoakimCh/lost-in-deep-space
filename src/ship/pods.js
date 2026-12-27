// The suspension pods: a rounded shell on a plinth, a padded hollow, a lid on one hinge. Origin at the wall, z out into the room.
import { M, curve, V } from './geo.js'
import { PROPS, lights, pipe, cable } from './props.js'
import { text } from './signs.js'
import { Rng, hash } from './core.js'
const { STEEL, RUBBER, FABRIC, LAMP, CERAMIC, GLOW } = M, NO = { rust: 0, grow: 0 }, WHITE = [.98, .99, .95], CY = 1.33, COPPER = [1.9, .95, .5]

// A smooth surface: f(i, j) gives points for i of n steps round and j of m steps along. Rows from the wall outwards face out, the other way in
function sheet(g, n, m, f) {
  const base = g.n, P = (i, j) => f(i, j); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const p = P(i, j), a = V.sub(P(i + 1, j), P(i - 1, j)), b = V.sub(P(i, Math.min(m, j + 1)), P(i, Math.max(0, j - 1))), q = V.norm(V.cross(a, b)); g.v(p, q, i / n * 3, j / m) }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; g.tri(a, b, d); g.tri(a, d, c) }
}
const sg = (v, e) => Math.sign(v) * Math.abs(v) ** e
const ring = (i, n, k, z) => { const t = i / n * 6.28319; return [sg(Math.cos(t), .72) * .52 * k, CY + sg(Math.sin(t), .72) * (1.04 - .52 * (1 - k)), z] } // k: how far in from the rim
const loop = (g, n, k, z, rad, s = 6) => g.tube(Array.from({ length: n + 1 }, (_, i) => ring(i, n, k, z)), rad, s)
const run = (g, n, L) => sheet(g, n, L.length - 1, (i, j) => ring(i, n, ...L[j]))

const DOME = [[.95, .67], [.86, .74], [.66, .8], [.36, .83], [.003, .84]], deep = k => { for (let i = 1; i < DOME.length; i++) { const [a, z] = DOME[i - 1], [b, y] = DOME[i]; if (k >= b) return z + (y - z) * Math.min(1, Math.max(0, (a - k) / (a - b))) } return .84 }
// The glass of an open lid is not drawn at all, only what is on it: old frost and lime from the rim inwards, where water ran, and what it mirrors
function pane(g, n, no, mine) {
  const q = new Rng(hash(no, 368)), N = n * 2, ph = [q.r(0, 6), q.r(0, 6), q.r(0, 6)], on = (t, k, d) => { const z = deep(k) + d; return [sg(Math.cos(t), .72) * .52 * k, CY + sg(Math.sin(t), .72) * (1.04 - .52 * (1 - k)), z] }
  const edge = t => .922 - (mine ? .004 : .012) * (1 + .6 * Math.sin(t * 2 + ph[0]) + .3 * Math.sin(t * 5 + ph[1]) + .12 * Math.sin(t * 13 + ph[2])) - (mine ? .01 : .05) * Math.max(0, -Math.sin(t)) ** 3 // most of it at the foot
  for (const s of [1, -1]) { g.set(CERAMIC, [.4, .46, .47], { rust: 0, grow: mine ? 0 : .1, ex: 4 }); sheet(g, N, 2, (i, j) => { const t = i / N * 6.28319, e = edge(t); return on(t, s > 0 ? .95 + (e - .95) * j / 2 : e + (.95 - e) * j / 2, s * .003) }) }
  const strip = (P, w) => { if (g.low > 1) return; for (const s of [1, -1]) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], [u, v] = [w(i - 1), w(i)], z = s * .002; const L = [[a[0] - u, a[1], a[2] + z], [a[0] + u, a[1], a[2] + z], [b[0] + v, b[1], b[2] + z], [b[0] - v, b[1], b[2] + z]]; g.quad(...(s > 0 === b[1] > a[1] ? L : [L[1], L[0], L[3], L[2]])) } }, at = (x, y) => { const k = Math.max(Math.abs(x) / .52, Math.abs(y) / 1.04); return [x, CY + y, deep(Math.hypot(x / .52, y / 1.04) * .8 + k * .2)] }
  g.set(CERAMIC, [.5, .56, .57], { rust: .1, grow: 0, ex: 4 }); for (let i = 0; i < 6; i++) { const x = q.r(-.3, .3), y = q.r(-.1, .6), L = q.r(.25, .8), w = q.r(.0012, .003); strip(Array.from({ length: 6 }, (_, j) => at(x + Math.sin(j * 1.7 + i) * .006, y - L * j / 5)), j => w * (.5 + j / 8)) } // dried runs
  g.set(CERAMIC, [.62, .72, .75], { ...NO, ex: 2 }); for (const [x, w] of [[-.31, .005], [-.285, .0018], [.29, .0026]]) strip(Array.from({ length: 9 }, (_, j) => { const f = j / 8 * 2 - 1; return at(x * (1 - .28 * f * f), f * .66) }), j => w * Math.sin((j + .2) / 8.4 * Math.PI)) // light along the curve of it
}

export function capsule(c, { open, on, mine, no, edge }) {
  const { g, r } = c, n = g.low ? 28 : 44, o = { rust: mine ? .08 : .3, grow: .15, ex: 2 }, face = { ...NO, ex: 2 }
  g.set(CERAMIC, [.5, .54, .54], o).slab(-.5, 0, .03, .5, .34, .74, .05); g.set(STEEL, [.5, .52, .52], { rust: .4 }).slab(-.42, 0, .74, .42, .13, 1.02, .015).slab(-.3, 2.3, .03, .3, 2.5, .34, .03); g.solid = false
  g.set(CERAMIC, WHITE, o); run(g, n, [[.86, .02], [1, .2], [1.06, .42], [1.05, .58], [1, .63], [.93, .64]]); g.set(CERAMIC, [.62, .68, .7], o); run(g, n, [[.93, .64], [.89, .6], [.86, .44], [.78, .3], [.6, .25]])
  g.set(FABRIC, mine ? [.72, .75, .73] : [.42, .47, .48], NO); const seg = 9; for (let i = 0; i < seg; i++) { const y = .47 + i * .195, w = .3 * Math.min(1, .72 + Math.sin((i + .6) / seg * Math.PI) * .42); g.slab(-w, y, .2, -.012, y + .18, .325, .035).slab(.012, y, .2, w, y + .18, .325, .035) } g.set(FABRIC, mine ? [.85, .87, .84] : [.5, .54, .54], NO).blob(0, 2.02, .33, .17, .11, .05, 14, .03)
  g.set(on ? LAMP : CERAMIC, on ? mine ? [.5, .92, 1] : [.3, .7, .8] : [.09, .11, .12], { ...NO, ex: on ? 1 : 0 }); loop(g, n, .9, .622, g.low > 1 ? .017 : .009, 5)
  g.set(STEEL, [.9, .9, .88], { rust: .3 }); for (const y of [.75, 1.95]) g.cyl([-.57, y - .07, .56], [-.57, y + .07, .56], .025, .025, 10)
  const lid = k => { g.set(CERAMIC, WHITE, o); loop(g, n, .97, .66, .032, 7); if (k > 1) { pane(g, n, no, mine); g.set(CERAMIC, WHITE, o) } else if (k) { g.set(GLOW, [.012, .018, .022], face); run(g, n, DOME); g.set(CERAMIC, WHITE, o) } for (const y of [-.42, .42]) g.tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12 * Math.PI; return [-Math.cos(t) * .5, CY + y, .66 + Math.sin(t) * .215] }), .016, 6); g.set(STEEL, [1.2, 1.2, 1.2], { rust: .3 }).slab(.45, CY - .13, .68, .52, CY + .13, .74, .015) }
  let turn = 2.6; if (open) { if (!mine) turn = edge ? 1.36 + r.f() * .34 : 1.5 + r.f() * .8; g.push().move(-.57, 0, .6).rotY(-turn).move(.57, 0, -.6); lid(2); g.pop(); g.set(RUBBER, [.7, .72, .72], NO); for (const s of [-1, 1]) g.tube(curve([[s * .3, 1.75, .3], [s * .24, 1.45, .4], [s * (.2 + r.f() * .12), 1.1, .42], [s * .3, .8, .36]], 10), .013, 5) }
  else { const who = on; if (who) { g.set(FABRIC, [.62, .5, .42], NO).blob(0, 1.98, .42, .085, .12, .1, 14, .03); g.set(FABRIC, [.34, .4, .43], NO).blob(0, 1.5, .4, .23, .32, .13, 14, .03).blob(0, .98, .38, .19, .42, .12, 14, .03); for (const s of [-1, 1]) g.blob(s * .23, 1.4, .4, .06, .32, .07, 10, .03); g.set(FABRIC, r.pick([[.2, .14, .1], [.5, .36, .2], [.12, .11, .11], [.6, .58, .54]]), NO).blob(0, 2.04, .39, .096, .085, .1, 12, .06); g.set(RUBBER, [1.2, 1.3, 1.3], NO).blob(0, 1.93, .5, .04, .035, .035, 9, .02) } lid(who ? 0 : 1) }
  g.set(CERAMIC, [.12, .14, .15], face).slab(-.24, .1, .74, .24, .27, .752, .004); text(g, 'S ' + String(no).padStart(3, '0'), -.09, .185, .7535, .085, [.12, .14, .15], { ink: on ? 2 : 0, pad: 0 }); g.set(on ? LAMP : CERAMIC, on ? [.35, 1, .6] : [.5, .1, .07], { ...NO, ex: on ? 1 : 0 }).cyl([.17, .185, .75], [.17, .185, .758], .018, .018, 12)
  g.solid = true; for (const x of [-.18, .18]) pipe(c, [[x, 2.48, .2], [x, c.H, .2]], .045, COPPER); g.hit(0, 1.2, .4, 1.14, 2.4, .72); if (open) { const a = mine ? 2.6 : 1.9; g.hit(-.57 + Math.cos(a) * .5, 1.3, .6 + Math.sin(a) * .5, .3, 2, .8) }
}
Object.assign(PROPS, {
  pod(c) { // most are dark, a few are not
    const { g, r } = c, no = r.i(3, 880); let swung = false; [-.72, .72].forEach((x, i) => { const k = r.f() * .19, open = k < .2, on = k > .7; if (open && !i) swung = true; g.push().move(x, 0, 0); capsule(c, { open, on, no: no + i, edge: !i }); if (on) c.lamp([0, 1.7, .95], [.25, .65, .8], 1, 3.4); g.pop() }); if (r.chance(.4)) c.use('pod', [0, 1.4, .8]); if (swung) c.front(-1.3, 1.2, .3, 1) // the left lid stands straight out, and nothing gets in its way
  },
  mypod(c) { // yours: the only one with its lights on
    const { g, r } = c; if (c.start !== 2) { capsule(c, { open: true, on: false, no: 214 }); return c.use('pod', [0, 1.4, .8]) } // somebody else's bay, or his own in another life
    capsule(c, { open: true, on: true, mine: true, no: 214 }); c.lamp([0, 1.9, 1.05], [.2, .46, .56], 1, 6.5); g.solid = false; for (let i = 0; i < 4; i++) { const x = r.r(-.3, .3); g.set(RUBBER, [2, 2, 2], NO).tube(curve([[x, 1.5 + r.r(-.3, .3), .32], [x + r.r(-.1, .1), .75, .6], [x + r.r(-.2, .2), .16, .95], [x + r.r(-.3, .3), .02, 1.2 + r.r(0, .3)]], 14), .009, 6) } g.set(FABRIC, [.75, .77, .75], NO).blob(.55, .02, 1.25, .34, .07, .22, 14, .35, true); g.solid = true
    c.use('mypod', [0, 1.5, .85], { out: g.pt([0, .01, 1.75]), way: g.pt([0, .01, 3]) })
  }
})
