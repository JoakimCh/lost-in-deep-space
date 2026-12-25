// The big air: round tunnels a person can walk in, running past several sections at the edge of the streets, and the fans that stand in them.
// Where they run is ductAt() in plan.js; the fan blades themselves are doors of kind 'fan' (doors.js, world.js), so that one can stop them and step through.
import { M, V } from './geo.js'
import { Rng, hash } from './core.js'
import { text } from './signs.js'
import { nameOf, sectionName, ductAt } from './plan.js'
import { rim, guard } from './vents.js'
const { PANEL, STEEL, GRATE, RUBBER, LAMP, GLOW, CERAMIC, LEAF, DIRT, PAPER } = M, TAU = Math.PI * 2, DARK = [.34, .35, .37], S2 = { rust: .06, grow: .03, ex: 2 }
export const TUBE = { R: 1.62, y: 1.42, top: 3.04 }, FAN = { R: 1.47, y: 1.55 } // the tunnel's inside, and the middle of a fan
const LIT = ex => ({ rust: 0, grow: 0, ex })

// The ring round a fan and the sheet that fills the corners of its opening. In a wall: x along it, z out into the room.
export function fanFrame(c, u, z, W2, y1, seed) {
  const { g } = c, was = g.solid, r = new Rng(seed), N = 40, { R, y } = FAN; g.solid = false; g.set(STEEL, [.95, .98, 1], { rust: .3, grow: .2 })
  const out = a => { const c = Math.cos(a), s = Math.sin(a), k = Math.min(W2 / Math.max(1e-4, Math.abs(c)), (s > 0 ? y1 - y : y) / Math.max(1e-4, Math.abs(s))); return [u + c * k, y + s * k, z] }, on = a => [u + Math.cos(a) * R, y + Math.sin(a) * R, z]
  const A = Array.from({ length: N }, (_, i) => i / N * TAU); for (const [x, v] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) A.push((Math.atan2(v > 0 ? y1 - y : -y, x * W2) + TAU) % TAU); A.sort((a, b) => a - b); A.push(A[0] + TAU)
  for (let i = 0; i < A.length - 1; i++) if (A[i + 1] - A[i] > 1e-4) g.quad(on(A[i]), out(A[i]), out(A[i + 1]), on(A[i + 1]), [0, 0, 1])
  g.set(PANEL, [1.25, .85, .18], { rust: .5, grow: .2 }); rim(g, u, y, 0, z + .07, R - .015, .075); g.set(STEEL, [1.2, 1.2, 1.2], { rust: .3 }); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; g.cyl([u + Math.cos(a) * (R + .13), y + Math.sin(a) * (R + .13), z], [u + Math.cos(a) * (R + .13), y + Math.sin(a) * (R + .13), z + .02], .018, .018, 6) }
  r.f(); g.solid = was
}
// Three broad blades and a hub, round the origin. Between two of them there is room for somebody who stoops.
export function blades(g, r) {
  const R = FAN.R - .05, K = 7, t = [1.05, 1.08, 1.1]; for (let b = 0; b < 3; b++) { g.push().rotZ(b * TAU / 3 + Math.PI / 2); for (const s of [1, -1]) { g.set(STEEL, s > 0 ? t : [.8, .82, .84], { rust: .3, grow: .15 }); for (let k = 0; k < K; k++) { const P = (q, e) => { const x = .16 + (R - .16) * q, w = .17 + .3 * Math.sin(Math.min(1, q * 1.15) * 1.9), tw = .75 - q * .42; return [x, e * w * Math.cos(tw) + .1 * q, e * w * Math.sin(tw) + s * .008] }, a = k / K, d = (k + 1) / K, Q = [P(a, -1), P(d, -1), P(d, 1), P(a, 1)]; g.quad(...(s > 0 ? Q : Q.reverse())) } } g.set(PANEL, [1.25, .85, .18], { rust: .4 }).slab(R - .1, -.2, -.1, R - .07, .42, .1, .004); g.pop() }
  g.set(STEEL, DARK, { rust: .4 }).cyl([0, 0, -.2], [0, 0, .2], .24, .24, 26); for (const s of [-1, 1]) g.set(STEEL, [1.2, 1.2, 1.2], { rust: .2 }).cyl([0, 0, s * .2], [0, 0, s * .3], .2, .06, 26)
}
export function fanSwitch(c, u, z, dead) { // the box on the wall beside it
  const { g } = c, was = g.solid; g.solid = false; g.push().move(u, 1.3, z); g.set(PANEL, [1.25, .85, .18], { rust: .4 }).slab(-.12, -.2, 0, .12, .2, .1, .02); g.set(STEEL, DARK).cyl([0, -.04, .1], [0, -.04, .115], .075, .075, 20); g.set(CERAMIC, [.8, .12, .06], S2).cyl([0, -.04, .11], [0, -.04, .15], .05, .045, 18); g.set(dead ? RUBBER : GLOW, dead ? DARK : [.1, .9, .4], LIT(dead ? 0 : 1)).blob(0, .12, .1, .022, .022, .014, 8, 0); g.pop(); g.solid = was
}

// k: { c, g, room, W, D, sides, inWall, wall, cond, live }. A length of tunnel along x; the hull of the section is behind z1.
export function tunnel(k) {
  const { c, g, room, W, D, sides, inWall, wall, cond } = k, r = new Rng(hash(room.seed, 191)), was = [g.rng, g.solid, c.r]; g.rng = c.r = r; g.solid = false
  const { R, y: Y, top } = TUBE, m = D / 2, a0 = Math.asin(-Y / R), aV = Math.asin((1.16 - Y) / R), at = (x, a) => [x, Y + Math.sin(a) * R, m + Math.cos(a) * R], sx = Math.floor(room.cx / 12), sz = Math.floor(room.cz / 12), trunk = ductAt(sx, room.cy, sz)
  const grime = { kept: 0, worn: .35, green: .5, foul: .9 }[cond], skin = { rust: .15 + grime * .8, grow: grime }, clean = cond === 'kept' || cond === 'worn', through = s => sides[s].find(h => h.kind === 'duct' || h.kind === 'fan')
  const x0 = through('x0') ? 0 : .5, x1 = through('x1') ? W : W - .5, holes = sides.z0.map(h => ({ ...h, a: h.u - h.w / 2, b: h.u + h.w / 2, y: Math.min(h.h, top - .001) }))
  const left = r.f() < .55 ? [r.r(x0 + 1.5, x1 - 1.5), .02, m + r.pick([-.5, .5])] : null, n = g.low ? 7 : 11, right = Array.from({ length: n + 1 }, (_, i) => a0 + (Math.PI / 2 - a0) * i / n), A = [...right, ...right.map(a => Math.PI - a), Math.PI - aV].sort((a, b) => a - b).filter((a, i, L) => !i || a - L[i - 1] > 1e-3)
  const X = [x0, x1]; for (let x = 2; x < W; x += 2) X.push(x); for (const h of holes) X.push(h.a, h.b); X.sort((a, b) => a - b)
  for (let i = 0; i < X.length - 1; i++) if (X[i + 1] - X[i] > .01) { const p = X[i], q = X[i + 1], h = holes.find(h => p > h.a - .01 && q < h.b + .01), pl = Math.floor(p / 2), v = .9 + .2 * ((hash(room.seed, 192, pl) >>> 4) % 100) / 100; clean ? g.set(CERAMIC, [.6 * v, .64 * v, .66 * v], { rust: grime * .3, grow: grime * .4, ex: 2 }) : g.set(STEEL, [1.2 * v, 1.22 * v, 1.22 * v], skin)
    for (let j = 0; j < A.length - 1; j++) { const a = A[j], b = A[j + 1]; if (h && a > Math.PI / 2 - .01 && Y + Math.sin((a + b) / 2) * R < h.y) continue; const s = g.n, nv = a => [0, -Math.sin(a), -Math.cos(a)]; g.v(at(p, a), nv(a), p, a * R); g.v(at(q, a), nv(a), q, a * R); g.v(at(q, b), nv(b), q, b * R); g.v(at(p, b), nv(b), p, b * R); g.tri(s, s + 2, s + 1); g.tri(s, s + 3, s + 2) } }
  { const w = Math.cos(a0) * R; g.set(GRATE, [.8, .82, .84], { rust: .2 + grime * .6, grow: grime }).quad([x0, 0, m + w], [x1, 0, m + w], [x1, 0, m - w], [x0, 0, m - w], [0, 1, 0]); g.hit(W / 2, -.15, m, W, .3, D) }
  const ribs = []; for (let x = 2; x < W; x += 2) ribs.push(x); g.set(PANEL, clean ? [.95, .97, .95] : [.8, .8, .78], { rust: .2 + grime * .5, grow: grime }); for (const x of ribs) if (!holes.some(h => x > h.a - .08 && x < h.b + .08)) for (const d of [-.05, .05]) { const L = Array.from({ length: g.low ? 13 : 21 }, (_, i, _2, N = g.low ? 12 : 20) => a0 + (Math.PI - 2 * a0) * i / N); for (let i = 0; i < L.length - 1; i++) { const u = R - .085, P = (x, a, R) => [x, Y + Math.sin(a) * R, m + Math.cos(a) * R]; g.quad(P(x + d, L[i], R), P(x + d, L[i], u), P(x + d, L[i + 1], u), P(x + d, L[i + 1], R), [Math.sign(d), 0, 0]); if (d < 0) g.quad(P(x + .05, L[i], u), P(x - .05, L[i], u), P(x - .05, L[i + 1], u), P(x + .05, L[i + 1], u)) } }
  for (const h of holes) { // the short way from the tube to the wall behind it
    const S = A.filter(a => a >= Math.PI / 2 - .001 && Y + Math.sin(a) * R <= h.y + .002).sort((a, b) => Math.sin(a) - Math.sin(b)).map(a => at(0, a)); if (S.at(-1)?.[1] < h.y - .002) S.push([0, h.y, h.kind === 'fan' ? m : S.at(-1)[2]]); clean ? g.set(CERAMIC, [.5, .54, .56], { rust: grime * .3, grow: grime * .4, ex: 2 }) : g.set(STEEL, [.95, .97, 1], skin)
    for (let i = 0; i < S.length - 1; i++) { const [, y0, z0] = S[i], [, y1, z1] = S[i + 1]; g.quad([h.a, y0, z0], [h.a, y0, 0], [h.a, y1, 0], [h.a, y1, z1], [1, 0, 0]); g.quad([h.b, y0, 0], [h.b, y0, z0], [h.b, y1, z1], [h.b, y1, 0], [-1, 0, 0]) }
    g.quad([h.a, 0, S[0][2]], [h.b, 0, S[0][2]], [h.b, 0, 0], [h.a, 0, 0], [0, 1, 0]); const z1 = S.at(-1)[2]; g.quad([h.a, h.y, 0], [h.b, h.y, 0], [h.b, h.y, z1], [h.a, h.y, z1], [0, -1, 0])
    if (h.kind === 'fan') { fanFrame(c, h.u, .06, h.w / 2, h.h, room.seed); if (h.u + h.w / 2 + .5 < W) fanSwitch(c, h.b + .34, m - R + .03, h.dead) } else { g.set(PANEL, [1.25, .85, .18], { rust: .4, grow: .2 }); for (const x of [h.a - .035, h.b + .035]) g.tube(S.map(p => [x, p[1], p[2]]), .035, 6); g.cyl([h.a - .035, h.y + .03, z1 + .01], [h.b + .035, h.y + .03, z1 + .01], .035, .035, 8)
      const nm = h.to && (h.to.sealed ? 'NO ENTRY' : nameOf(h.to)); if (nm) text(g, nm, h.u, 1.42, m - R + .05, .16, [.9, .9, .86], { ink: 1, width: .9 }) } }
  for (const s of ['x0', 'x1']) { const h = through(s); if (!h) { wall(s); if (!sides[s].length) inWall(s, () => { g.solid = false; g.set(RUBBER, [.12, .12, .13]).cyl([m, Y, .5], [m, Y, .515], 1.25, 1.25, 34); g.set(STEEL, [1, 1, 1], skin); rim(g, m, Y, .5, .6, 1.25, .08); guard(g, m, Y, .58, 1.25, 8) }) } else if (h.kind === 'fan') { inWall(s, () => { g.solid = false; fanFrame(c, m, .06, 1.62, 3.05, room.seed) }); inWall('z1', len => fanSwitch(c, s === 'x1' ? .55 : len - .55, m - R + .03, h.dead)) } }
  // the parts of the shell that stop a shoulder
  g.solid = true; g.hit(W / 2, 1.5, D - .42, W, 3, .84); { let u = 0; for (const h of [...holes].sort((a, b) => a.a - b.a)) { if (h.a > u) g.hit((u + h.a) / 2, 1.5, .42, h.a - u, 3, .84); if (h.kind !== 'fan') g.hit(h.u, (h.y + 3) / 2, .42, h.w, 3 - h.y, .84); u = h.b } if (W > u) g.hit((u + W) / 2, 1.5, .42, W - u, 3, .84) } g.hit(W / 2, 3.12, m, W, .16, D); g.solid = false
  // where am I: the section, and which way the others are
  const col = [.93, .62, .1], mid = ribs.length > 2 ? [ribs[0] + 1, ribs.at(-1) - 1] : [W / 2]; for (const x of mid) { inWall('z1', () => { const u = W - x; text(g, sectionName(sx, room.cy, sz), u, 1.62, m - R + .05, .22, [.12, .13, .14], { width: 1.5 }); const L = trunk && sx > trunk.lo ? sectionName(sx - 1, room.cy, sz).split(' ').pop() : '', Q = trunk && sx < trunk.hi ? sectionName(sx + 1, room.cy, sz).split(' ').pop() : ''; const line = `${Q ? '← ' + Q : ''}${Q && L ? '   ' : ''}${L ? L + ' →' : ''}`; if (line) text(g, line, u, 1.4, m - R + .05, .13, col, { ink: 1, width: 1.5 }) }) }
  // light, if somebody left it on
  g.rng = c.r = new Rng(hash(room.seed, 195)) // the shapes above draw more on a computer than on a phone
  for (let x = 1; x < W; x += 4) { const st = c.lampState(k.live ? 1 : .5), on = st > 0, z = m; g.rng = c.r = new Rng(hash(room.seed, 196, x)); g.set(STEEL, DARK, skin).cyl([x - .3, top - .02, z], [x + .3, top - .02, z], .09, .09, 12); g.set(on ? LAMP : CERAMIC, on ? [.8, .92, 1] : [.4, .42, .44], on ? LIT(st) : S2).cyl([x - .24, top - .1, z], [x + .24, top - .1, z], .045, .045, 12); if (on) c.lamp([x, top - .3, z], [.62, .74, .85], st, 8) }
  for (const h of holes) if (h.kind === 'fan') { g.rng = c.r = new Rng(hash(room.seed, 197)); const st = c.lampState(.8), on = st > 0, z = m + R - .3; g.set(STEEL, DARK).cyl([h.u, 2.25, z - .02], [h.u, 2.25, z + .16], .19, .15, 20); g.set(on ? LAMP : CERAMIC, on ? [1, .72, .38] : [.4, .4, .38], on ? LIT(st) : S2).cyl([h.u, 2.25, z - .03], [h.u, 2.25, z - .02], .16, .16, 20); if (on) c.lamp([h.u, 2.15, z - .25], [1.5, 1, .52], st, 11) } // seen from the fan room, through the blades
  g.rng = c.r = new Rng(hash(room.seed, 198))
  // what the air has carried here and dropped
  for (let i = Math.round(W * 1.6); i--;) { const x = r.r(x0 + .1, x1 - .1), e = r.f() < .7 ? r.pick([-1, 1]) * r.r(.45, .74) : r.r(-.7, .7), q = r.i(0, 5), s = r.r(.04, .1); g.push().move(x, .012, m + e).rotY(r.r(0, 6.3)); if (q < 3) g.set(LEAF, r.pick([[.7, .45, .15], [.55, .3, .12], [.5, .55, .2]]), { rust: r.f() }).leaf([0, 0, 0], [1, .12, 0], s, s * .55, .3, 2, .3); else if (q === 3) g.set(PAPER, [.9, .87, .78], { ex: r.i(0, 2), rust: 0 }).box(0, 0, 0, .15, .003, .2, .001); else g.set(DIRT, [.7, .68, .64], { grow: .3 }).blob(0, 0, 0, s * 1.4, .012, s, 7, .3); g.pop() }
  if (left) c.surf(left); for (let x = 3; x < W; x += 6) c.airs.push({ t: 'ribbon', p: g.pt([x, top - .16, m]), n: [1, 0, 0], c: r.i(0, 3), on: 1 })
  c.airs.push({ t: 'draft', p: g.pt([W / 2, 1.5, m]), on: 1 }); [g.rng, g.solid, c.r] = was
}
