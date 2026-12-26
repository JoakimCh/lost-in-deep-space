// What stands in the middle of ordinary rooms. Origin at the centre of the floor, x along the longer side. A: half the usable length, B: half the usable
// width; outside that there is always room to walk round. Own random stream, so changing this never moves the furniture along the walls.
import { bench, board, planter, viewer } from './lookout.js'
import { globe } from './home.js'
import { evening } from './evening.js'
import { helmet } from './shops.js'
import { bedding, folded } from './bedding.js'
import { slabtable } from './pile.js'
import { island } from './lab.js'
import { reading } from './reading.js'
import { ward } from './sickroom.js'
import { court } from './gear.js'
import { M, curve } from './geo.js'
import { cushion } from './cushion.js'
import { Rng, hash } from './core.js'
import { storage, skin } from './stores.js'
import { utility, server, armory } from './industry.js'
import { farm } from './farm.js'
import { fanroom } from './blower.js'
import { surgery, billiards, cards } from './parlour.js'
import { PROPS, cable, pipe, clutter, screen, keys, lights, towel } from './props.js'
import { sysOf, picture } from './screens.js'
const { PANEL, STEEL, RUBBER, TREAD, TILE, FABRIC, LAMP, GLOW, CERAMIC, PAPER, TIMBER, LEAF } = M, DARK = [.7, .7, .72], BONE = [1.15, 1.1, .95], WOOD = [1.35, 1.2, 1], O = { rust: .4 }
const CLOTH = [[.6, .28, .16], [.32, .4, .36], [.55, .45, .25], [.3, .34, .46], [.5, .22, .3]]

export function rug(k, x, z, w, d, t) {
  const { g, r } = k; t = t || r.pick(CLOTH); const u = r.pick(CLOTH.filter(c => c !== t)); g.solid = false; g.push().move(x, 0, z).rotY(r.r(-.06, .06)); g.set(FABRIC, t, { rust: 0, grow: .6 }).slab(-w / 2, 0, -d / 2, w / 2, .014, d / 2, .005)
  g.set(FABRIC, u, { rust: 0, grow: .5 }); for (const q of [.12, .2]) { const a = w / 2 - q, b = d / 2 - q; g.slab(-a, .013, -b, a, .017, -b + .04, .001).slab(-a, .013, b - .04, a, .017, b, .001).slab(-a, .013, -b, -a + .04, .017, b, .001).slab(a - .04, .013, -b, a, .017, b, .001) } g.set(FABRIC, u.map(v => v * 1.2), { rust: 0, grow: .5 }); g.push().rotY(Math.PI / 4); const m = Math.min(w, d) * .2; g.slab(-m, .013, -m, m, .018, m, .001); g.pop(); g.pop(); g.solid = true
}
function pendant(k, x, z, y, col, i = 1.7) { // a shade on a long cord, low over a table
  const { c, g, r, H } = k, s = c.lampState(.8), t = r.pick([[.3, .5, .42], [.8, .3, .16], [1.1, 1, .85]]); g.solid = false; c.part([x, H, z], 'swing', () => { g.set(RUBBER, [1, 1, 1]).cyl([x, y + .2, z], [x, H, z], .007, .007, 5, false); g.set(PANEL, t, { rust: .3 }).lathe(x, y, z, [[.27, 0], [.26, .03], [.1, .18], [.03, .22], [0, .22]], 22).lathe(x, y - .003, z, [[0, .17], [.09, .16], [.25, .02], [.27, 0]], 22); g.set(LAMP, s ? col : [.09, .085, .08], { ex: s }).blob(x, y + .06, z, .05, .06, .05, 10, 0) }, { ax: [1, 0, 0], at: [x, y + .08, z], name: 'lamp', lamp: s ? 1 : 0 }); if (s) c.lamp([x, y - .1, z], col.map(v => v * i), s, 7); g.solid = true
}
function stool(k, x, z) { const { g, r } = k; g.push().move(x + r.r(-.1, .1), 0, z + r.r(-.06, .06)); const down = r.chance(.14); k.c.part([0, down ? .17 : 0, 0], down ? 'tip' : 'spin', () => { g.push(); if (down) g.move(0, .17, 0).rotX(1.57).move(0, -.2, 0); g.set(STEEL, DARK, { rust: .5 }).cyl([0, .02, 0], [0, .6, 0], .022, .022, 8).cyl([0, 0, 0], [0, .025, 0], .19, .17, 18); g.set(FABRIC, [.45, .2, .14], { rust: 0 }).cyl([0, .6, 0], [0, .67, 0], .17, .165, 20); g.pop() }, { ax: down ? [1, 0, 0] : undefined, to: -1.57, mv: [0, .03, 0], at: [0, down ? .2 : .66, 0], name: 'stool' }); g.hit(0, .33, 0, .3, .66, .3); g.pop() }
const legs = (g, a, b, h, t = DARK) => { g.set(STEEL, t, { rust: .5 }); for (const x of [-a, a]) for (const z of [-b, b]) g.slab(x - .022, 0, z - .022, x + .022, h, z + .022, .006) }
function stack(k, z) { // two bookshelves back to back
  const { c, g } = k; g.push().move(0, 0, z); const q = { ...c, far: g.low }; PROPS.bookshelf(q); g.rotY(Math.PI); PROPS.bookshelf(q); g.pop()
}

// A seed box with room for one plant; what grows in it is drawn by game/grow.js. y: what it stands on
export function seedbox(c, x, y, z) {
  const { g } = c, o = { rust: 0, grow: 0 }; g.set(TIMBER, [1.2, 1, .75], o).slab(-.18 + x, y, -.12 + z, .18 + x, y + .115, -.105 + z, .003).slab(-.18 + x, y, .105 + z, .18 + x, y + .115, .12 + z, .003).slab(-.18 + x, y, -.105 + z, -.165 + x, y + .115, .105 + z, .003).slab(.165 + x, y, -.105 + z, .18 + x, y + .115, .105 + z, .003)
  g.set(M.DIRT, [.6, .5, .42], o).slab(-.166 + x, y + .005, -.106 + z, .166 + x, y + .09, .106 + z, .004); c.use('plot', [x, y + .09, z], { f: [0, 0, -1] })
}

// The cabin he has made his own: h = [tapes, diaries finished, loose notes, nights slept here]. It fills up as the game goes on.
export function homeWall(c, h) {
  const { g, r } = c, [tapes, lives, notes, nights] = h; g.set(TIMBER, WOOD, { rust: 0, grow: 0 }).slab(-1.15, .12, .04, 1.15, .74, .5, .012).slab(-1.18, .74, .02, 1.18, .775, .53, .01); g.set(STEEL, DARK, { rust: .2 }); for (const x of [-1.05, 1.05]) for (const z of [.1, .44]) g.cyl([x, 0, z], [x, .12, z], .02, .02, 7); g.set(TIMBER, WOOD.map(v => v * .8), { rust: 0, grow: 0 }); for (let i = 0; i < 4; i++) { g.slab(-1.12 + i * .562, .16, .5, -.58 + i * .562, .7, .515, .006); g.set(STEEL, [1.8, 1.3, .7], { rust: 0 }).blob(-.65 + i * .562, .45, .525, .014, .014, .014, 8, 0); g.set(TIMBER, WOOD.map(v => v * .8), { rust: 0, grow: 0 }) } g.hit(0, .39, .27, 2.36, .78, .52)
  g.set(TIMBER, WOOD, { rust: 0, grow: 0 }).slab(-.75, 1.36, .02, .95, 1.385, .24, .006); g.solid = false; const o = { rust: 0, grow: 0 }
  for (let i = 0; i < tapes; i++) g.set(PANEL, [[.75, .2, .14], [.2, .4, .5], [.85, .65, .2], [.35, .5, .3], [.9, .85, .7], [.45, .25, .45], [.15, .15, .16], [.8, .45, .2]][i], o).slab(-.08 + i * .024, .776, .16, -.06 + i * .024, .845, .27, .002); if (tapes) { g.set(PANEL, [.7, .72, .7], o).slab(-.34, .776, .18, -.14, .806, .3, .008); g.set(CERAMIC, [.05, .06, .06], o).slab(-.31, .8, .2, -.2, .808, .27, .002) }
  for (let i = 0; i < lives; i++) { const x = -.68 + i * .16; g.push().move(x, 1.386, .13).rotY(r.r(-.12, .12)); g.set(PAPER, [1, .93, .75], { ...o, ex: i % 3 }).box(0, .02, 0, .13, .04, .18, .003); g.set(FABRIC, CLOTH[i % CLOTH.length], o).box(0, .021, 0, .134, .043, .014, .002).box(0, .021, 0, .012, .043, .184, .002); g.pop() } // each life tied up with ribbon
  for (let i = 0; i < notes; i++) { g.push().move(-.95 + (i % 6) * .36 + r.r(-.05, .05), 1.68 + (i / 6 | 0) * .3 + r.r(-.03, .03), .008).rotZ(r.r(-.1, .1)); g.set(PAPER, [1, .95, r.r(.65, .85)], { ...o, ex: i % 3 }).box(0, 0, 0, .15, .21, .002, 0); g.set(STEEL, [1.8, 1.8, 1.8], o).blob(0, .09, .004, .006, .006, .004, 6, 0); g.pop() }
  g.set(CERAMIC, [.8, .38, .24], o).lathe(-.85, .776, .27, [[0, 0], [.07, 0], [.095, .15], [.1, .15], [.1, .17], [.088, .17], [.085, .14], [0, .14]], 18); { const s = .1 + nights * .05, was = g.solid; for (let i = 0; i < 5 + nights * 2; i++) { const a = i * 2.4, q = s * r.r(.7, 1.2); g.set(LEAF, [.42, .72, .28].map(v => v * r.r(.8, 1.2)), { rust: 0 }).leaf([-.85, .91, .27], [Math.cos(a), r.r(.8, 2.6), Math.sin(a) + .25], q, q * .34, 1, 3, .6) } if (nights > 5) for (let i = 0; i < 3; i++) g.set(CERAMIC, [1.2, 1.15, 1.1], o).blob(-.85 + r.r(-.15, .15), .95 + s * .8, .3 + r.r(-.1, .1), .02, .012, .02, 8, .1); g.solid = was }
  g.set(CERAMIC, [.85, .9, .95], o).lathe(.42, .776, .3, [[0, 0], [.036, 0], [.04, .09], [.036, .09], [.032, .01], [0, .01]], 14); g.set(STEEL, [1.6, 1.2, .7], o).cyl([.82, .776, .24], [.82, .79, .24], .08, .075, 18).cyl([.82, .79, .24], [.82, 1.02, .24], .01, .01, 8); g.set(LAMP, [1, .66, .34], { ex: 1 }).lathe(.82, .99, .24, [[.13, 0], [.08, .17], [.078, .17], [.128, 0]], 20); seedbox(c, .13, .776, .37); g.solid = true; c.lamp([.82, 1.2, .5], [1.5, .9, .42], 1, 7); c.surf([.62, .778, .32])
}
const scopes = (k, A, B, at = [-A * .8, -A * .34, A * .34, A * .8]) => { const { c, g, r, out, bridge } = k
  for (const x of at) { if (r.chance(.2) || bridge && x < 0) continue; g.push().move(x, 0, out * (B + 1.05)).rotY((out > 0 ? 0 : Math.PI) + r.r(-.5, .5)); viewer(c, r.r(-.12, .25)); c.use('scope', [0, 1.24, 0], { f: [0, 0, 1] }); g.pop() }
}
// Long chairs in front of the dark: moulded shells from the ship, cushions somebody chose, a small table between two
function lounger(k, x, z, tint) {
  const { c, g, r } = k; g.push().move(x, 0, z).rotY(r.r(-.12, .12)); g.solid = false; const W2 = .31, P = [[-.62, .34], [-.3, .3], [.02, .33], [.22, .44], [.42, .66], [.62, .93], [.7, 1.02]] // foot to head: how far back, how high
  const at = t => { const q = Math.min(P.length - 1.001, t * (P.length - 1)), i = q | 0, f = q - i, e = f * f * (3 - 2 * f), a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * (e * .4 + f * .6)] }, F = (u, v, d, w) => { const [q, y] = at(v), s = 2 * u - 1; return [s * w, y + d + .05 * s ** 4, -q] } // he looks along +z
  g.set(CERAMIC, [.93, .93, .9], { rust: .4, grow: .22, ex: 4 }).sheet(10, 16, (u, v) => F(u, v, 0, W2 + .05)).sheet(10, 16, (u, v) => { const p = F(1 - u, v, -.035, W2 + .05); return p }).lathe(0, 0, .05, [[.27, 0], [.27, .02], [.07, .06], [.05, .3], [0, .3]], 22)
  g.set(FABRIC, tint, { rust: .3, grow: .2 }).sheet(12, 20, (u, v) => { const e = Math.min(1, Math.min(u, 1 - u) * 9) * Math.min(1, Math.min(v, 1 - v) * 14), p = F(u, .03 + v * .93, .004 + .045 * Math.sqrt(e) * (.72 + .28 * Math.abs(Math.sin(v * Math.PI * 5)) ** .5), W2); return p })
  g.solid = true; g.hit(0, .2, .1, .7, .4, 1.1); g.hit(0, .55, -.45, .7, .6, .4); c.use('seat', [0, .52, -.1], { what: 'stars', f: [0, 0, 1] }); g.pop()
}
export const MIDDLE = {
  fanroom(k, A) { fanroom(k, k.H, A) },
  observation(k, A, B) { // nobody walks this far to stand
    const { c, g, r, out } = k, n = Math.max(1, Math.round(A * 2 / 4.4)), tint = r.pick(CLOTH).map(v => v * 1.5), z0 = Math.min(B * .5, .7); g.push(); if (out < 0) g.rotY(Math.PI); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 4.4; if (n > 2 && r.chance(.14)) continue; lounger(k, x - .72, z0 + r.r(-.12, .12), tint); if (r.chance(.85)) lounger(k, x + .72, z0 + r.r(-.12, .12), tint)
      g.push().move(x, 0, z0 - .1); g.set(CERAMIC, [.93, .93, .9], { rust: .4, grow: .22, ex: 4 }).lathe(0, 0, 0, [[.16, 0], [.16, .015], [.035, .05], [.03, .4], [.2, .42], [.205, .435], [0, .44]], 24); g.hit(0, .22, 0, .3, .44, .3); c.surf([0, .445, 0]); if (r.chance(.4)) c.surf([.1, .445, .08]); g.pop() }
    { const X = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 4.4); evening(k, A, B, X.slice(1).map(x => x - 2.2), X, z0, tint) }
    g.pop(); scopes({ ...k, bridge: 0 }, A, B - .25, Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * 4.4).filter(x => Math.abs(x) < A + .8)) // between the chairs, not in front of them
  },
  utility, server, armory: (k, A) => armory({ ...k, pendant }, A),
  overlook(k, A, B) { // benches for the view, and scopes on posts that once took a token
    const { c, g, r, out, bridge } = k, turn = out > 0 ? 0 : Math.PI; for (const x of bridge ? [1.75, 4.75] : [-A * .62, A * .62]) { // by a bridge door half the view is wall
      const L = bridge ? 2.5 : 3; g.push().move(x, 0, out * .9).rotY(turn); bench(c, L); c.surf([r.r(-.9, .9), .47, .05]); g.move(0, 0, -.72); planter(c, L); g.pop() }
    g.push().move(bridge ? 3.25 : 0, 0, out * (B + 1.5)).rotY(turn); board(c); g.pop()
    scopes(k, A, B)
  },
  storage,
  library(k, A, B) { // shelves across the room like a proper library, and one table to read at
    const { c, g, r } = k, n = Math.max(1, Math.floor((A * 2 + .9) / 2.1)), at = r.i(0, n - 1), m = Math.max(1, Math.floor(B * 2 / 2.62)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.1; g.push().move(x, 0, 0).rotY(Math.PI / 2)
      if (n > 1 ? i === at : r.chance(.5)) { rug(k, 0, 0, Math.min(3, B * 2), 1.9); reading(c) }
      else for (let q = 0; q < m; q++) { g.push().move((q - (m - 1) / 2) * 2.62, 0, 0); stack(k, 0); g.pop() } g.pop() }
  },
  chapel(k, A, B) { // pews in rows, with a way down the middle when there is width for it
    const { g, c, r } = k, wide = B > 3, n = Math.floor(A * 2 / 1.05) + 1; rug(k, 0, 0, A * 2 + .6, .9, [.5, .12, .1]); for (let i = 0; i < n; i++) for (const z of wide ? [-2, 2] : [0]) { if (r.chance(.1)) continue; g.push().move((i - (n - 1) / 2) * 1.05, 0, z).rotY(k.face + r.r(-.03, .03) * (r.chance(.15) ? 8 : 1)); PROPS.pew(c); g.pop() }
  },
  school(k, A, B) { k.c.balls.push({ k: 'foot', p: k.g.pt([-A + .4, 0, B - .3]), s: k.g.n % 30 }) // desks in rows, all looking at the board, and one that looks back at them
    const { c, g, r } = k, side = Math.abs(Math.sin(k.front)) > .5, U = side ? B : A, V = side ? A : B; g.push().rotY(k.front); const nx = Math.max(1, Math.floor((U * 2 + 1.5) / 2.8)), nz = Math.max(1, Math.floor((V * 2 - .4) / 1.6)); g.solid = true
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (r.chance(.07)) continue; g.push().move((i - (nx - 1) / 2) * 2.8, 0, -V + 1.75 + j * 1.6).rotY(r.r(-.05, .05) * (r.chance(.15) ? 7 : 1)); PROPS.schooldesk(c); g.pop() }
    const x = r.pick([-1, 1]) * Math.min(1.1, U * .5); g.push().move(x, 0, -V + .1); g.set(TIMBER, [1.25, 1, .72], { rust: .3, grow: .14 }).slab(-.75, .72, -.36, .75, .76, .36, .012).slab(-.72, .2, .3, .72, .72, .33, .008); for (const q of [-.72, .68]) g.slab(q, 0, -.33, q + .04, .72, .33, .008); g.hit(0, .38, 0, 1.5, .76, .72)
    g.solid = false; g.set(STEEL, [1.6, 1.2, .7], O).cyl([-.48, .76, 0], [-.48, .775, 0], .1, .09, 18).cyl([-.48, .775, 0], [-.48, .84, 0], .012, .012, 8).tube([0, 1, 2, 3, 4, 5, 6].map(q => [-.48 + Math.cos(-1.4 + q * .47) * .178, .985 + Math.sin(-1.4 + q * .47) * .178, 0]), .007, 6); c.part([-.48, .985, 0], 'spin', () => { globe(g, -.48, .985, 0, .155) }, { name: 'globe', quiet: 1 }); // the Earth, for those who never saw it
    for (let q = 0; q < 5; q++) g.set(PAPER, [1, .95, .8], { rust: 0, ex: q % 3 }).push().move(.32 + r.r(-.02, .02), .766 + q * .004, r.r(-.02, .02)).rotY(r.r(-.2, .2)).box(0, 0, 0, .21, .003, .29, 0).pop(); g.set(CERAMIC, [.75, .14, .1], { rust: 0, grow: 0 }).blob(.58, .8, -.2, .038, .036, .038, 14, 0); g.solid = true; c.use('look', [-.48, .98, 0], { what: 'globe', label: 'A globe', f: [0, 0, -1] }); c.surf([.02, .765, .1]); g.pop(); g.push().move(x, 0, -V - .42).rotY(Math.PI); PROPS.chair(c, 0, 0); g.pop(); g.pop()
  },
  gym(k, A, B) { // mats, a heavy bag, and a ball nobody put away
    const { g, r, H } = k; court(g, new Rng(hash(k.c.seed, 321)), A + 1.3, B + 1.3); g.solid = false; for (let i = 0, n = Math.floor(A * 2 / 1.3); i < n; i++) { g.push().move((i - (n - 1) / 2) * 1.3, 0, r.r(-.05, .05)).rotY(r.r(-.04, .04)); g.set(CERAMIC, i % 2 ? [.22, .34, .55] : [.6, .18, .14], { rust: 0, grow: .3, ex: 4 }); cushion(g, r, 1.25, .055, 1.9, { R: .02, sag: .012, crown: .004, split: .12 }); g.pop() } g.solid = true
    const x = -A + r.r(.6, 1.2), sway = r.r(-.05, .05); g.set(STEEL, DARK, O).slab(x - .3, H - .12, -.05, x + .3, H, .05, .01); g.push().move(x, H - .1, 0).rotX(sway); k.c.part([0, 0, 0], 'swing', () => { g.set(STEEL, [1.2, 1.2, 1.2], O); for (const [a, b] of [[-.12, 0], [.12, 0], [0, .12], [0, -.12]]) g.cyl([0, 0, 0], [a, -H + 2.15, b], .008, .008, 5, false); g.set(FABRIC, [.42, .15, .08], { rust: 0 }).lathe(0, .1 - H + .75, 0, [[0, 0], [.13, .01], [.17, .06], [.175, .6], [.17, 1.24], [.13, 1.29], [0, 1.3]], 20); g.set(RUBBER, [1.6, 1.6, 1.6]); for (const y of [.3, .95]) g.cyl([0, .1 - H + .75 + y, 0], [0, .1 - H + .85 + y, 0], .178, .178, 20) }, { ax: [1, 0, 0], at: [0, -H + 1.55, 0], name: 'bag' }); g.pop(); g.hit(x, 1.4, 0, .34, 1.35, .34)
    if (A > 2.5) { const u = A - 1; g.set(TIMBER, [1.7, 1.3, .9], O); for (const z of [-.28, .28]) g.cyl([u - 1.1, 1.25, z], [u + .8, 1.25, z], .024, .024, 10); g.set(STEEL, DARK, O); for (const q of [-.9, .6]) for (const z of [-.28, .28]) { g.cyl([u + q, 0, z], [u + q, 1.25, z], .022, .022, 8); g.slab(u + q - .05, 0, z - .22, u + q + .05, .04, z + .22, .01) } g.hit(u - .15, .7, 0, 1.9, 1.3, .62) }
    k.c.balls.push({ k: 'leather', p: g.pt([r.r(-.5, 1), .05, r.r(-.6, .6)]), s: r.f() * 30 })
  },
  lab(k, A) { const { c, r } = k, a = Math.min(A, 2.6); island(c, a); c.surf([r.r(-.8, .2), .9, .5]); c.surf([r.r(-.8, .2), .9, -.5]); pendant(k, -a * .4, 0, 2.05, [.85, .95, 1], 1.8) },
  medbay(k, A) { // an operating table in some of the smaller ones, a row of beds in the others
    return A < 2.5 && k.r.chance(.45) ? surgery(k) : ward(k, A)
  },
  hydro(k, A, B) { // the potting bench: three boxes under a lamp, and everything one needs to begin again
    const { c, g, r, H } = k, a = .95; if (A > 3) { farm(k, -A + 2.95, A, B); g.push().move(-A + .95, 0, 0).rotY(Math.PI / 2); this.hydro(k, 0, 0); g.pop(); return } const on = c.lampState(.9); g.set(TIMBER, [1.4, 1.15, .85], { rust: 0, grow: .3 }); for (let i = 0; i < 4; i++) g.slab(-a, .8, -.36 + i * .182, a, .835, -.186 + i * .182, .006); g.slab(-a + .1, .22, -.28, a - .1, .245, .28, .006); legs(g, a - .07, .3, .8, [.85, .95, .85]); g.hit(0, .42, 0, a * 2, .84, .74); g.solid = false
    for (const x of [-.6, -.12, .36]) seedbox(c, x, .835, -.05)
    g.set(STEEL, DARK, O); for (const x of [-.85, .62]) g.cyl([x, .83, -.3], [x, 1.62, -.3], .012, .012, 7).cyl([x, 1.62, -.3], [x, 1.62, .0], .012, .012, 7); g.set(PANEL, [.9, .92, .85], { rust: .2 }).slab(-.92, 1.6, -.1, .69, 1.66, .06, .012); g.set(LAMP, on ? [1, .8, .62] : [.08, .075, .07], { ex: on }).cyl([-.86, 1.592, -.02], [.63, 1.592, -.02], .014, .014, 8); g.set(RUBBER, [1, 1, 1]).cyl([-.1, 1.66, -.02], [-.1, H, -.02], .006, .006, 5, false); if (on) c.lamp([-.12, 1.52, .12], [1.5, 1.2, .85], on, 5)
    const pot = (x, y, z, q) => g.set(CERAMIC, [.8, .38, .24], { rust: 0, grow: .2 }).lathe(x, y, z, [[0, 0], [q * .7, 0], [q, q * 1.5], [q * 1.06, q * 1.5], [q * 1.06, q * 1.75], [q * .9, q * 1.75], [q * .85, q * 1.4], [0, q * 1.3]], 16); for (let i = 0; i < 3; i++) pot(-.6 + i * .22 + r.r(-.02, .02), .245, r.r(-.08, .08), .075); g.set(M.DIRT, [.8, .7, .6], { rust: 0 }).blob(.45, .33, 0, .2, .11, .16, 12, .12)
    g.push().move(.76, .835, .12).rotY(-.5); g.set(STEEL, [1.2, 1.35, 1.25], { rust: .35, grow: 0 }).lathe(0, 0, 0, [[0, 0], [.075, 0], [.075, .15], [.05, .17], [.05, .165], [.07, .145], [.07, .01], [0, .01]], 18).tube(curve([[.07, .03, 0], [.13, .08, 0], [.17, .19, 0]], 8), .011, 7).tube(curve([[-.05, .165, 0], [-.05, .25, 0], [-.13, .2, 0], [-.074, .05, 0]], 12), .007, 6).lathe(.17, .185, 0, [[.01, 0], [.026, .02], [0, .022]], 10); g.pop(); g.solid = true; c.surf([.7, .84, .28]); c.surf([-.8, .84, .27])
  },
  brig(k, A) { // the watch: a table, two stools, and a game of patience that somebody walked away from
    const { c, g, r } = k, a = .7; g.set(STEEL, [1, 1, 1], O).slab(-a, .74, -.42, a, .77, .42, .008); legs(g, a - .06, .36, .74); g.hit(0, .39, 0, a * 2, .78, .84); stool(k, -.25, .85); stool(k, .3, -.85); pendant(k, 0, 0, 2.05, [1, .7, .38]); g.solid = false
    const card = (x, z, up, q) => { g.push().move(x, .771 + q * .0012, z).rotY(r.r(-.06, .06)); g.set(up ? CERAMIC : PANEL, up ? [1.05, 1.02, .92] : [.55, .13, .1], { rust: 0, grow: 0, ex: up ? 2 : 0 }).slab(-.03, 0, -.043, .03, .001, .043, 0); if (up) g.set(PANEL, r.chance(.5) ? [.9, .1, .08] : [.08, .08, .09], { rust: 0, grow: 0 }).slab(-.009, .001, -.012, .009, .0016, .012, 0); g.pop() }
    for (let i = 0; i < 6; i++) { const n = r.i(1, 5); for (let q = 0; q < n; q++) card(-.38 + i * .1, .1 + q * .022, q === n - 1, q) } card(-.38, -.1, 0, 3); card(-.27, -.1, 1, 1); g.set(STEEL, [1.7, 1.3, .6], { rust: .2 }).tube(Array.from({ length: 15 }, (_, i) => [.45 + Math.cos(i * .4488) * .05, .778, .16 + Math.sin(i * .4488) * .05]), .003, 5); for (let i = 0; i < 5; i++) { const t = i * .5 + .3; g.push().move(.45 + Math.cos(t) * .05, .776, .16 + Math.sin(t) * .05).rotY(-t).slab(0, 0, -.005, .075, .003, .005, .001).slab(.055, 0, -.005, .075, .003, .017, .001).pop() }
    g.set(CERAMIC, [.75, .3, .2], { rust: 0, grow: 0 }).lathe(.32, .77, -.18, [[0, 0], [.036, 0], [.04, .09], [.036, .09], [.032, .01], [0, .01]], 14); g.solid = true; c.surf([.1, .78, -.22]); c.use('look', [0, .85, .2], { what: 'patience', label: 'A game of patience' })
  },
  cryo(k) { // the column the sleepers are watched from
    const { c, g, r, H } = k; g.set(CERAMIC, [.95, .97, .95], { rust: 0, grow: .3, ex: 2 }).lathe(0, 0, 0, [[0, 0], [.62, 0], [.62, .06], [.5, .12], [.46, .7], [.74, .86], [.76, .92], [.44, .98], [.3, 1.05], [.27, 1.9], [.4, 2.05], [.4, 2.2], [0, 2.2]], 32); g.set(STEEL, DARK, O).cyl([0, 2.2, 0], [0, H, 0], .16, .2, 18); g.hit(0, .5, 0, 1.4, 1, 1.4); g.hit(0, 1.5, 0, .6, 1.4, .6)
    for (let i = 0; i < 4; i++) { g.push().rotY(i * 1.5708); const on = c.lampState(.7) && !(c.start && i === 2); screen(c, 0, 1.45, .3, .34, .26, on, -.08); g.push().move(0, .955, .6).rotX(.25); keys(c, 0, 0, 0, .36, .13, 3); g.pop(); const s = sysOf('cryo', c.seed, 60 + i); c.use('terminal', [0, 1.42, .36], { sid: hash(c.seed, 233, i) % 1e6, sys: s.sys, hue: s.hue, dark: on ? 0 : 1, pic: picture(s), out: g.pt([0, 0, 1]).map((v, k) => v - g.pt([0, 0, 0])[k]) }); g.pop() } const on = c.lampState(.8); g.set(LAMP, on ? [.5, .9, 1] : [.06, .08, .09], { ex: on }).tube(Array.from({ length: 33 }, (_, i) => [Math.cos(i * .19635) * .41, 2.12, Math.sin(i * .19635) * .41]), .014, 6); if (on) c.lamp([0, 2.1, .6], [.4, .8, .95], on, 6)
  },
  lounge(k, A, B) { // two sofas and something unfinished between them
    const { c, g, r } = k, w = r.f(); rug(k, 0, 0, Math.min(A * 2, 3.4) + .3, 2.9); if (w < .28) return billiards(k); if (w < .5) { cards(k); return pendant(k, 0, 0, 1.75, [1, .75, .42]) } for (const s of [0, Math.PI]) { g.push().rotY(s).move(0, 0, -1.55); if (r.chance(.9)) PROPS.sofa(c); g.pop() } g.set(TIMBER, WOOD, O).slab(-.6, .32, -.34, .6, .37, .34, .02); legs(g, .5, .26, .32, [.4, .3, .2]); g.hit(0, .19, 0, 1.2, .38, .68)
    if (r.chance(.55)) { // a game somebody meant to come back to
      g.solid = false; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g.set(CERAMIC, (i + j) % 2 ? [.12, .1, .08] : [.9, .8, .6], { rust: 0 }).box(-.175 + i * .05, .373, -.175 + j * .05, .049, .006, .049, 0); for (let i = 0; i < 13; i++) { const w = r.chance(.5), h = r.r(.035, .07); g.set(CERAMIC, w ? [1, .95, .8] : [.2, .1, .08], { rust: 0 }).lathe(-.175 + r.i(0, 7) * .05, .376, -.175 + r.i(0, 7) * .05, [[0, 0], [.016, 0], [.016, .006], [.007, .014], [.006, h * .7], [.011, h * .85], [0, h]], 9) } g.solid = true } else clutter(c, 0, .372, 0, 1, .5, 6); c.surf([.45, .375, .15]); pendant(k, 0, 0, 1.9, [1, .75, .42])
  },
  quarters(k, A, B) { // what people did with the only floor they had
    const { c, g, r, H } = k, w = r.f(); rug(k, r.r(-.2, .2), 0, r.r(2.2, 3), r.r(1.7, 2.3)); if (w < .45) { g.set(TIMBER, WOOD, O).cyl([0, .7, 0], [0, .745, 0], .55, .55, 30); g.set(STEEL, DARK, O).cyl([0, 0, 0], [0, .7, 0], .04, .04, 10).cyl([0, 0, 0], [0, .03, 0], .3, .28, 18); g.hit(0, .37, 0, 1, .75, 1); clutter(c, 0, .747, 0, .7, .7, 6); c.surf([.2, .75, .1]); for (let i = r.i(1, 3); i--;) { g.push().rotY(i * 2.1 + r.r(-.3, .3)); PROPS.chair(c, 0, .85); g.pop() } pendant(k, 0, 0, 1.75, [1, .74, .42]) }
    else if (w < .75) { // a line of washing, a hundred years dry
      const a = Math.min(A + 1, 2.6), y = 1.95; cable(c, [-a, y + .1, -.2], [a, y + .1, .2], .12, .006, [6, 6, 5]); g.solid = false; for (const s of [-1, 1]) g.set(STEEL, DARK, O).cyl([s * a, y + .1, s * .2], [s * a, H, s * .2], .012, .012, 6); for (let x = -a + .4; x < a - .4; x += r.r(.55, .8)) { const h = r.r(.35, .85), W = r.r(.3, .5), t = r.pick([...CLOTH, [.85, .82, .72], [.8, .75, .6]]), z = x / a * .2, y0 = y - .02 + .1 * (x / a) ** 2; g.set(FABRIC, t, { rust: 0, grow: .5 }); g.slab(x - W / 2, y0 - h, z - .008, x + W / 2, y0 + .02, z + .008, .005); if (h > .55 && r.chance(.6)) for (const s of [-1, 1]) { g.push().move(x + s * W / 2, y0 - .02, z).rotZ(s * -.5); g.slab(s > 0 ? -.02 : -.3, -.14, -.007, s > 0 ? .3 : .02, .01, .007, .005); g.pop() } } g.solid = true }
    else { // toys: a train on a wooden loop, waiting
      g.solid = false; const R = .72; g.set(TIMBER, [1.8, 1.3, .85], O); for (let i = 0; i < 20; i++) { const a = i * .314; g.push().move(Math.cos(a) * R, .022, Math.sin(a) * R * .8).rotY(-a + Math.PI / 2); g.slab(-.115, 0, -.04, .115, .014, .04, .003); g.pop() } const E = [[.75, .18, .12], [.2, .36, .5], [.85, .65, .2], [.3, .45, .25]]; for (let i = 0; i < 4; i++) { const a = 1 + i * .26; g.push().move(Math.cos(a) * R, .05, Math.sin(a) * R * .8).rotY(-a + Math.PI / 2); g.set(PANEL, E[i], { rust: .1 }).slab(-.075, 0, -.03, .075, i ? .045 : .03, .03, .008); if (!i) { g.cyl([-.06, .05, 0], [.03, .05, 0], .024, .024, 12).slab(-.075, .03, -.03, -.03, .1, .03, .006); g.set(STEEL, DARK).cyl([.01, .07, 0], [.01, .1, 0], .009, .012, 8) } g.set(RUBBER, [2, 2, 2]); for (const x of [-.045, .045]) g.cyl([x, .0, -.034], [x, .0, .034], .016, .016, 9); g.pop() } for (let i = 0; i < 9; i++) { g.push().move(r.r(-.45, .45), .037, r.r(-.35, .35)).rotY(r.r(0, 3)); g.set(PANEL, r.pick(E), { rust: .1 }).box(0, .03, 0, .06, .06, .06, .006); g.pop() } g.solid = true }
  },
  office(k, A) { // two desks face to face, with a low screen of cork between them
    const { c, g, r } = k; g.set(STEEL, DARK, O).slab(-1, .3, -.025, 1, 1.25, .025, .008); g.set(FABRIC, r.pick(CLOTH), { rust: 0 }).slab(-.97, .34, -.03, .97, 1.21, .03, .006); g.solid = false; for (let i = 0; i < 9; i++) { const s = r.chance(.5) ? 1 : -1; g.push().move(r.r(-.8, .8), r.r(.9, 1.12), s * .033).rotZ(r.r(-.12, .12)); g.set(PAPER, [1, .95, r.r(.6, .85)], { ex: r.i(0, 2) }).box(0, 0, 0, .13, .17, .002, 0); g.pop() } g.solid = true
    for (const s of [0, Math.PI]) { g.push().rotY(s); g.set(PANEL, c.tint2, O).slab(-.95, .7, .04, .95, .74, .78, .012); g.slab(.45, 0, .1, .9, .7, .72, .012); g.set(STEEL, DARK, O).slab(-.92, 0, .1, -.88, .7, .14, .004).slab(-.92, 0, .7, -.88, .7, .74, .004); const on = r.chance(.35); screen(c, -.2, .98, .32, .36, .27, on, -.08); keys(c, -.2, .74, .56, .42, .14); clutter(c, .55, .74, .4, .5, .5, 4); c.surf([.5, .75, .45]); PROPS.chair(c, r.r(-.4, .1), 1.05); g.pop() } g.hit(0, .37, 0, 1.9, .74, 1.56); g.hit(0, .9, 0, 2, .7, .06)
  },
  control(k, A) { // plotting table: a lit well with the deck drawn in it
    const { c, g, r } = k, on = r.chance(.7), R = Math.min(.95, A); g.set(PANEL, c.tint2, O).lathe(0, 0, 0, [[R * .55, 0], [R * .5, .1], [R * .45, .6], [R, .82], [R, .9], [R * .86, .92], [R * .84, .86], [0, .86]], 28); g.hit(0, .45, 0, R * 1.7, .9, R * 1.7); g.solid = false; g.set(GLOW, on ? [.03, .2, .1] : [.02, .03, .03], { rust: 0, grow: 0 }).cyl([0, .855, 0], [0, .865, 0], R * .83, R * .83, 28)
    if (on) { g.set(GLOW, [.2, .75, .38], { rust: 0, grow: 0 }); for (const q of [.3, .55, .78]) { const P = []; for (let i = 0; i <= 28; i++) P.push([Math.cos(i * .2244) * R * q, .872, Math.sin(i * .2244) * R * q]); g.tube(P, .004, 4) } for (let i = 0; i < 4; i++) { const a = i * .785; g.cyl([Math.cos(a) * R * .8, .872, Math.sin(a) * R * .8], [-Math.cos(a) * R * .8, .872, -Math.sin(a) * R * .8], .003, .003, 4, false) } for (let i = 0; i < 7; i++) { const a = r.r(0, 6.3), q = r.r(.15, .7) * R; g.set(GLOW, r.chance(.2) ? [.9, .3, .1] : [.3, .9, .5], { rust: 0, grow: 0 }).blob(Math.cos(a) * q, .885, Math.sin(a) * q, .02, .014, .02, 8, 0) } c.lamp([0, 1.25, 0], [.1, .5, .24], 1, 4) } g.solid = true; for (let i = 0; i < 6; i++) if (r.chance(.6)) { g.push().rotY(i * 1.047).move(0, .905, R * .93); lights(c, -.06, 0, .02, 4, 1, .04, .04); g.pop() } for (let i = 0; i < 2; i++) stool(k, Math.cos(i * 2.6 + 1) * (R + .4), Math.sin(i * 2.6 + 1) * (R + .4)); c.surf([R * .9, .925, 0])
    g.push().rotY(.5).move(0, .918, R * .9); g.solid = false; g.set(CERAMIC, [.1, .1, .1], { rust: 0, grow: .2, ex: 2 }).slab(-.055, 0, -.045, .055, .028, .05, .01); g.set(STEEL, [1.5, 1.5, 1.45], { rust: .3 }).cyl([0, .028, -.015], [0, .036, -.015], .014, .012, 12).tube(curve([[0, .03, -.015], [0, .16, -.035], [0, .25, -.01], [0, .275, .05]], 12), .0055, 7); g.set(CERAMIC, [.06, .06, .06], { rust: 0, grow: 0, ex: 2 }).cyl([0, .275, .045], [0, .279, .075], .012, .02, 14); g.set(STEEL, [1.1, 1.1, 1.1], { rust: .1 }).blob(0, .282, .09, .022, .022, .024, 14, 0) // the ship's microphone, bent towards whoever stands here
    g.set(GLOW, [.9, .12, .06], { rust: 0, grow: 0 }).cyl([.026, .028, .024], [.026, .036, .024], .011, .01, 14); g.set(PAPER, [1, .95, .8], { rust: 0, grow: .2, ex: 99 }).slab(-.045, .028, .008, .006, .0295, .042, 0); g.solid = true; c.use('mic', [0, .2, .05]); g.pop()
  },
  workshop(k, A) { // something half repaired, on a stand
    const { c, g, r } = k, a = Math.min(A, 1.3); g.set(TIMBER, [1.3, 1, .7], O).slab(-a, .82, -.55, a, .9, .55, .015); g.set(STEEL, DARK, { rust: .7 }); for (const x of [-a + .12, a - .12]) for (const z of [-.45, .45]) g.slab(x - .05, 0, z - .05, x + .05, .82, z + .05, .01); g.slab(-a + .1, .22, -.45, a - .1, .25, .45, .006); g.hit(0, .45, 0, a * 2, .9, 1.1); g.set(PANEL, [.35, .45, .4], O).slab(a - .3, .9, .3, a - .05, 1.05, .52, .02).slab(a - .3, 1.05, .42, a - .05, 1.12, .52, .01); g.set(STEEL, [1.2, 1.2, 1.2], O).cyl([a - .18, 1, .5], [a - .18, 1, .75], .016, .016, 8).cyl([a - .3, 1, .74], [a - .06, 1, .74], .009, .009, 6)
    g.push().move(-.2, 1.2, 0).rotY(r.r(-.3, .3)); g.set(STEEL, [.8, .76, .7], O).cyl([-.42, 0, 0], [.35, 0, 0], .24, .24, 24).cyl([.35, 0, 0], [.5, 0, 0], .16, .12, 20).cyl([-.5, 0, 0], [-.42, 0, 0], .28, .28, 24); g.set(STEEL, [1.6, .85, .5], { rust: .2 }); for (let i = 0; i < 9; i++) g.cyl([-.3 + i * .07, 0, 0], [-.27 + i * .07, 0, 0], .255, .255, 22); g.set(STEEL, DARK, O); for (const x of [-.3, .25]) g.slab(x - .03, -.3, -.2, x + .03, -.18, .2, .008); g.pop(); clutter(c, 0, .905, .25, a * 1.4, .4, 9); c.surf([a * .4, .91, -.2]); c.surf([-a * .7, .91, .35]); pendant(k, 0, 0, 2, [1, .85, .6], 2)
  },
  workbench0({ g }, a) { g.set(STEEL, [.9, .9, .9], O).slab(-a, .84, -.5, a, .9, .5, .012); g.set(PANEL, [.35, .4, .3], O).slab(-a + .1, 0, -.4, a - .1, .84, .4, .015); g.hit(0, .45, 0, a * 2, .9, 1) },
  morgue(k) { // the table, tilted a little towards the drain
    const { c, g, r, H } = k; slabtable(c); g.set(TILE, [.9, .95, .95], { rust: 0 }).slab(-.35, 0, -.25, .35, .84, .25, .02); g.hit(0, .46, 0, 2.1, .92, .84); if (r.chance(.5)) { g.set(FABRIC, [.8, .8, .74], { rust: 0, grow: .1 }); folded(g, r, -.15, .87, 0, .5, .4, [.8, .8, .74]) } c.surf([-.4, .9, .1]); pendant(k, 0, 0, 1.95, [.8, .95, 1], 2)
  },
}
