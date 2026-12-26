// Furniture and machinery. Each prop is built in a local frame: x along the wall, y up, z into the room, origin on the floor at the wall.
import { sysOf, picture, alive } from './screens.js'
import { M, V, curve, plank } from './geo.js'
import { text } from './signs.js'
import { Rng, hash } from './core.js'
import { bones } from './lair.js'
import { suit, body } from './shops.js'
import { ARM } from './guns.js'
import { turbine } from './turbine.js'
import { cushion } from './cushion.js'
import { bedding, pillow, blanket, mattress, folded } from './bedding.js'
const { PANEL, STEEL, RUST, TREAD, GRATE, RUBBER, BARK, FABRIC, TILE, DIRT, SCREEN, LAMP, CERAMIC, GLOW, PAPER, TIMBER } = M
const DARK = [.7, .7, .72], BONE = [1.15, 1.1, .95], RED = [.9, .25, .18], YEL = [1.2, .85, .25], TEAL = [.55, .85, .8], OLIVE = [.8, .85, .55], COPPER = [1.5, .85, .55]

export function cable(c, a, b, sag, r = .012, tint = [1, 1, 1], n = 9) {
  const g = c.g, m = V.mul(V.add(a, b), .5); m[1] -= sag
  g.set(RUBBER, tint, { grow: .6 }).tube(curve([a, [(a[0] + m[0]) / 2, a[1] * .25 + m[1] * .75, (a[2] + m[2]) / 2], m, [(b[0] + m[0]) / 2, b[1] * .25 + m[1] * .75, (b[2] + m[2]) / 2], b], n), r, 5)
}
// Loose bundle dangling from a point, frayed copper ends
export function dangling(c, p, len, count) {
  const { g, r } = c
  for (let i = 0; i < count; i++) {
    const L = len * r.r(.4, 1), dx = r.r(-.3, .3), dz = r.r(-.3, .3), rad = r.r(.006, .02), q = [p[0] + dx, p[1] - L, p[2] + dz]
    g.set(RUBBER, r.pick([[1, 1, 1], [1, 1, 1], [5, .9, .6], [4, 3.4, .8], [1, 2, 4]]), { grow: .7 })
    g.tube(curve([p, [p[0] + dx * .2, p[1] - L * .4, p[2] + dz * .3], [p[0] + dx * 1.4, p[1] - L * .85, p[2] + dz], q], 9), rad, 5)
    g.set(STEEL, COPPER, { rust: .2 }).cyl(q, [q[0] + r.r(-.02, .02), q[1] - .04, q[2]], rad * .5, rad * .2, 5, false)
  }
}
export function pipe(c, pts, r, tint = DARK, layer = STEEL) { // straight runs with elbows, flanges and brackets
  const { g } = c; g.set(layer, tint, { rust: .75 })
  const P = [pts[0]]
  for (let i = 1; i < pts.length - 1; i++) {
    const a = V.norm(V.sub(pts[i - 1], pts[i])), b = V.norm(V.sub(pts[i + 1], pts[i])), k = r * 2.2
    for (let t = 0; t <= 4; t++) { const u = t / 4; P.push(V.add(pts[i], V.add(V.mul(a, k * (1 - u) * (1 - u)), V.mul(b, k * u * u)))) }
  }
  P.push(pts[pts.length - 1]); g.tube(P, r, r > .06 ? 12 : 8)
  for (let i = 0; i < pts.length - 1; i++) {
    const d = V.sub(pts[i + 1], pts[i]), L = V.len(d), n = V.norm(d)
    if (L > 1) for (let s = .5; s < L; s += c.r.r(1.3, 2.4)) {
      const p = V.add(pts[i], V.mul(n, s)); g.set(STEEL, [.8, .7, .6], { rust: .9 }).cyl(V.add(p, V.mul(n, -.025)), V.add(p, V.mul(n, .025)), r * 1.45, r * 1.45, 12)
    }
  }
}
export const rose = (g, x, y, z, R) => { const was = g.solid; g.solid = false; g.set(STEEL, [1.3, 1.3, 1.3], { rust: .4 }).cyl([x, y, z - .012], [x, y, z + .008], R, R * .92, 18); g.solid = was } // the collar where a pipe goes into the wall
export function valve(c, x, y, z, R = .11) {
  const { g } = c; g.push().move(x, y, z)
  g.set(STEEL, DARK, { rust: .9 }).cyl([0, 0, -.1], [0, 0, 0], .02)
  const wheel = () => { g.set(PANEL, RED, { rust: .8 })
  const ring = []; for (let i = 0; i <= 18; i++) ring.push([Math.cos(i / 18 * 6.2832) * R, Math.sin(i / 18 * 6.2832) * R, 0]); g.tube(ring, .012, 6)
  for (let i = 0; i < 3; i++) { const a = i * 1.047; g.cyl([Math.cos(a) * R, Math.sin(a) * R, 0], [-Math.cos(a) * R, -Math.sin(a) * R, 0], .008, .008, 6, false) } }
  if (c.part) c.part([0, 0, 0], 'spin', wheel, { ax: [0, 0, 1], name: 'handwheel' }); else wheel()
  g.pop()
}
export function gauge(c, x, y, z) {
  const { g } = c; g.set(STEEL, [1.3, 1.2, 1], { rust: .4 }).cyl([x, y, z - .05], [x, y, z], .07, .075, 18)
  g.set(PAPER, [1, 1, .95], { rust: .1, grow: .2, ex: 3 }).cyl([x, y, z], [x, y, z + .003], .06, .06, 18)
}
export function screen(c, x, y, z, w, h, on, tilt = 0, mode) { // mode: picture() of its system, 0 a still, or left to chance
  const { g, r } = c, n0 = c.nth = (c.nth || 0) + 1; let ex = on ? r.i(1, 15) : 0; if (on) ex = mode ?? (alive(c.seed, n0) || ex)
  g.push().move(x, y, z).rotX(tilt)
  g.set(PANEL, [1.15, 1.08, .88], { rust: .15, grow: .4 })
  g.slab(-w / 2 - .05, -h / 2 - .06, -.3, w / 2 + .05, h / 2 + .05, -.02, .03) // CRT shell
  for (const s of [-1, 1]) { g.slab(s * (w / 2 + .025) - .025, -h / 2 - .06, -.03, s * (w / 2 + .025) + .025, h / 2 + .05, .02, .012) }
  g.slab(-w / 2, h / 2, -.03, w / 2, h / 2 + .05, .02, .012); g.slab(-w / 2, -h / 2 - .06, -.03, w / 2, -h / 2, .02, .012)
  g.set(SCREEN, [1, 1, 1], { ex, grow: on ? .1 : .5 }) // bulging glass
  const n = 6, base = g.n
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, v = j / n * 2 - 1; g.v([u * w / 2, v * h / 2, -.012 + .022 * (1 - (u * u + v * v) / 2)], V.norm([u * .25, v * .25, 1]), i / n, 1 - j / n)
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i; g.tri(a, a + 1, a + n + 2); g.tri(a, a + n + 2, a + n + 1) } g.pane(n * n)
  g.pop()
  if (on) c.lamp([x, y, z + .25], [.12, .55, .2], 1, 2.5)
}
export function keys(c, x, y, z, w, d, rows = 4) {
  const { g, r } = c; g.set(PANEL, [.75, .72, .62], { rust: .1 }).slab(x - w / 2, y, z - d / 2, x + w / 2, y + .035, z + d / 2, .01)
  const n = Math.floor(w / .032); g.solid = false
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) if (!r.chance(.07)) {
    const kx = x - w / 2 + (i + .5) * w / n, kz = z - d / 2 + (j + .5) * d / rows
    g.set(CERAMIC, r.chance(.12) ? [.5, .16, .1] : [.62, .6, .5], { rust: 0, grow: .3 }).box(kx, y + .042, kz, w / n * .8, .02, d / rows * .78, .005)
  }
  g.solid = true
}
export function lights(c, x, y, z, nx, ny, dx, dy) { // small indicator lamps
  const { g, r } = c
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const on = r.chance(.35), col = r.pick([[1, .25, .1], [.2, 1, .3], [1, .7, .15], [.8, .9, 1]])
    g.set(LAMP, on ? col : [.12, .08, .06], { grow: .1, ex: on ? r.pick([1, 1, r.i(2, 250), r.i(2, 250)]) : 0 }).cyl([x + i * dx, y + j * dy, z], [x + i * dx, y + j * dy, z + .008], .009, .006, 7)
  }
}
export function clutter(c, x, y, z, w, d, n) { // small things on a surface
  const { g, r } = c; g.solid = false
  for (let i = 0; i < n; i++) {
    g.push().move(x + r.r(-w, w) / 2, y, z + r.r(-d, d) / 2).rotY(r.r(0, 6))
    const k = r.i(0, 6)
    if (k === 0) g.set(CERAMIC, r.pick([BONE, TEAL, [.6, .2, .15]]), { grow: .4 }).lathe(0, 0, 0, [[0, .004], [.034, .003], [.038, .012], [.04, .09], [.037, .092], [.034, .014], [0, .012]], 12)
    if (k === 1) g.set(PAPER, [1, .95, .8], { ex: r.i(0, 2), grow: .4 }).box(0, .003 + i * .001, 0, .21, .004, .29, .001)
    if (k === 2) g.set(RUBBER, [2, 2, 2]).cyl([0, .03, -.06], [0, .03, .06], .03, .03, 10)
    if (k === 3) g.set(STEEL, [1.3, 1.3, 1.3], { rust: .7 }).lathe(0, 0, 0, [[0, 0], [.033, 0], [.035, .004], [.033, .1], [.035, .106], [0, .104]], 12)
    if (k === 4) g.set(PANEL, r.pick([YEL, RED, DARK])).box(0, .04, 0, .2, .08, .12)
    if (k === 5) g.set(STEEL, [1.2, 1.2, 1.2], { rust: .6 }).box(0, .012, 0, .02, .02, .22, .004)
    if (k === 6) g.set(GLOW, [.05, .12, .1], { rust: 0 }).lathe(0, 0, 0, [[0, 0], [.03, 0], [.034, .02], [.034, .12], [.012, .16], [.012, .2], [0, .2]], 12)
    g.pop()
  }
  g.solid = true
}

// The four machines he keeps alive share a control cabinet; what stands beside it tells them apart from across the room.
const machineBody = {
  power(c, col) { // a generator: wound copper between ribs, three porcelain insulators
    const { g } = c; g.set(PANEL, col, { rust: .7 }).cyl([-.3, .75, .55], [-.05, .75, .55], .46, .46, 26).cyl([.95, .75, .55], [1.15, .75, .55], .46, .46, 26); g.set(STEEL, DARK, { rust: .6 }).cyl([-.05, .75, .55], [.95, .75, .55], .36, .36, 26); g.cyl([1.15, .75, .55], [1.3, .75, .55], .2, .16, 18)
    g.set(STEEL, [3.2, 1.45, .7], { rust: .15 }); for (let i = 0; i < 3; i++) for (let k = 0; k < (g.low ? 2 : 4); k++) g.cyl([.02 + i * .31 + k * (g.low ? .11 : .055), .75, .55], [.02 + i * .31 + k * (g.low ? .11 : .055) + (g.low ? .1 : .048), .75, .55], .41, .41, 26)
    for (const x of [-.1, .85]) g.set(STEEL, DARK, { rust: .9 }).slab(x, .16, .3, x + .12, .5, .8, .01)
    for (let i = 0; i < 3; i++) { const x = .1 + i * .32; g.set(CERAMIC, [1.5, 1.35, 1.1], { rust: .1 }).lathe(x, 1.12, .55, [[.05, 0], [.1, .03], [.05, .07], [.09, .1], [.045, .14], [.08, .17], [.03, .21], [0, .22]], 16); g.set(STEEL, [3, 1.4, .7], { rust: .2 }); pipe(c, [[x, 1.33, .55], [x, 1.62, .5], [x, c.H, .2 + i * .06]], .018, COPPER) }
  },
  air(c, col) { // a scrubber: a fan behind a guard, and a wide duct going up
    const { g } = c; g.set(PANEL, col, { rust: .7 }).slab(-.28, .16, .12, 1.25, 1.62, .8, .04); g.set(STEEL, [.25, .26, .27], { rust: .3 }).cyl([.48, .88, .78], [.48, .88, .815], .6, .6, 30); g.solid = false; g.set(STEEL, [1.2, 1.2, 1.15], { rust: .5 }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; g.push().move(.48, .88, .83).rotZ(a); g.push().move(.31, 0, 0).rotX(.5); g.box(0, 0, 0, .46, .19, .012, .004); g.pop(); g.pop() } g.cyl([.48, .88, .82], [.48, .88, .88], .09, .07, 16)
    g.set(STEEL, [.8, .8, .8], { rust: .7 }); for (const R of g.low ? [.22, .42, .61] : [.15, .27, .38, .5, .61]) { const p = []; for (let i = 0; i <= 26; i++) p.push([.48 + Math.cos(i * .2417) * R, .88 + Math.sin(i * .2417) * R, .92]); g.tube(p, R > .6 ? .018 : .007, R > .6 ? 7 : 4) } for (let i = 0; i < 4; i++) { const a = i * .785; g.cyl([.48 + Math.cos(a) * .61, .88 + Math.sin(a) * .61, .92], [.48 - Math.cos(a) * .61, .88 - Math.sin(a) * .61, .92], .008, .008, 5) } g.solid = true
    g.set(PANEL, [.75, .8, .8], { rust: .6 }).slab(.1, 1.62, .18, .86, c.H, .66, .02); g.set(STEEL, DARK, { rust: .7 }); for (let y = 2; y < c.H; y += .7) g.slab(.06, y, .14, .9, y + .05, .7, .008)
  },
  water(c, col) { // a pump: two pressure vessels and a sight glass with something still in it
    const { g, r } = c; for (const x of [.05, .9]) { g.set(PANEL, col, { rust: .7 }).lathe(x, .16, .5, [[.2, 0], [.34, .05], [.36, .14], [.36, 1.12], [.33, 1.24], [.22, 1.33], [0, 1.37]], 24); g.set(STEEL, [1, .95, .9], { rust: .8 }); for (const y of [.42, 1.1]) g.cyl([x, y, .5], [x, y + .05, .5], .375, .375, 24); pipe(c, [[x, 1.5, .5], [x, 1.85, .45], [.47, 1.85, .4]], .05, COPPER) }
    pipe(c, [[.47, 1.85, .4], [.47, c.H, .3]], .07); const y = r.r(.35, .75); g.solid = false; g.set(GLOW, [.05, .3, .5], { ex: 1, rust: 0, grow: 0 }).cyl([.47, .5, .84], [.47, .5 + y, .84], .032, .032, 12); g.set(GLOW, [.02, .035, .045], { ex: 1, rust: 0, grow: 0 }).cyl([.47, .5 + y, .84], [.47, 1.38, .84], .032, .032, 12); g.set(STEEL, [2.2, 1.6, .8], { rust: .2 }); for (const q of [.44, 1.36]) g.cyl([.47, q, .84], [.47, q + .07, .84], .05, .05, 12).cyl([.47, q + .035, .84], [.47, q + .035, .5], .02, .02, 8); for (const s of [-1, 1]) g.cyl([.47 + s * .045, .5, .87], [.47 + s * .045, 1.38, .87], .006, .006, 5); g.solid = true
  },
  heat(c, col) { // an exchanger: a block of fins with a red heart
    const { g } = c; g.set(STEEL, DARK, { rust: .7 }).slab(-.28, .16, .12, 1.25, .34, .9, .02).slab(-.28, 1.36, .12, 1.25, 1.5, .9, .02); g.set(GLOW, [1.1, .24, .04], { ex: 1, rust: 0, grow: 0 }).slab(-.2, .36, .42, 1.17, 1.34, .6, .01)
    g.set(PANEL, col, { rust: .8 }); const n = g.low ? 13 : 19; for (let i = 0; i < n; i++) { const x = -.25 + i * 1.46 / (n - 1); g.slab(x, .34, .14, x + .022, 1.36, .88, .004) } g.set(STEEL, [3, 1.4, .7], { rust: .2 }); for (const y of [.55, .85, 1.15]) g.cyl([-.27, y, .8], [1.24, y, .8], .022, .022, 9)
    c.lamp([.5, .85, 1.15], [.9, .26, .06], 1, 3.4); pipe(c, [[.1, 1.5, .5], [.1, c.H, .4]], .09); pipe(c, [[.85, 1.5, .5], [.85, 1.95, .5], [1.3, 1.95, .3], [1.3, c.H, .3]], .06, COPPER)
  }
}
// A towel on a hook at (x, y, z): pinched where it hangs, falling open in a few soft folds. s: which way it faces
export function towel(g, x, y, z, s, q, tint, L = q.r(.62, .86)) {
  const ph = q.r(0, 6), n = q.r(2.3, 3.3), wide = q.r(.26, .36), lean = q.r(-.03, .03); g.set(FABRIC, tint, { rust: .15, grow: .4 })
  const F = (u, v) => { const o = v ** .6, a = u * (n + 1.4) * 6.283 + ph, k = .012 + .03 * v ** .5, e = Math.abs(u - .5) * 2; return [x + (u - .5) * (.045 + (wide - .08) * o) + lean * v + Math.cos(a) * k * .5, y - v * L * (1 - .1 * e * e + .03 * Math.sin(a * .5)), z + s * (.02 + .02 * o) + Math.sin(a) * k] }
  g.sheet(36, 9, F, 1).sheet(36, 9, (u, v) => { const p = F(1 - u, v); return [p[0], p[1], p[2] - .002] }, 1)
}
// A curtain on a rod from x0 to x1: rings, even pleats at the top that loosen on the way down; 'torn' has lost some of its rings at one end
export function drape(g, x0, x1, top, low, z, q, tint, torn, n = Math.max(4, Math.round(5 + (x1 - x0) * 5))) {
  const ph = q.r(0, 6), W = x1 - x0, amp = Math.min(.05, .16 / W * .16 + .018), sag = u => torn ? Math.max(0, u - .55) ** 2 * 1.5 : 0
  g.set(FABRIC, tint, { rust: .25, grow: .35 }); const F = (u, v) => { const a = u * n * 6.283 + ph + Math.sin(u * 5 + ph) * v * 1.3, k = amp * (.55 + v * .75); return [x0 + W * (u + Math.sin(a * .5 + 1) * .01 * v) + Math.cos(a) * k * .35, top - .03 - sag(u) - (top - low - .03) * v * (1 - .012 * Math.sin(a + 1)) + sag(u) * v * .8, z + Math.sin(a) * k + v * v * .02 * Math.sin(u * 7 + ph)] }; const N = Math.min(72, n * 8); g.sheet(N, 10, F, W).sheet(N, 10, (u, v) => { const p = F(1 - u, v); return [p[0], p[1], p[2] - .002] }, W) // both sides of it
  g.set(STEEL, [1.4, 1.4, 1.35], { rust: .3 }); for (let i = 0; i <= n; i++) { const x = x0 + W * i / n; if (torn && i / n > .6 && i < n) continue; g.tube(Array.from({ length: 9 }, (_, k) => [x, top + .006 + Math.cos(k * .7854) * .022, z + Math.sin(k * .7854) * .022]), .0028, 4) }
}
export const PROPS = {
  terminal(c) { // desk with CRT computer
    const { g, r } = c, on = r.chance(.6); g.collide = true
    g.set(c.timber ? M.TIMBER : PANEL, c.timber || c.tint2, { grow: .24 }).slab(-.8, .7, .05, .8, .75, .75, .012); g.slab(-.78, 0, .08, -.42, .7, .7, .012); g.collide = false
    g.set(STEEL, DARK, { grow: .2 }).slab(.74, 0, .1, .78, .7, .14).slab(.74, 0, .64, .78, .7, .68)
    for (let i = 0; i < 3; i++) { g.set(PANEL, c.tint2, { rust: .7 }).slab(-.76, .06 + i * .21, .69, -.44, .25 + i * .21, .715, .008); g.set(STEEL).slab(-.65, .16 + i * .21, .715, -.55, .175 + i * .21, .735, .004) }
    g.hit(0, .4, .4, 1.6, .8, .7)
    const sys = sysOf(c.type, c.seed, (c.nth || 0) + 1); screen(c, .1, 1.02, .5, .42, .32, on, -.08, picture(sys))
    keys(c, .1, .75, .66, .46, .15); clutter(c, -.5, .75, .4, .4, .4, 3); clutter(c, .6, .75, .4, .25, .4, 2)
    cable(c, [.1, .8, .2], [.5, .05, .08], .1); cable(c, [.0, .8, .2], [-.3, .02, .06], .1)
    c.use('terminal', [.1, 1, .55], { sid: r.i(0, 1e6), sys: sys.sys, hue: sys.hue, dark: on ? 0 : 1, pic: picture(sys) })
    c.surf([-.55, .76, .45])
    PROPS.chair(c, r.r(-.2, .4), r.r(.95, 1.3))
  },
  chair(c, x = 0, z = 1) {
    const { g, r } = c; if (Math.min(c.W, c.D) <= 4) z = Math.min(z, .92); g.push().move(x, 0, z).rotY(r.r(-1.2, 1.2) + 3.14); const down = r.chance(.25), foot = () => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.cyl([0, .07, 0], [Math.cos(a) * .27, .03, Math.sin(a) * .27], .018, .014, 6) } }, top = () => {
    g.set(STEEL, DARK, { rust: .7, grow: .2 }).cyl([0, .06, 0], [0, .44, 0], .025); g.set(FABRIC, [.5, .42, .36], { grow: .24 }).box(0, .48, 0, .46, .09, .45, .035); g.box(0, .82, .21, .42, .5, .07, .03); g.set(STEEL, DARK, { grow: .2 }).box(0, .6, .24, .06, .35, .02) }
    g.set(STEEL, DARK, { rust: .7, grow: .2 }); if (down) { c.part([0, .25, 0], 'tip', () => { g.push().move(0, .25, 0).rotX(1.5); foot(); top(); g.pop() }, { ax: [1, 0, 0], to: -1.5, mv: [0, -.25, 0], name: 'chair' }); g.move(0, .25, 0).rotX(1.5) } else { foot(); c.part([0, 0, 0], 'spin', top, { at: [0, .6, .1], name: 'chair' }) }
    g.hit(0, .4, 0, .35, .8, .35); g.pop()
  },
  console(c) { // sloped control desk with a bank of screens
    const { g, r } = c, W = 2.9; g.collide = true
    g.set(PANEL, c.tint2, { rust: .55 }).slab(-W / 2, 0, .02, W / 2, .72, .62, .02); g.collide = false
    g.push().move(0, .74, .62).rotX(.38); g.slab(-W / 2, 0, -.62, W / 2, .05, .06, .012)
    for (let i = 0; i < 7; i++) {
      const x = -W / 2 + .25 + i * .4, k = r.i(0, 4)
      g.set(STEEL, [1.1, 1.1, 1.1], { rust: .3 }).slab(x - .17, .05, -.5, x + .17, .058, -.05, .003)
      if (k < 2) for (let j = 0; j < 12; j++) { const bx = x - .12 + (j % 4) * .08, bz = -.42 + (j / 4 | 0) * .13, on = r.chance(.25); g.set(on ? LAMP : CERAMIC, on ? r.pick([[1, .5, .1], [.3, 1, .3], [1, .15, .1]]) : r.pick([[.5, .5, .45], [.45, .12, .1], [.6, .5, .2]]), { rust: 0, ex: on ? r.pick([1, r.i(2, 250)]) : 0 }); g.box(bx, .068, bz, .05, .024, .05, .008) }
      else if (k === 2) { gaugeFlat(c, x, .058, -.35); gaugeFlat(c, x, .058, -.17) } else if (k === 3) for (let j = 0; j < 4; j++) { g.set(STEEL, DARK).cyl([x - .12 + j * .08, .05, -.25], [x - .12 + j * .08 + .01, .13, -.25 + r.r(-.05, .05)], .007, .007, 6); g.set(CERAMIC, RED, { rust: 0 }).blob(x - .11 + j * .08, .135, -.25, .015, .015, .015, 6, 0) }
      else keys(c, x, .055, -.28, .3, .3, 5)
    }
    g.pop()
    g.set(PANEL, c.tint2, { rust: .55 }).slab(-W / 2, .9, .02, W / 2, 1.95, .3, .02)
    for (let i = 0; i < 4; i++) screen(c, -W / 2 + .42 + i * .69, 1.42 + r.r(-.02, .02), .34, .5, .4, r.chance(.4), r.chance(.15) ? r.r(-.1, .2) : 0)
    lights(c, -1.3, 1.83, .3, 26, 2, .1, .035)
    if (r.chance(.7)) c.use('terminal', [0, 1.3, .5], { sid: r.i(0, 1e6), ctl: 1, sys: 'ship', hue: 'green' })
    g.hit(0, .45, .36, W, .9, .72); dangling(c, [r.r(-1, 1), .95, .33], .6, 4); PROPS.chair(c, r.r(-.6, .6), 1.35)
  },
  rack(c) { // server / equipment racks
    const { g, r } = c
    for (let k = -1; k <= 1; k++) {
      const x = k * .78; g.collide = true; g.set(STEEL, DARK, { ao: .5 }).slab(x - .36, 0, .05, x + .36, 2.1, .6, .01); g.collide = false
      for (const s of [-.36, .33]) g.set(PANEL, c.tint2).slab(x + s, 0, .6, x + s + .03, 2.1, .66, .006)
      let y = .08; while (y < 1.95) {
        const h = r.pick([.09, .13, .18, .27]); if (!r.chance(.18)) {
          g.set(PANEL, r.pick([DARK, [.5, .5, .5], c.tint2]), { rust: .4 }).slab(x - .32, y, .6, x + .32, y + h - .012, .64 + (r.chance(.1) ? .12 : 0), .006)
          if (r.chance(.7)) lights(c, x - .28, y + h * .4, .64, r.i(4, 12), 1, .03, .03)
          g.set(STEEL).slab(x + .2, y + .02, .64, x + .28, y + h - .04, .66, .004)
        } else dangling(c, [x + r.r(-.2, .2), y + h, .6], .4, 3)
        y += h
      }
      for (let j = 0; j < 4; j++) cable(c, [x + r.r(-.3, .3), r.r(.5, 1.9), .65], [x + r.r(-.3, .3), r.r(.2, 1.6), .65], r.r(.05, .4), .008, r.pick([[1, 1, 1], [1, 2, 4.5], [5, 1, .8], [4, 3.4, .8]]))
      cable(c, [x, 2.1, .3], [x + r.r(-.3, .3), c.H, .2], -.1, .025)
    }
  },
  shelf(c) {
    const { g, r } = c, W = 2.6; g.set(PANEL, c.tint2, { rust: .8 })
    for (const x of [-W / 2, 0, W / 2]) for (const z of [.08, .55]) g.set(STEEL, [.9, .8, .7], { rust: .85 }).slab(x - .02, 0, z - .02, x + .02, 2.05, z + .02, .003)
    for (const y of [.15, .75, 1.35, 1.95]) {
      const sag = r.chance(.12) ? r.r(-.12, .12) : 0
      g.push().rotZ(sag * .5); g.set(STEEL, [1, .95, .85], { rust: .8 }).slab(-W / 2, y, .06, W / 2, y + .03, .57, .004)
      let x = -W / 2 + .2; while (x < W / 2 - .2) { const w = r.r(.2, .5); if (r.chance(.6)) crate(c, x + w / 2, y + .03, .32, w, r.r(.15, .42), .4); else { clutter(c, x + w / 2, y + .03, .32, w * .8, .3, 2); if (r.chance(.4)) c.surf([x + w / 2, y + .05, .42]) } x += w + .06 }
      g.pop()
    }
    g.hit(0, 1, .32, W, 2, .5)
  },
  crates(c) {
    const { g, r } = c; let x = -1.2
    while (x < 1.2) {
      const w = r.r(.6, 1), d = r.r(.6, .9); let y = 0
      for (let k = r.i(1, 3); k--;) { const h = r.r(.45, .7); g.push().move(x + w / 2, 0, .1 + d / 2).rotY(r.r(-.12, .12)); const i0 = g.ni, kind = crate(c, 0, y, 0, w * .95, h, d); g.hit(0, y + h / 2, 0, w, h, d); if (!k && kind === 'wood') c.crates?.push({ r: [i0, g.ni], p: g.pt([0, y, 0]), s: [w, h, d], hit: g.colliders.length - 6 }); g.pop(); y += h }
      if (r.chance(.5)) c.surf([x + w / 2, y + .02, .1 + d / 2]); x += w + r.r(.05, .4)
    }
  },
  lockers(c) {
    const { g, r } = c
    for (let i = 0; i < 6; i++) {
      const x = -1.35 + i * .45, open = r.chance(.3); g.set(STEEL, DARK, { ao: .35, rust: .8 }).slab(x, 0, .04, x + .44, 2, .1, .004)
      g.set(PANEL, c.tint2, { rust: .8 }).slab(x, 0, .04, x + .02, 2, .5, .004).slab(x + .42, 0, .04, x + .44, 2, .5, .004).slab(x, 1.98, .04, x + .44, 2, .5, .004).slab(x, 0, .04, x + .44, .08, .5, .004)
      const a = open ? r.r(.5, 2) : 0, q = new Rng(hash(c.seed, 208, ...g.pt([x, 0, 0]).map(v => Math.round(v * 20)))), jam = !open && q.chance(.12), id = c.part([x + .02, .08, .5], 'door', () => { g.push().move(x + .02, .08, .5); if (open) g.rotY(-a); g.slab(0, 0, 0, .4, 1.9, .02, .005)
      g.set(STEEL, DARK, { ao: .3 }); for (let k = 0; k < 5; k++) g.slab(.1, 1.5 + k * .045, .018, .3, 1.515 + k * .045, .026, .002)
      g.set(STEEL).slab(.33, .9, .02, .36, 1.05, .05, .006); if (jam) g.set(STEEL, [.7, .5, .35], { rust: 1 }).slab(.335, 1.07, .018, .385, 1.11, .034, .003); g.pop() }, { to: open ? a : -1.75, open, jam, at: [x + .24, 1.05, .52], name: 'locker' })
      if (!open) { const k = q.f(), was = [g.solid, g.rng]; g.solid = false; g.rng = q; g.set(PANEL, c.tint2, { rust: .7 }).slab(x + .02, 1.62, .1, x + .42, 1.635, .46, .002); if (k < .5) g.set(FABRIC, q.pick([[.5, .3, .2], [.35, .45, .5], [.6, .5, .3], [.24, .28, .26]]), { rust: 0 }).box(x + .22, 1.08, .22, .3, .92, .1, .05); if (k > .3 && k < .8) g.set(RUBBER, [1.5, 1.2, .9], { rust: 0 }).slab(x + .07, .08, .16, x + .19, .3, .4, .03).slab(x + .24, .08, .18, x + .36, .3, .42, .03); if (k > .6) g.set(M.PAPER, [1, .92, .78], { rust: 0, ex: q.i(8, 15) }).slab(x + .1, .95, .101, x + .34, 1.27, .104, 0); if (k > .9) bones(g.push().move(x + .22, 1.637, .28), q, false), g.pop(); [g.solid, g.rng] = was; c.stash([x + .22, .32, .3], id, jam) }
      if (open) { g.set(FABRIC, r.pick([[.5, .3, .2], [.35, .45, .5], [.6, .5, .3]])).box(x + .22, 1.1, .2, .3, .9, .1, .05); if (r.chance(.6)) c.surf([x + .22, .12, .3]) }
    }
    g.hit(0, 1, .25, 2.7, 2, .5)
  },
  bunk(c) {
    const { g, r } = c, usable = r.chance(.75)
    const wool = r.pick([[.35, .3, .26], [.3, .36, .4], [.5, .25, .18], [.28, .34, .27]]); g.solid = false; for (const y of [.35, 1.45]) { // a steel tray with a rolled edge, and what is left of the bed
      g.set(PANEL, c.tint2).slab(-1.05, y - .1, .03, 1.05, y - .055, 1, .012); for (const z of [.03, .97]) g.slab(-1.05, y - .1, z, 1.05, y + .012, z + .03, .01); bedding(g, r, -1, 1, y - .05, .165, .075, .95, { state: usable ? undefined : r.pick(['bare', 'slept']), drop: r.r(.1, .24), colour: wool })
    } g.solid = true
    for (const x of [-1.05, 1.05]) for (const z of [.05, .98]) g.set(STEEL, [.9, .85, .8], { rust: .8 }).cyl([x, 0, z], [x, 2.05, z], .022, .022, 8)
    g.hit(0, .25, .5, 2.1, .5, 1); g.hit(0, 1.5, .5, 2.1, .3, 1)
    if (usable) c.use('bed', [0, .55, .6]); if (r.chance(.4)) c.surf([.7, .51, .6])
    g.set(PAPER, [1, .9, .7], { ex: 1 }).slab(.2, 1, .02, .42, 1.3, .025, .001)
  },
  medbed(c) {
    const { g, r } = c; g.push().move(0, 0, 1.1)
    g.set(PANEL, BONE, { rust: .35 }).slab(-.35, 0, -.5, .35, .5, .5, .05); g.slab(-.42, .5, -.95, .42, .62, .95, .05); g.set(CERAMIC, [.62, .82, .76], { rust: 0, grow: .12, ex: 4 }).push().move(0, .615, 0); cushion(g, r, .74, .09, 1.82, { sag: .02, crown: .008, nu: 12, nv: 16, split: .2 }); g.pop()
    g.push().move(0, .7, -.65).rotX(-.5); g.box(0, .05, 0, .7, .1, .5, .04); g.solid = false; g.set(FABRIC, [1, .97, .9], { grow: .25 }); pillow(g, r, 0, .095, 0, r.r(-.2, .2), .5, .34, .1); g.pop(); g.push().move(0, 0, 0).rotY(-Math.PI / 2); blanket(g, r, () => .7, r.r(-.3, .1), .88, -.37, .37, { drop: .24, heap: r.chance(.4) ? .8 : 0, colour: r.pick([[.8, .78, .7], [.55, .72, .68], [.62, .68, .76]]) }); g.pop(); g.solid = true; g.hit(0, .4, 0, .85, .8, 1.9)
    g.set(STEEL, [1.2, 1.2, 1.2], { rust: .4 }).cyl([-.7, 0, -.7], [-.7, 1.9, -.7], .015, .015, 8); g.set(GLOW, [.16, .1, .03]).blob(-.7, 1.65, -.64, .07, .13, .03, 8, .05); cable(c, [-.7, 1.5, -.64], [-.3, .75, -.2], .25, .004, [9, 8, 6])
    g.pop()
    // articulated lamp arm
    g.solid = false; g.set(PANEL, BONE, { rust: .4 }).cyl([.7, c.H, .5], [.7, 2.2, .5], .04); g.cyl([.7, 2.2, .5], [.2, 2, 1.1], .03); g.lathe(.2, 1.86, 1.1, [[.25, 0], [.27, .02], [.2, .12], [.05, .16], [0, .16]], 20)
    const s = c.lampState(); g.set(LAMP, s ? [1, .95, .8] : [.1, .1, .1], { ex: s }).cyl([.2, 1.862, 1.1], [.2, 1.858, 1.1], .22, .2, 20); if (s) c.lamp([.2, 1.72, 1.1], [1, .95, .85], s, 6); g.solid = true
    screen(c, -1.1, 1.5, .4, .34, .26, r.chance(.5)); if (r.chance(.6)) c.surf([-.1, .73, 1.4])
  },
  toolchest(c) { // steel drawers on a plinth, a wooden top with a vice, what is used most on hooks above
    const { g, r } = c, t = r.pick([[.6, .12, .08], [.16, .32, .42], [.85, .6, .12], [.3, .36, .3]]), V = { rust: .7 }; g.set(STEEL, DARK, V).slab(-1.2, 0, .05, 1.2, .1, .55, .01); g.set(PANEL, t, V).slab(-1.24, .1, .03, 1.24, .88, .55, .012); g.set(M.TIMBER, [1.05, .8, .55], { rust: 0, grow: .1 }).slab(-1.3, .88, .02, 1.3, .94, .64, .01); g.hit(0, .47, .32, 2.56, .94, .6); const was = g.solid; g.solid = false
    for (let i = 0; i < 3; i++) for (let j = 0, y = .13; j < (i === 1 ? 5 : 4); j++) { const h = i === 1 ? .142 : [.1, .14, .2, .275][3 - j], x = -.8 + i * .8, id = c.part([x, y + h / 2, .55], 'slide', () => { g.set(PANEL, t.map(v => v * .88), V).slab(x - .37, y, .55, x + .37, y + h - .008, .572, .004); g.set(STEEL, [1.3, 1.3, 1.3], { rust: .4 }).slab(x - .3, y + h - .035, .572, x + .3, y + h - .022, .592, .003); g.set(STEEL, DARK, V).slab(x - .35, y + .01, .2, x + .35, y + .016, .55, 0) }, { mv: [0, 0, r.r(.2, .32)], open: r.chance(.08) ? 1 : 0, at: [x, y + h / 2, .58], name: 'drawer' }); if (j === 2) c.stash([x, y + .02, .45], id); y += h }
    g.push().move(.98, .94, .46); g.set(STEEL, [.5, .62, .7], V).slab(-.07, 0, -.09, .07, .05, .09, .01).slab(-.055, .05, -.05, .055, .15, 0, .008).slab(-.055, .05, .035, .055, .15, .075, .008).cyl([0, .08, .07], [0, .08, .2], .012, .012, 8).cyl([-.08, .08, .19], [.08, .08, .19], .006, .006, 6); g.pop()
    g.set(PANEL, [.62, .64, .58], V).slab(-1.2, 1.18, .02, 1.2, 1.98, .04, .004); for (let i = 0; i < 15; i++) { const x = -1.08 + i * .155, k = i % 5, y = 1.86; if (r.chance(.22)) { g.set(STEEL, DARK, V).cyl([x, y, .04], [x, y, .07], .004, .004, 5); continue } g.set(STEEL, [1.15, 1.15, 1.18], { rust: .45 }); if (k === 0) { const l = r.r(.2, .42); g.slab(x - .011, y - l, .05, x + .011, y, .058, .003).cyl([x, y, .05], [x, y, .06], .024, .024, 10).cyl([x, y - l, .05], [x, y - l, .06], .022, .022, 10) } else if (k === 1) { g.slab(x - .055, y - .03, .045, x + .055, y + .015, .085, .006); g.set(M.TIMBER, [1.3, .95, .6], { rust: 0, grow: .1 }).cyl([x, y - .32, .065], [x, y - .03, .065], .014, .011, 8) } else if (k === 2) { g.cyl([x, y - .22, .055], [x, y - .08, .055], .004, .004, 6); g.set(CERAMIC, r.pick([[.8, .15, .1], [.9, .65, .1], [.15, .3, .5]]), { rust: 0, ex: 2 }).cyl([x, y - .08, .055], [x, y + .02, .055], .014, .016, 10) } else if (k === 3) { for (const s of [-1, 1]) g.tube(curve([[x + s * .012, y, .055], [x + s * .004, y - .06, .055], [x + s * .035, y - .13, .055], [x + s * .026, y - .22, .055]], 8), .007, 6) } else { g.slab(x - .05, y - .3, .05, x + .05, y - .06, .053, .001); g.set(M.TIMBER, [1.1, .7, .4], { rust: 0, grow: .1 }).slab(x - .045, y - .06, .045, x + .045, y + .03, .062, .008) } }
    clutter(c, -.2, .94, .36, 1.7, .35, 6); g.solid = was; c.surf([r.r(-.9, .6), .95, .4])
  },
  cabinet(c) {
    const { g, r } = c; g.hit(0, .425, .285, 2.4, .85, .53); { const was = [g.solid, g.rng]; for (let i = 0; i < 9; i++) g.rng.f() // what the old, closed front took: the rest of the room must not change
      g.rng = new Rng(hash(c.seed, 243)); g.solid = false; g.set(PANEL, c.tint2, { rust: .4, grow: .26 }).slab(-1.2, 0, .02, 1.2, .1, .53, .006).slab(-1.2, .1, .02, 1.2, .85, .05, .004).slab(-1.2, .815, .02, 1.2, .85, .55, .006); for (let i = 0; i < 5; i++) { const x = i ? i === 4 ? 1.19 : -.6 + (i - 1) * .6 : -1.19; g.slab(x - .012, .09, .04, x + .012, .83, .548, .004) } g.set(PANEL, c.tint2.map(v => v * .8), { rust: .5, grow: .1 }).slab(-1.18, .46, .05, 1.18, .474, .46, .002)
      g.solid = true; g.slab(-1.15, .02, .06, 1.15, .08, .5, 0); [g.solid, g.rng] = was }
    g.set(CERAMIC, [.6, .62, .6], { rust: .2, grow: .16, ex: 4 }).slab(-1.22, .85, .02, 1.22, .89, .58, .01)
    for (let i = 0; i < 4; i++) { // hung in pairs, so two open away from each other
      const x0 = -1.18 + i * .6, L = i % 2 === 0, hx = L ? x0 : x0 + .56, q = new Rng(hash(c.seed, 241, i, ...g.pt([x0, 0, 0]).map(v => Math.round(v * 20)))), open = q.chance(.12), a = (open ? q.r(.3, 1.5) : 0) * (L ? -1 : 1), jam = !open && q.chance(.07), was = [g.solid, g.rng]; g.solid = false; g.rng = q
      const id = c.part([hx, .1, .555], 'door', () => { g.push().move(hx, .1, .555); if (open) g.rotY(a); const b = L ? 0 : -.56, k = L ? .43 : -.53; g.set(PANEL, c.tint2, { rust: .6, grow: .26 }).slab(b, 0, 0, b + .56, .71, .02, .006); g.set(STEEL).slab(k, .6, .02, k + .1, .615, .045, .004); g.pop() }, { to: open ? -a : L ? -1.7 : 1.7, open, jam, at: [x0 + .28, .47, .58], name: 'cupboard' })
      for (const y of [.1, .474]) for (let j = 0; j < 3; j++) { const x = x0 + .11 + j * .17, k = q.f(); if (k < .3) g.set(STEEL, q.pick([[1.2, 1.2, 1.18], [1.8, 1, .55], [.4, .4, .42]]), { rust: .4, grow: 0 }).lathe(x, y, .3, [[0, 0], [.075, 0], [.08, .01], [.08, q.r(.07, .15)], [.074, .1], [.07, .012], [0, .01]], 14); else if (k < .5) { g.set(CERAMIC, q.pick([[.95, .93, .86], [.5, .62, .7], [.85, .7, .45]]), { rust: .05, grow: 0 }); for (let m = q.i(2, 7), n = 0; n < m; n++) g.lathe(x, y + n * .012, .3, [[0, 0], [.045, 0], [.082, .014], [.08, .018], [.04, .006], [0, .006]], 14) } else if (k < .68) g.set(STEEL, q.pick([[.9, .3, .2], [.3, .55, .4], [.9, .75, .35]]), { rust: .5, grow: 0 }).cyl([x, y, .28], [x, y + .11, .28], .038, .038, 14) }
      ;[g.solid, g.rng] = was; if (!open) c.stash([x0 + .3, .48, .42], id, jam) }
    g.set(PANEL, c.tint2, { rust: .5, grow: .26 }).slab(-1.2, 1.5, .02, 1.2, 2.2, .06, .006).slab(-1.2, 1.5, .02, 1.2, 1.52, .335, .004).slab(-1.2, 2.18, .02, 1.2, 2.2, .335, .004).slab(-1.18, 1.845, .05, 1.18, 1.857, .3, .002); for (let i = 0; i < 5; i++) g.slab(-1.2 + i * .595, 1.5, .02, -1.18 + i * .595, 2.2, .335, .003)
    for (let i = 0; i < 4; i++) { const X = -1.18 + i * .6, open = r.chance(.3), a = open ? r.r(.4, 1.8) : 0; g.set(PANEL, c.tint2, { rust: .5, grow: .26 }); const id = c.part([X, 1.52, .34], 'door', () => { g.push().move(X, 1.52, .34); if (open) g.rotY(-a); g.slab(0, 0, 0, .57, .66, .02, .006); g.set(STEEL).slab(.5, .04, .02, .52, .16, .035, .004); g.pop() }, { to: open ? a : -1.75, open, at: [X + .28, 1.82, .36], name: 'cupboard' }), q = new Rng(hash(c.seed, 209, i, ...g.pt([X, 0, 0]).map(v => Math.round(v * 20)))), was = g.solid; g.solid = false; for (let j = 0; j < 4; j++) { const x = X + .09 + j * .125, y = j & 1 ? 1.857 : 1.52, h = q.r(.08, .19), R = q.r(.025, .045), t = q.pick([[.9, .88, .8], [.35, .5, .45], [.75, .4, .22], [.3, .35, .5]]); if (q.chance(.75)) g.set(CERAMIC, t, { rust: .1, grow: .3 }).lathe(x, y, .2, [[0, 0], [R, 0], [R, h * .7], [R * .5, h * .85], [R * .5, h], [0, h]], 12) } g.solid = was; c.stash([X + .3, 1.525, .23], id) }
    clutter(c, 0, .89, .3, 2.2, .4, 8); c.surf([r.r(-.9, .9), .9, .35]); if (r.chance(.5)) c.surf([r.r(-.9, .9), .9, .35])
  },
  galley(c) {
    const { g, r } = c; PROPS.cabinet(c)
    g.set(STEEL, [1.2, 1.2, 1.2], { rust: .5, grow: .15 }).slab(-.5, .89, .1, .1, .95, .5, .01); for (const x of [-.35, -.05]) g.set(LAMP, [.25, .05, .02], { ex: 0 }).cyl([x, .95, .3], [x, .965, .3], .1, .1, 20)
    c.use('stove', [-.2, 1, .3])
    g.set(STEEL, [1.1, 1.1, 1.1], { rust: .8 }).lathe(-.35, .97, .3, [[0, 0], [.09, 0], [.1, .01], [.1, .09], [.095, .09], [.09, .015], [0, .012]], 18)
  },
  water(c) { // water reclaimer tap
    const { g, r } = c; g.collide = true; g.set(PANEL, TEAL, { rust: .6 }).slab(-.35, 0, .02, .35, 1.7, .5, .03); g.collide = false
    g.set(STEEL, DARK, { ao: .4 }).slab(-.22, .8, .45, .22, 1.2, .51, .01); g.set(STEEL, [1.4, 1.4, 1.3], { rust: .3 }).tube(curve([[0, 1.15, .5], [0, 1.18, .6], [0, 1.08, .62]], 6), .018, 8)
    g.slab(-.2, .74, .45, .2, .78, .72, .008); gauge(c, -.15, 1.42, .52); lights(c, .05, 1.4, .5, 4, 2, .05, .05); c.use('water', [0, 1.1, .6])
    pipe(c, [[.25, 1.7, .25], [.25, c.H - .3, .25], [1.4, c.H - .3, .25]], .035, COPPER); pipe(c, [[-.25, 1.7, .25], [-.25, c.H, .25]], .05)
  },
  toilet(c) { // two cubicles, their doors left standing open. Now and then one is locked, and stays so
    const { g, r } = c, W4 = { rust: .2, grow: .2, ex: 4 }, Q = 1.34; for (const i of [-1, 1]) { const x = i * .72, up = r.chance(.45)
      g.set(CERAMIC, BONE, W4).lathe(x, 0, .42, [[.14, 0], [.13, .03], [.11, .12], [.125, .24], [.18, .34], [.2, .385], [.2, .4], [.155, .4], [.13, .33], [.06, .24], [0, .23]], 24).slab(x - .11, .02, .1, x + .11, .36, .36, .03).slab(x - .2, .4, .04, x + .2, .78, .21, .035).slab(x - .21, .775, .03, x + .21, .805, .22, .01); g.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).cyl([x, .805, .13], [x, .815, .13], .022, .022, 14); c.part([x, .6, .3], 'flush'); g.hit(x, .3, .35, .42, .6, .6)
      const S = { rust: 0, grow: .1, ex: 4 }, was = g.solid; g.solid = false; g.set(CERAMIC, [.9, .88, .8], S); g.tube(Array.from({ length: 27 }, (_, k) => { const a = -1.95 + k * .15; return [x + Math.sin(a + 3.1416 + 1.57 * 0) * .165, .412, .43 - Math.cos(a + 3.1416) * -.185] }), .021, 8, true); g.set(CERAMIC, [.12, .16, .15], { ...S, ex: 2 }).cyl([x, .27, .42], [x, .272, .42], .09, .09, 18)
      g.push().move(x, .425, .235).rotX(up ? -1.67 : -.0); g.set(CERAMIC, [.93, .91, .84], S); g.sheet(18, 5, (u, v) => { const a = u * 6.28319, k = v; return [Math.sin(a) * .185 * k, .012 + .012 * (1 - k * k), .195 + Math.cos(a) * .205 * k] }); g.sheet(18, 5, (u, v) => { const a = -u * 6.28319; return [Math.sin(a) * .185 * v, .004, .195 + Math.cos(a) * .205 * v] }); g.pop(); g.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 }); for (const s of [-.07, .07]) g.cyl([x + s - .018, .425, .23], [x + s + .018, .425, .23], .011, .011, 8)
      pipe(c, [[x + .25, .2, .06], [x + .25, .52, .06], [x + .17, .52, .06]], .011, [1.5, 1.5, 1.5]); rose(g, x + .25, .2, .05, .03); g.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).tube(curve([[x + i * -.3 + i * .92, .9, .72], [x + i * .56, .9, .72], [x + i * .56, .9, .6]], 6), .008, 6); if (r.chance(.8)) { g.set(PAPER, [1, .98, .92], { rust: 0, grow: .1, ex: 2 }).cyl([x + i * .57, .87, .6], [x + i * .57, .87, .71], .045, .045, 18); g.slab(x + i * .57 - .046, .72, .605, x + i * .57 - .043, .87, .705, 0) } g.solid = was }
    const V = { rust: .75 }, shut = r.chance(.3) ? r.pick([-1, 1]) : 0; g.set(PANEL, c.tint2, V); for (const x of [-1.42, 0, 1.42]) { g.slab(x - .016, .14, .02, x + .016, 2, Q, .004); g.hit(x, 1, Q / 2, .05, 2, Q) } for (const i of [-1, 1]) for (const [a, b] of [[0, .36], [1.06, 1.42]]) { g.slab(Math.min(i * a, i * b), .14, Q - .016, Math.max(i * a, i * b), 2, Q + .016, .004); g.hit(i * (a + b) / 2, 1, Q, b - a, 2, .05) }
    g.set(STEEL, [1.4, 1.4, 1.4], { rust: .4 }).slab(-1.44, 2, Q - .02, 1.44, 2.04, Q + .02, .004); for (const x of [-1.42, -1.06, -.36, 0, .36, 1.06, 1.42]) g.cyl([x, 0, Q - .01], [x, .14, Q - .01], .014, .014, 8).cyl([x, 0, Q - .01], [x, .012, Q - .01], .035, .03, 12)
    for (const i of [-1, 1]) { const no = shut === i, a = no ? 0 : r.r(.9, 1.5), h = i * 1.055; const D = () => { g.push().move(h, 0, Q).rotY(i * a); g.set(PANEL, c.tint2.map(v => v * .86), V).slab(Math.min(0, -i * .69), .16, -.012, Math.max(0, -i * .69), 1.98, .012, .004); g.set(STEEL, [1.4, 1.4, 1.4], { rust: .3 }); for (const z of [-1, 1]) g.cyl([-i * .62, 1.05, z * .012], [-i * .62, 1.05, z * .024], .03, .028, 16); g.set(CERAMIC, no ? [.75, .08, .06] : [.15, .5, .25], { rust: 0, grow: 0, ex: 2 }).cyl([-i * .62, 1.05, .024], [-i * .62, 1.05, .0255], .017, .017, 14); g.set(STEEL, [1.2, 1.2, 1.2], { rust: .4 }); for (const y of [.4, 1.7]) g.slab(Math.min(0, -i * .09), y - .03, .012, Math.max(0, -i * .09), y + .03, .018, .001); g.pop() }; c.part([h, 1, Q], 'door', D, { to: i * (no ? 1.4 : a), open: no ? 0 : 1, jam: no, at: [i * .7, 1.1, Q + .02], name: 'cubicle' }); if (no) g.hit(i * .71, 1, Q, .72, 2, .06) }
  },
  sink(c) {
    const { g, r } = c; g.set(CERAMIC, BONE, { rust: .2, grow: .18, ex: 4 }).slab(-.9, .78, .03, .9, .86, .5, .03); for (const x of [-.45, .45]) { g.set(CERAMIC, [.35, .33, .28], { grow: .9 }).cyl([x, .86, .27], [x, .863, .27], .17, .17, 20); g.set(STEEL, [1.5, 1.5, 1.5], { rust: .3 }).tube(curve([[x, .86, .08], [x, 1.02, .1], [x, 1.04, .2], [x, .98, .23]], 8), .013, 8); pipe(c, [[x, .78, .25], [x, .5, .25], [x, .5, -.04]], .022); rose(g, x, .5, .005, .05); c.part([x, .98, .23], 'tap') }
    g.hit(0, .5, .26, 1.8, .8, .5); g.set(CERAMIC, [.5, .5, .5], { rust: 0, grow: 0, ex: 6 }).slab(-.85, 1.15, .02, .85, 1.95, .035, .004); g.set(STEEL, [1.5, 1.5, 1.45], { rust: .5 }); for (const y of [1.14, 1.95]) g.slab(-.87, y - .012, .015, .87, y + .012, .045, .004); for (const x of [-.86, .86]) g.slab(x - .012, 1.14, .015, x + .012, 1.95, .045, .004); c.use('look', [0, 1.6, .05], { what: 'mirror', label: 'The mirror', f: [0, 0, 1], hw: .85 }); if (r.chance(.4)) c.surf([0, .88, .3])
  },
  tank(c) {
    const { g, r } = c
    for (const x of [-.75, .75]) {
      const R = r.r(.42, .55), h = Math.min(c.H - .7, 2.3); g.set(PANEL, r.pick([OLIVE, c.tint2, YEL, DARK]), { rust: .85 })
      g.lathe(x, .15, .65, [[R * .5, 0], [R * .85, .05], [R, .2], [R, .25], [R * 1.03, .26], [R * 1.03, .32], [R, .33], [R, h * .5 - .04], [R * 1.03, h * .5 - .03], [R * 1.03, h * .5 + .03], [R, h * .5 + .04], [R, h - .2], [R * .85, h - .06], [R * .4, h], [0, h]], 24); g.hit(x, 1, .65, R * 1.8, 2.2, R * 1.8)
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78; g.set(STEEL, DARK, { rust: .9 }).box(x + Math.cos(a) * R * .8, .1, .65 + Math.sin(a) * R * .8, .08, .2, .08) }
      pipe(c, [[x, h + .1, .65], [x, c.H - .25, .65], [x, c.H - .25, .05]], .06); valve(c, x, h * .62, .65 + R + .1); gauge(c, x + .16, h * .8, .65 + R + .02)
    }
  },
  pipes(c) { // dense wall of pipework
    const { g, r } = c; let x = -1.3; while (x < 1.3) { const R = r.pick([.03, .045, .07, .11]), y = r.r(.4, 1.6), j = r.chance(.5) ? r.r(.2, .6) : 0, z = .1 + R + r.r(0, .15); pipe(c, j && x + j < 1.35 ? [[x, 0, z], [x, y, z], [x + j, y, z], [x + j, c.H, z]] : [[x, 0, z], [x, c.H, z]], R, r.pick([DARK, DARK, COPPER, [.9, .5, .35], TEAL]), r.chance(.3) ? PANEL : STEEL); if (r.chance(.35)) valve(c, x, r.r(.9, 1.6), z + R + .1, r.r(.07, .14)); if (r.chance(.3)) gauge(c, x + .1, r.r(1.3, 1.8), z + R + .05); x += R * 2 + r.r(.06, .25) }
    g.hit(0, 1.2, .2, 2.7, 2.4, .35)
  },
  machine(c, kind) { // a life-support machine the player can service
    const { g, r } = c; kind = kind || r.pick(['power', 'air', 'water', 'heat'])
    const col = { power: YEL, air: TEAL, water: [.5, .65, .95], heat: [1, .5, .3] }[kind]; g.collide = true
    g.set(STEEL, DARK, { rust: .8 }).slab(-1.35, 0, .05, 1.35, .16, 1.15, .02); g.set(PANEL, col, { rust: .8 }).slab(-1.25, .16, .1, -.35, 1.5, .95, .04); g.collide = false; g.hit(0, .8, .6, 2.6, 1.6, 1)
    machineBody[kind](c, col)
    text(g, { power: 'POWER', air: 'AIR', water: 'WATER', heat: 'HEAT' }[kind], -.8, .6, .955, .15, col.map(v => v * .3), { ink: 0, width: .66 })
    g.set(STEEL, DARK, { ao: .4 }).slab(-1.15, .85, .95, -.45, 1.4, .96, .003); gauge(c, -1, 1.25, .99); gauge(c, -.8, 1.25, .99); lights(c, -1.1, .95, .96, 8, 3, .06, .05); valve(c, -.55, 1.05, 1.08, .09)
    dangling(c, [-.4, 1.4, .98], .8, 4); cable(c, [-1.2, 1.4, .3], [-1.4, c.H - .1, .1], .2, .03); c.use('machine', [-.8, 1.1, 1], { kind })
    if (r.chance(.4)) c.surf([.3, .18, 1.08])
  },
  workbench(c) {
    const { g, r } = c; g.collide = true; g.set(M.TIMBER, [1.4, 1.2, 1]).slab(-1.3, .82, .04, 1.3, .9, .78, .008); g.collide = false; g.hit(0, .4, .4, 2.6, .8, .7)
    for (const x of [-1.22, 1.22]) for (const z of [.1, .7]) g.set(STEEL, DARK, { rust: .8 }).slab(x - .035, 0, z - .035, x + .035, .82, z + .035, .004)
    g.set(PANEL, OLIVE, { rust: .7 }).slab(-1.2, 1.1, .02, 1.2, 1.9, .05, .006); g.solid = false
    for (let i = 0; i < 9; i++) { const x = -1.05 + i * .26; g.set(STEEL, [1.3, 1.25, 1.2], { rust: .7 }); if (r.chance(.8)) { const L = r.r(.2, .45); g.slab(x - .012, 1.75 - L, .055, x + .012, 1.75, .075, .004); g.set(CERAMIC, r.pick([RED, YEL, [.2, .2, .2]])).slab(x - .02, 1.62, .05, x + .02, 1.78, .085, .008) } }
    g.solid = true; g.set(STEEL, [.9, .9, 1], { rust: .7 }).slab(.8, .9, .45, 1.05, 1.05, .75, .02); g.cyl([.92, 1, .7], [.92, 1, .95], .015); clutter(c, -.3, .9, .4, 1.6, .5, 9); c.surf([r.r(-.8, .5), .92, .5]); c.surf([r.r(-.8, .5), .92, .3])
  },
  hydro(c) { // grow tray, long since gone wild
    const { g, r } = c
    for (const y of [.55, 1.45]) {
      g.set(PANEL, BONE, { rust: .5 }).slab(-1.35, y, .05, 1.35, y + .04, .75, .008); for (const z of [.05, .72]) g.slab(-1.35, y, z, 1.35, y + .2, z + .03, .008); g.set(DIRT, [1, 1, 1], { grow: 1 }).slab(-1.32, y + .04, .08, 1.32, y + .16, .72, .02)
      for (let i = 0; i < 9; i++) c.plant([r.r(-1.25, 1.25), y + .15, r.r(.15, .65)], r.r(.2, .5))
      const s = c.lampState(.8); g.set(STEEL, DARK).slab(-1.2, y + .78, .3, 1.2, y + .83, .5, .006); g.set(LAMP, s ? [1, .35, .75] : [.06, .05, .05], { ex: s }).cyl([-1.1, y + .765, .4], [1.1, y + .765, .4], .015, .015, 8, false); if (s) c.lamp([0, y + .7, .55], [2.2, .75, 1.6], s, 5)
    }
    for (const x of [-1.33, 0, 1.33]) for (const z of [.06, .74]) g.set(STEEL, [.9, .85, .8], { rust: .8 }).slab(x - .02, 0, z - .02, x + .02, 2.3, z + .02, .004)
    g.hit(0, .9, .4, 2.7, 1.8, .7); if (r.chance(.7)) c.use('algae', [r.r(-1, 1), .8, .7])
  },
  pad(c) { // transfer plate: a dished disk under three stacked coils, with a lectern to work it from
    const { g, r } = c, on = c.live, cu = [2.3, 1.15, .6], o = { rust: .3, grow: .15 }, ring = (R, y, n = 40) => { const p = []; for (let i = 0; i <= n; i++) p.push([Math.cos(i / n * 6.2832) * R, y, Math.sin(i / n * 6.2832) * R]); return p }
    g.set(STEEL, DARK, { rust: .5 }).cyl([0, 0, 0], [0, .1, 0], 1.34, 1.3, 48); g.set(PANEL, BONE, o).cyl([0, .1, 0], [0, .17, 0], 1.24, 1.2, 48); g.set(TREAD, [.8, .8, .8], o).cyl([0, .17, 0], [0, .185, 0], .98, .98, 40); g.hit(0, .09, 0, 2.1, .18, 2.1)
    g.solid = false; for (const R of [1.1, .62]) g.set(on ? GLOW : CERAMIC, on ? [.25, .95, .8] : [.1, .13, .13], { ex: 1, rust: 0, grow: 0 }).tube(ring(R, R > 1 ? .178 : .19), R > 1 ? .022 : .012, 6)
    for (let i = 0; i < 12; i++) { const a = i * .5236; g.push().rotY(a); g.set(PANEL, i % 3 ? [1.2, .85, .2] : DARK, { rust: .6 }).slab(1.14, .171, -.05, 1.19, .176, .05, .001); g.pop() } g.solid = true
    for (const a of [.5236, 2.618, 4.7124]) { // coils stand clear of the doors
      g.push().rotY(a).move(1.62, 0, 0); g.set(STEEL, DARK, { rust: .6 }).slab(-.2, 0, -.2, .2, .28, .2, .02); g.set(CERAMIC, [1.5, 1.35, 1.1], { rust: .1, grow: .2 }); const n = 9; for (let i = 0; i < n; i++) g.lathe(0, .28 + i * .09, 0, [[.06, 0], [.135, .03], [.14, .045], [.06, .08]], 20)
      const y0 = .28 + n * .09, pts = []; for (let i = 0; i <= 150; i++) pts.push([Math.cos(i * .42) * .13, y0 + .06 + i * .0062, Math.sin(i * .42) * .13]); g.set(STEEL, cu, { rust: .15, grow: .1 }).tube(pts, .016, 6); g.set(CERAMIC, [.25, .2, .17], { rust: 0 }).cyl([0, y0, 0], [0, y0 + 1.06, 0], .1, .1, 16); g.set(STEEL, cu, { rust: .1, grow: 0 }).blob(0, y0 + 1.16, 0, .17, .17, .17, 20, 0)
      if (on) { g.set(GLOW, [.2, .8, .7], { ex: 1, rust: 0, grow: 0 }).cyl([0, y0 + 1.0, 0], [0, y0 + 1.03, 0], .15, .15, 20) } g.set(STEEL, [.8, .8, .8], { rust: .7 }).cyl([.12, y0 + 1.1, 0], [.12, c.H, 0], .025, .025, 8); cable(c, [.15, .12, .1], [.9, .02, r.r(-.4, .4)], .02, .035); g.hit(0, 1.1, 0, .36, 2.2, .36); g.pop()
    }
    g.set(STEEL, DARK, { rust: .6 }).cyl([0, c.H - .16, 0], [0, c.H, 0], 1.0, 1.15, 40); g.set(on ? GLOW : CERAMIC, on ? [.2, .75, .65] : [.1, .13, .13], { ex: 1, rust: 0, grow: 0 }).tube(ring(.8, c.H - .17), .02, 6); if (on) { c.lamp([0, c.H - .4, 0], [.35, 1, .85], 1, 9); c.lamp([0, .5, 0], [.2, .8, .65], 1, 4) }
    g.push().move(0, 0, 1.78); g.set(PANEL, c.tint2, { rust: .4 }).slab(-.3, 0, -.14, .3, .92, .14, .03); g.push().move(0, .92, 0).rotX(.5); g.set(PANEL, BONE, { rust: .3 }).slab(-.36, 0, -.2, .36, .07, .22, .02); g.set(STEEL, DARK).cyl([-.16, .07, .02], [-.16, .09, .02], .1, .1, 20); g.set(CERAMIC, [1.6, 1.5, 1.2], { rust: 0 }).cyl([-.16, .09, .02], [-.16, .12, .02], .055, .05, 18)
    lights(c, .03, .08, -.12, 6, 1, .045, 0); for (let i = 0; i < 9; i++) g.set(CERAMIC, i === 8 ? RED : [.6, .58, .5], { rust: 0 }).box(.07 + (i % 3) * .08, .08, -.03 + (i / 3 | 0) * .07, .05, .03, .045, .006); g.pop(); screen(c, 0, 1.24, -.05, .34, .24, on, -.12); g.hit(0, .6, 0, .7, 1.2, .4); g.pop(); c.use('pad', [0, 1.05, 1.95])
  },
  sump(c) { // bilge pump: a motor on a volute, two fat pipes, one wheel
    const { g, r } = c; g.set(STEEL, DARK, { rust: .8 }).slab(-1, 0, .1, 1, .42, .95, .03); g.set(PANEL, [.3, .55, .75], { rust: .8 }).cyl([-.75, .78, .52], [.1, .78, .52], .28, .28, 24); for (let i = 0; i < 9; i++) g.cyl([-.68 + i * .085, .78, .52], [-.66 + i * .085, .78, .52], .315, .315, 24)
    g.set(PANEL, [.3, .55, .75], { rust: .9 }).cyl([.22, .8, .52], [.62, .8, .52], .38, .38, 28).cyl([.1, .78, .52], [.24, .79, .52], .12, .2, 16); g.set(STEEL, [.9, .9, .9], { rust: .8 }); for (let i = 0; i < 8; i++) { const a = i * .785; g.cyl([.6, .8 + Math.cos(a) * .33, .52 + Math.sin(a) * .33], [.65, .8 + Math.cos(a) * .33, .52 + Math.sin(a) * .33], .022, .022, 6) }
    pipe(c, [[.42, 1.1, .52], [.42, c.H, .52]], .13, [.55, .75, .85]); pipe(c, [[.62, .8, .52], [.95, .8, .52], [.95, 0, .52]], .13, [.55, .75, .85]); valve(c, .42, 1.55, .72, .16)
    g.set(PANEL, BONE, { rust: .5 }).slab(-.85, 1.35, 0, -.2, 1.95, .14, .02); g.set(CERAMIC, [.03, .03, .03], { rust: 0 }).cyl([-.68, 1.7, .14], [-.68, 1.7, .155], .1, .1, 18); g.set(CERAMIC, RED, { rust: 0 }).cyl([-.36, 1.68, .14], [-.36, 1.68, .19], .045, .04, 14); lights(c, -.72, 1.45, .145, 3, 1, .1, .1); g.hit(0, .6, .52, 2, 1.2, .85); c.use('sump', [0, 1.15, .8])
  },
  breaker(c) {
    const { g, r } = c; g.set(PANEL, [.7, .75, .7], { rust: .75 }).slab(-.5, .7, .02, .5, 2, .22, .015); g.push().move(-.5, .7, .22).rotY(-r.r(.6, 2.2)); g.slab(0, 0, 0, 1, 1.3, .015, .005); g.pop()
    g.set(STEEL, DARK, { ao: .4 }).slab(-.46, .74, .21, .46, 1.96, .222, .002); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { g.set(CERAMIC, [.16, .15, .14], { rust: 0 }).box(-.35 + i * .14, .95 + j * .26, .245, .09, .16, .05, .008); g.set(CERAMIC, r.chance(.3) ? RED : [.7, .7, .6]).box(-.35 + i * .14, .95 + j * .26 + r.pick([-.03, .03]), .275, .025, .05, .03, .005) }
    dangling(c, [.1, .72, .15], .8, 7); for (let i = 0; i < 4; i++) cable(c, [-.3 + i * .2, 2, .12], [-.6 + i * .4, c.H, .1], -.1, .02); r.f(); c.use('relay', [0, 1.35, .35]); if (r.chance(.4)) c.surf([.2, .02, .4])
  },
  table(c) { // free-standing: origin at centre
    const { g, r } = c; g.set(c.timber ? M.TIMBER : PANEL, c.timber || c.tint2, { rust: .5 }).slab(-.9, .72, -.45, .9, .77, .45, .02); g.set(STEEL, DARK).cyl([0, 0, 0], [0, .72, 0], .06); g.cyl([0, 0, 0], [0, .03, 0], .35, .33, 20); g.hit(0, .4, 0, 1.7, .8, .85)
    clutter(c, 0, .77, 0, 1.5, .7, 8); c.surf([r.r(-.6, .6), .78, r.r(-.3, .3)]); PROPS.chair(c, r.r(-.5, .5), .9); g.push().rotY(3.14); PROPS.chair(c, r.r(-.5, .5), .9); g.pop()
  },
  sofa(c) { // a frame on legs, three seats with a favourite among them, three backs that have sunk a little
    const { g, r } = c, t = r.pick([[.6, .28, .16], [.32, .4, .36], [.55, .45, .25], [.3, .34, .46]]), o = { grow: .2 }, best = r.i(0, 2), lay = (x, y, z, f) => { g.push().move(x, y, z); f(); g.pop() }
    g.set(TIMBER, [1.2, .75, .45], { rust: 0, grow: .05 }); for (const x of [-1.08, 1.08]) for (const z of [.18, .82]) g.cyl([x, 0, z], [x, .12, z], .018, .028, 9); g.set(FABRIC, t.map(v => v * .85), o).slab(-1.12, .11, .12, 1.12, .36, .88, .03)
    g.set(FABRIC, t, o); lay(0, .3, .17, () => cushion(g, r, 2.24, .52, .17, { R: .06, sag: 0, crown: .01, nu: 20, nv: 8 })); for (const s of [-1, 1]) lay(s * 1.17, .11, .5, () => cushion(g, r, .2, .54, .82, { R: .085, sag: .012, crown: 0, nu: 10, nv: 14 }))
    for (let i = 0; i < 3; i++) { const x = -.7 + i * .7, p = t.map(v => v * .7); g.set(FABRIC, t, o); lay(x, .35, .57, () => { g.rotY(r.r(-.03, .03)); cushion(g, r, .69, .19, .66, { sag: i === best ? .06 : .02, crown: .03, piping: p, split: .1 }) }); g.set(FABRIC, t, o); lay(x, .73 - (i === best ? .02 : 0), .235, () => { g.rotX(1.5708 - .2 + r.r(-.03, .03)).rotY(r.r(-.04, .04)); cushion(g, r, .67, .17, .42, { sag: i === best ? .03 : .005, crown: .045, piping: p }) }) }
    if (r.chance(.4)) { g.set(FABRIC, r.pick([[.8, .5, .16], [.75, .72, .62], [.5, .16, .12]]), o); pillow(g, r, r.r(-.85, .85), .54, .5, r.r(-.6, .6), .4, .36, .14) }
    g.hit(0, .3, .5, 2.5, .6, .8); c.use('bed', [0, .6, .7]); if (r.chance(.4)) c.surf([.4, .58, .5])
  },
  engine(c, L = 4, R = 1) { turbine(c, L, R, { pipe, valve, gauge, lights, dangling }) },
  reactor(c, R = 1.7) {
    const { g, r } = c, H = c.H; g.set(STEEL, DARK, { rust: .8 }).lathe(0, 0, 0, [[R * 1.7, 0], [R * 1.7, .25], [R * 1.4, .35], [R * 1.3, .9], [R, 1.1], [R, 2.2], [R * 1.12, 2.25], [R * 1.12, 2.45], [R, 2.5], [R * .8, 2.6]], 40)
    g.set(GLOW, [.02, .16, .2], { ex: 40, grow: .1 }).cyl([0, 2.5, 0], [0, H - 2.3, 0], R * .72, R * .72, 32, false); for (let i = 0; i < 8; i++) { const a = i * .785; g.set(PANEL, OLIVE, { rust: .9 }).push().rotY(a); g.slab(R * .78, 2.4, -.12, R * .98, H - 2.2, .12, .03); g.pop() }
    g.set(STEEL, DARK, { rust: .8 }).lathe(0, H - 2.4, 0, [[R * .8, 0], [R, .1], [R, .9], [R * 1.2, 1], [R * 1.2, 2.4]], 40); g.hit(0, 1.5, 0, R * 3, 4, R * 3)
    for (let i = 0; i < 10; i++) { const a = i * .628 + .2, x = Math.cos(a), z = Math.sin(a), q = r.r(1.9, 2.6); pipe(c, [[x * R, 1.7, z * R], [x * R * q * .7, 1.7, z * R * q * .7], [x * R * q * .7, r.pick([.1, H - .2]), z * R * q * .7]], r.r(.05, .13), r.pick([DARK, COPPER, YEL])) }
    for (const y of [2.8, H / 2, H - 2.8]) c.lamp([R * 1.4, y, 0], [.1, .8, 1], 40, 12), c.lamp([-R * 1.4, y, 0], [.1, .8, 1], 40, 12)
    for (let i = 0; i < 4; i++) { g.push().rotY(i * 1.57 + .8).move(0, 0, R * 1.75); g.set(PANEL, OLIVE, { rust: .5 }).slab(-.42, .06, 0, .42, .92, .42, .02); g.set(STEEL, DARK).slab(-.4, 0, .02, .4, .06, .4, .004); const was = g.solid; g.solid = false; for (const s of [-1, 1]) { g.set(PANEL, OLIVE.map(v => v * .85), { rust: .5 }).slab(s * .2 - .185, .12, .42, s * .2 + .185, .82, .432, .006); for (let q = 0; q < 5; q++) g.set(STEEL, DARK).slab(s * .2 - .12, .18 + q * .035, .432, s * .2 + .12, .195 + q * .035, .438, .001); g.set(STEEL, [1.6, 1.2, .7], { rust: .2 }).cyl([s * .05, .55, .432], [s * .05, .55, .46], .016, .014, 8) }
      g.push().move(0, .92, .21).rotX(.42); g.set(PANEL, OLIVE.map(v => v * 1.15), { rust: .4 }).slab(-.42, -.1, -.24, .42, .1, .22, .015); for (let q = 0; q < 3; q++) { const x = -.27 + q * .27; g.set(STEEL, [1.5, 1.45, 1.3], { rust: .2 }).cyl([x, .1, -.09], [x, .118, -.09], .095, .09, 20); g.set(CERAMIC, [1.1, 1.05, .9], { rust: 0, grow: 0, ex: 2 }).cyl([x, .118, -.09], [x, .12, -.09], .078, .078, 20); const a = r.r(-1.1, 1.1); g.set(STEEL, [.7, .08, .05], { rust: 0 }).push().move(x, .122, -.09).rotY(a).slab(-.003, 0, -.066, .003, .002, .014, 0).pop() }
      for (let q = 0; q < 6; q++) { const l = r.chance(.5); g.set(LAMP, l ? r.pick([[1, .25, .1], [.3, 1, .5], [1, .7, .2]]) : [.1, .08, .07], { ex: l ? r.i(1, 9) : 0 }).cyl([-.3 + q * .12, .1, .11], [-.3 + q * .12, .115, .11], .016, .014, 8) } g.pop(); g.solid = was; g.hit(0, .5, .21, .84, 1, .42); g.pop() } c.use('machine', [0, 1.2, R * 1.8], { kind: 'power' })
  },
  longtable(c) { // mess table and benches on one bent-tube frame, the way ships bolt them down
    const { g, r } = c, ST = [1.05, 1.05, 1.1]; g.set(PANEL, [.8, .78, .7], { rust: .3 }).slab(-1.5, .735, -.4, 1.5, .775, .4, .014); g.set(STEEL, ST, { rust: .35 }); for (const z of [-.41, .41]) g.slab(-1.51, .728, z - .012, 1.51, .782, z + .012, .006); for (const x of [-1.51, 1.51]) g.slab(x - .012, .728, -.42, x + .012, .782, .42, .006)
    g.set(STEEL, DARK, { rust: .6 }); for (const x of [-1.05, 1.05]) { g.tube(curve([[x, .4, -.8], [x, .1, -.66], [x, .05, -.4], [x, .05, .4], [x, .1, .66], [x, .4, .8]], 14), .026, 8); for (const z of [-.24, .24]) { g.cyl([x, .05, z], [x, .73, z * 1.15], .022, .022, 8); g.cyl([x, 0, z * 1.5], [x, .012, z * 1.5], .06, .055, 12) } g.slab(x - .04, .715, -.34, x + .04, .735, .34, .004); for (const z of [-.8, .8]) g.slab(x - .035, .4, z - .15, x + .035, .42, z + .15, .004) } g.cyl([-1.05, .3, 0], [1.05, .3, 0], .016, .016, 7); for (const x of [-1.05, 1.05]) g.cyl([x, .3, -.25], [x, .3, .25], .016, .016, 7)
    for (const z of [-.8, .8]) { for (const q of [-.09, .09]) g.set(PANEL, c.tint2, { rust: .4 }).slab(-1.5, .42, z + q - .08, 1.5, .455, z + q + .08, .014); g.hit(0, .24, z, 3, .47, .34) }
    for (const z of [-.2, .2]) for (let x = -1.2; x < 1.3; x += .6) if (r.chance(.3)) { // supper, never cleared
      g.push().move(x + r.r(-.08, .08), .776, z).rotY(r.r(-.25, .25)); g.set(STEEL, ST, { rust: .5 }).box(0, .006, 0, .38, .01, .26, .004); for (const q of [-.187, .187]) g.box(q, .014, 0, .008, .016, .26, .003); for (const q of [-.127, .127]) g.box(0, .014, q, .38, .016, .008, .003); g.box(.04, .013, 0, .005, .012, .25, .002); g.set(DIRT, [.5, .4, .25], { grow: 1 }).box(-.08, .014, .02, r.r(.08, .16), .014, r.r(.08, .14), .006); g.set(CERAMIC, r.pick([BONE, TEAL, RED]), { rust: 0 }).cyl([.12, .01, -.06], [.12, .09, -.06], .032, .038, 14); g.set(STEEL, ST).box(.23, .005, 0, .018, .004, .17, .001); g.pop() }
    g.hit(0, .4, 0, 3, .8, .8); clutter(c, 0, .782, 0, 2.7, .6, 5); if (r.chance(.6)) c.surf([r.r(-1.2, 1.2), .79, r.r(-.2, .2)])
  },
  schooldesk(c) { // two small desks facing the board
    const { g, r } = c; for (const x of [-.8, .8]) { g.push().move(x, 0, 0).rotY(r.r(-.12, .12)); g.set(M.TIMBER, [1.65, 1.45, 1.12], { rust: .3, grow: .14 }).slab(-.4, .56, -.25, .4, .6, .25, .015); g.set(STEEL, DARK, { rust: .7, grow: .2 }); for (const q of [-.35, .35]) for (const z of [-.2, .2]) g.cyl([q, 0, z], [q, .56, z], .014, .014, 7); g.set(PANEL, r.pick([RED, TEAL, YEL]), { rust: .3, grow: .2 }).slab(-.2, .32, .4, .2, .35, .75, .015).slab(-.2, .4, .72, .2, .68, .75, .015); g.set(STEEL, DARK, { grow: .2 }); for (const q of [-.17, .17]) for (const z of [.43, .72]) g.cyl([q, 0, z], [q, .32, z], .011, .011, 6); clutter(c, 0, .6, 0, .6, .35, 2); g.hit(0, .3, .1, .8, .6, .8); g.pop() } if (r.chance(.3)) c.surf([.8, .61, 0])
  },
  board(c) { // teaching board with a child's drawing of the ship
    const { g, r } = c; g.set(M.TIMBER, [1.54, 1.45, 1.2], { rust: .3 }).slab(-1.3, .85, .02, 1.3, 2.15, .05, .01); g.set(PANEL, [.1, .22, .16], { rust: .1, grow: .2 }).slab(-1.23, .92, .04, 1.23, 2.08, .06, .004); g.solid = false; g.set(CERAMIC, [1.2, 1.2, 1.1], { rust: 0, grow: 0 })
    const line = (...p) => g.tube(p.map(([x, y]) => [x + r.r(-.01, .01), y + r.r(-.01, .01), .063]), .005, 4); line([-.9, 1.5], [.2, 1.55], [.6, 1.4], [.15, 1.22], [-.9, 1.25], [-.9, 1.5]); for (let i = 0; i < 6; i++) line([-.75 + i * .15, 1.34], [-.7 + i * .15, 1.42]); line([.75, 1.8], [.85, 1.7], [.75, 1.6], [.65, 1.7], [.75, 1.8]); for (let i = 0; i < 4; i++) { const x = -.6 + i * .16; line([x, 1.02], [x, 1.12]); line([x - .04, 1.09], [x + .04, 1.09]) } g.solid = true
  },
  bookshelf(c) {
    const { g, r } = c; g.set(M.TIMBER, [1.1, 0.99, 0.8], { rust: .3 }); for (const x of [-1.3, 0, 1.3]) g.slab(x - .02, 0, .02, x + .02, 2.2, .36, .005); for (let y = .08; y < 2.3; y += .42) { g.set(M.TIMBER, [1.1, 0.99, 0.8], { rust: .3 }).slab(-1.3, y - .03, .02, 1.3, y, .36, .005); if (y > 2) break; let x = -1.24; while (x < 1.2) { if (r.chance(.13)) { x += r.r(.05, .3); continue } const w = r.r(.018, .05) * (c.far ? 2.6 : 1), h = r.r(.2, .33); g.set(FABRIC, r.pick([[.5, .15, .12], [.2, .3, .4], [.6, .5, .3], [.25, .35, .22], [.8, .75, .62]]), { rust: 0, grow: .4 }).push().move(x + w / 2, y + h / 2, .2).rotZ(r.chance(.12) ? .25 : 0); g.quad([-w * .47, -h / 2, .11], [w * .47, -h / 2, .11], [w * .47, h / 2, .11], [-w * .47, h / 2, .11]); g.quad([-w * .47, h / 2, .11], [w * .47, h / 2, .11], [w * .47, h / 2, -.11], [-w * .47, h / 2, -.11]); for (const q of [-1, 1]) g.quad([q * w * .47, -h / 2, -.11 * q], [q * w * .47, -h / 2, .11 * q], [q * w * .47, h / 2, .11 * q], [q * w * .47, h / 2, -.11 * q]); g.pop(); x += w } }
    g.hit(0, 1.1, .19, 2.6, 2.2, .36); c.use('book', [0, 1.35, .3]); if (r.chance(.4)) c.surf([r.r(-1, 1), .51, .33])
  },
  weights(c) { // bench and bar
    const { g, r } = c; g.set(CERAMIC, [.5, .1, .08], { rust: 0, grow: .1, ex: 4 }).push().move(0, .4, .7); cushion(g, r, 1.2, .1, .3, { sag: .015, crown: .012, nu: 18, nv: 9, split: .6, piping: [.12, .1, .1] }); g.pop(); g.set(STEEL, DARK, { rust: .6 }); for (const x of [-.5, .5]) g.slab(x - .03, 0, .6, x + .03, .4, .8, .01); for (const z of [.35, 1.05]) g.cyl([-.55, 0, z], [-.55, 1.05, z], .025); g.set(STEEL, [1.6, 1.6, 1.6], { rust: .4 }).cyl([-.55, 1.07, -.05], [-.55, 1.07, 1.45], .014)
    for (const z of [.05, .11, 1.29, 1.35]) g.set(RUBBER, [2, 2, 2]).cyl([-.55, 1.07, z], [-.55, 1.07, z + .045], .2, .2, 20); g.hit(0, .5, .7, 1.3, 1, 1.5); for (let i = 0; i < 5; i++) { const x = 1 + (i % 2) * .3, z = .2 + i * .2; g.set(RUBBER, [2, 2, 2]).cyl([x, .07, z], [x, .07, z + .06], .07, .07, 12).cyl([x + .18, .07, z], [x + .18, .07, z + .06], .07, .07, 12) }
  },
  treadmill(c) {
    const { g } = c; for (const x of [-.7, .7]) { g.set(PANEL, DARK, { rust: .5 }).slab(x - .38, .02, .1, x + .38, .2, 1.8, .03); g.set(RUBBER, [1.5, 1.5, 1.5]).slab(x - .28, .2, .2, x + .28, .212, 1.75, .003); g.set(STEEL, [1.2, 1.2, 1.2], { rust: .4 }); for (const s of [-1, 1]) g.tube(curve([[x + s * .33, .2, .25], [x + s * .33, 1.1, .2], [x + s * .33, 1.05, .8]], 8), .02, 8); screen(c, x, 1.25, .22, .36, .24, c.r.chance(.3), -.2); g.hit(x, .1, .95, .8, .2, 1.7); g.hit(x, .6, .2, .7, 1.2, .14); c.use('tread', [x, .81, 1.05], { f: [0, 0, -1] }) }
  },
  stall(c) { // shower stalls
    const { g, r } = c; for (const x of [-.65, .65]) { g.set(TILE, [.9, .95, .95], { rust: 0 }).slab(x - .6, 0, .02, x + .6, .1, 1, .02); g.set(PANEL, [.8, .9, .88], { rust: .5 }); g.slab(x - .64, 0, .02, x - .6, 2, 1, .006); pipe(c, [[x, .9, .08], [x, 2.15, .08], [x, 2.15, .4]], .016, [1.6, 1.6, 1.5]); g.set(STEEL, [1.5, 1.5, 1.4], { rust: .4 }).cyl([x, 2.15, .4], [x, 2.08, .42], .02, .08, 14); valve(c, x, 1.1, .12, .05); if (r.chance(.5)) { g.solid = false; const q = new Rng(hash(c.seed, 226, c.nth || 0, x > 0 ? 1 : 0)); drape(g, x - .57, x - .57 + q.pick([.3, .55, .8, 1.1]), 1.96, .2, .99, q, q.pick([[.8, .82, .74], [.85, .72, .5], [.42, .6, .62], [.8, .5, .42]]), q.chance(.3)); g.solid = true } }
    g.set(PANEL, [.8, .9, .88], { rust: .5 }).slab(1.21, 0, .02, 1.25, 2, 1, .006); g.set(STEEL, [1.3, 1.3, 1.3]).cyl([-1.25, 1.97, .99], [1.25, 1.97, .99], .012); for (const x of [-1.27, .02, 1.23]) g.hit(x, 1, .5, .06, 2, 1); if (r.chance(.4)) c.use('water', [.65, 1.4, .4])
  },
  fridge(c) { // tall, white and rounded, humming if there is anything to hum with. Beside it the dry stores
    const { g, r } = c, on = c.lampState(.6), S4 = { rust: .35, grow: .36, ex: 4 }, W1 = [.93, .92, .88], q = new Rng(hash(c.seed, 219)); g.hit(-.5, 1, .34, .84, 2, .66); g.hit(.5, 1.05, .3, .92, 2.1, .56)
    g.set(CERAMIC, W1, S4).slab(-.9, .06, .02, -.1, 1.95, .1, .02).slab(-.9, .06, .04, -.86, 1.95, .6, .012).slab(-.14, .06, .04, -.1, 1.95, .6, .012).slab(-.9, 1.89, .04, -.1, 1.95, .6, .02).slab(-.9, .06, .04, -.1, .14, .6, .015); g.solid = false; g.set(CERAMIC, [.75, .8, .8], { rust: 0, grow: .2, ex: 4 }); for (const y of [.52, .9, 1.28, 1.6]) g.slab(-.86, y, .1, -.14, y + .008, .54, .001); g.set(LAMP, on ? [.85, .95, 1] : [.09, .09, .09], { rust: 0, grow: 0, ex: on ? 1 : 0 }).slab(-.62, 1.872, .3, -.38, 1.888, .36, 0)
    const id = c.part([-.9, 1, .61], 'door', () => { g.set(CERAMIC, W1, S4).slab(-.9, .1, .61, -.1, 1.95, .68, .03); g.set(STEEL, [1.6, 1.6, 1.6], { rust: .2 }).tube(curve([[-.2, .95, .68], [-.2, .98, .735], [-.2, 1.32, .735], [-.2, 1.35, .68]], 8), .012, 8); g.set(CERAMIC, [.7, .14, .1], { rust: 0, grow: 0, ex: 2 }).slab(-.78, 1.62, .679, -.6, 1.655, .684, .001); g.set(PAPER, [1, .95, .8], { rust: 0, ex: q.i(8, 15) }).slab(-.7, 1.12, .68, -.45, 1.45, .682, 0) }, { to: -1.8, at: [-.42, 1.2, .7], name: 'fridge', hum: 1, glow: on ? [[-.5, 1.6, .62], [.75, .9, 1], 3.4] : null }); for (let i = 0; i < 13; i++) { const y = [.148, .528, .908, 1.288, 1.608][i % 5], x = -.77 + (i * .37 % 1) * .54, h = q.r(.07, .22), t = q.pick([[.9, .88, .8], [.5, .62, .3], [.75, .3, .16], [.35, .5, .6], [.85, .65, .25]]); if (!q.chance(.75)) continue; i % 3 ? g.set(CERAMIC, t, { rust: 0, grow: .5 }).lathe(x, y, .3 + (i % 2) * .1, [[0, 0], [.04, 0], [.04, h * .65], [.018, h * .85], [.018, h], [0, h]], 12) : g.set(M.MOSS, [.9, 1, .6], { rust: 0 }).blob(x, y, .34, .07, .035, .06, 9, .3, true) } c.stash([-.3, .91, .44], id)
    g.solid = true; g.set(PANEL, c.tint2, { rust: .4 }).slab(.06, 0, .02, .94, 2.1, .06, .008).slab(.06, 0, .04, .08, 2.1, .5, .005).slab(.92, 0, .04, .94, 2.1, .5, .005).slab(.06, 2.07, .04, .94, 2.1, .5, .005).slab(.06, 0, .04, .94, .1, .5, .005); g.solid = false; for (const y of [.5, .9, 1.3, 1.7]) g.slab(.08, y, .05, .92, y + .015, .46, .002); const ids = [-1, 1].map(s => c.part([.5 + s * .43, 1, .5], 'door', () => { g.set(PANEL, c.tint2, { rust: .45 }).slab(s < 0 ? .07 : .503, .1, .5, s < 0 ? .497 : .93, 2.07, .52, .006); g.set(STEEL, [1.2, 1.2, 1.2]).slab(.5 + s * .05 - .008, 1, .52, .5 + s * .05 + .008, 1.18, .54, .004) }, { to: s * 1.75, at: [.5 + s * .2, 1.15, .54], name: 'cupboard' })); for (let i = 0; i < 24; i++) { const y = [.1, .515, .915, 1.315, 1.715][i % 5], x = .16 + (i * .618 % 1) * .68, R = q.r(.035, .05), h = q.r(.09, .14), t = q.pick([[1, .9, .65], [.75, .25, .14], [.35, .5, .32], [.8, .6, .25]]); if (q.chance(.7)) g.set(STEEL, [1.3, 1.3, 1.25], { rust: .5 }).cyl([x, y, .28], [x, y + h, .28], R, R, 14).set(PAPER, t, { rust: 0, ex: 2 }).cyl([x, y + .012, .28], [x, y + h - .012, .28], R + .001, R + .001, 14, false) } g.solid = true; c.stash([.32, .92, .42], ids[0]); c.stash([.7, .92, .42], ids[1]); if (r.chance(.4)) c.surf([.5, 2.1, .3])
  },
  washers(c) {
    const { g, r } = c; for (let i = 0; i < 3; i++) { const x = -.95 + i * .95; g.set(PANEL, BONE, { rust: .5 }).slab(x - .42, 0, .04, x + .42, 1.05, .78, .03); g.set(STEEL, [1.5, 1.5, 1.5], { rust: .4 }).cyl([x, .5, .77], [x, .5, .82], .27, .25, 26); g.set(RUBBER, [.12, .12, .13], { rust: 0, grow: 0 }).cyl([x, .5, .82], [x, .5, .823], .2, .2, 24); c.part([x - .24, .5, .83], 'door', () => { g.set(STEEL, [1.6, 1.6, 1.6], { rust: .25 }).cyl([x, .5, .825], [x, .5, .85], .235, .225, 26); g.set(GLOW, [.03, .04, .045], { rust: 0 }).blob(x, .5, .845, .19, .19, .05, 16, 0); g.set(STEEL, [1.5, 1.5, 1.5], { rust: .2 }).slab(x + .2, .47, .845, x + .235, .53, .875, .004) }, { to: -1.9, at: [x + .1, .5, .87], name: 'washing machine' }); lights(c, x - .3, .93, .785, 4, 1, .06, .06); g.set(PANEL, DARK).cyl([x + .25, .93, .78], [x + .25, .93, .81], .04) }
    g.hit(0, .5, .4, 2.8, 1.05, .78); g.set(FABRIC, r.pick([[.7, .65, .55], [.35, .4, .5]]), { rust: 0 }).blob(r.r(-1, 1), 1.05, .4, .35, .16, .22, 12, .3, true); if (r.chance(.4)) c.surf([.9, 1.06, .4])
  },
  gunrack: c => ARM.rack(c, text), vests: c => ARM.vests(c, text, body), ammoshelf: c => ARM.rounds(c, text),
  cell(c) { // bars, a bench, somebody's count of days
    const { g, r } = c, open = r.chance(.6); g.set(STEEL, [1, .95, .9], { rust: .8 }); for (let x = -1.4; x < 1.45; x += .14) if (!(open && x > .3 && x < 1.1)) g.cyl([x, 0, 1.75], [x, c.H - .1, 1.75], .014, .014, 7, false); for (const y of [.12, 1.2, 2.2]) g.slab(-1.42, y, 1.73, open ? .3 : 1.42, y + .05, 1.77, .006); g.slab(-1.45, 0, .04, -1.41, c.H - .1, 1.77, .01).slab(1.41, 0, .04, 1.45, c.H - .1, 1.77, .01)
    g.set(PANEL, c.tint2, { rust: .7 }).slab(-1.35, .38, .05, .1, .45, .75, .02); mattress(g, r, -1.32, .06, .45, .1, .08, .72, .95); g.set(FABRIC, [.62, .58, .5], { rust: 0, grow: .3 }); pillow(g, r, -1.08, .53, .4, 1.5708 + r.r(-.3, .3), .5, .34, .09); if (r.chance(.6)) folded(g, r, -.18, .54, .4, .36, .44); g.hit(-.62, .25, .4, 1.45, .5, .7); g.hit(open ? -.57 : 0, 1.1, 1.75, open ? 1.75 : 2.85, 2.2, .08); if (open) g.hit(1.28, 1.1, 1.75, .3, 2.2, .08); for (const x of [-1.43, 1.43]) g.hit(x, 1.1, .9, .06, 2.2, 1.7); if (r.chance(.5)) { g.push().move(.2, .1, .03).pop(); c.use('tally', [.6, 1.4, .1]) } if (r.chance(.4)) c.surf([-.6, .57, .4])
  },
  drawers(c) { // morgue wall
    const { g, r } = c; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = -1.05 + i * .7, y = .12 + j * .68, out = r.chance(.12) ? r.r(.5, 1.3) : 0; g.set(STEEL, [1.5, 1.55, 1.55], { rust: .3 }).slab(x - .33, y, .04 + out, x + .33, y + .63, .1 + out, .012); g.set(STEEL, DARK).slab(x - .1, y + .34, .1 + out, x + .1, y + .37, .15 + out, .006); g.set(PAPER, [1, .95, .8], { ex: 2, rust: 0 }).slab(x - .08, y + .45, .1 + out, x + .08, y + .54, .104 + out, .001); if (out) { g.set(STEEL, [1.2, 1.2, 1.2]).slab(x - .28, y + .1, .1, x + .28, y + .14, out + .04, .005); g.set(FABRIC, [.8, .8, .76], { rust: 0 }).blob(x, y + .16, out / 2 + .05, .22, .12, out / 2, 12, .08, true); g.hit(x, y + .3, out / 2, .6, .6, out) } }
    g.hit(0, 1.1, .05, 2.8, 2.1, .12); if (r.chance(.4)) c.use('pod', [0, 1.3, .3])
  },
  suits(c) { // pressure suits on their hooks
    const { g, r } = c; g.set(PANEL, c.tint2, { rust: .5 }).slab(-1.4, 2.12, .02, 1.4, 2.2, .1, .01).slab(-1.4, 0, .02, 1.4, .08, .78, .02); g.set(STEEL, DARK, { rust: .5 }).cyl([-1.38, 2.1, .3], [1.38, 2.1, .3], .022, .022, 12); for (const x of [-1.3, 0, 1.3]) g.slab(x - .015, 2.08, .05, x + .015, 2.12, .31, .004); const was = g.solid; g.solid = false; for (const x of [-.92, 0, .92]) { g.set(STEEL, [1.2, 1.2, 1.2], { rust: .3 }).tube(curve([[x, 1.62, .22], [x, 1.98, .27], [x, 2.13, .27], [x, 2.13, .33], [x, 2.07, .33]], 12), .009, 6); if (r.chance(.25)) continue; const t = r.pick([[1.3, .55, .12], [1.2, 1.15, 1], [1.2, 1.15, 1]]); g.push().move(x, .085, .46).rotY(r.r(-.12, .12)); suit(g, r, t); g.pop() } g.solid = was
    g.hit(0, 1, .3, 2.8, 2, .5); if (r.chance(.4)) c.surf([1.25, .11, .5])
  },
  airlock(c) { // inner door of a lock, with its warning lamp
    const { g, r } = c; g.set(STEEL, [.9, .9, .9], { rust: .6 }).cyl([0, 1.2, .02], [0, 1.2, .16], 1.18, 1.12, 40); g.set(PANEL, [1.3, .85, .15], { rust: .6 }).cyl([0, 1.2, .16], [0, 1.2, .24], .95, .92, 40); g.set(GLOW, [.02, .025, .03], { rust: 0 }).cyl([0, 1.45, .24], [0, 1.45, .26], .22, .2, 24); valve(c, 0, .9, .34, .26); for (let i = 0; i < 10; i++) { const a = i * .628; g.set(STEEL, [1.2, 1.2, 1.2]).cyl([Math.cos(a) * 1.04, 1.2 + Math.sin(a) * 1.04, .14], [Math.cos(a) * 1.04, 1.2 + Math.sin(a) * 1.04, .2], .04, .04, 8) }
    g.set(LAMP, [1, .12, .05], { ex: 90 }).blob(0, 2.55, .15, .06, .06, .06, 10, 0); c.lamp([0, 2.5, .4], [1, .15, .06], 90, 5); g.hit(0, 1.2, .14, 2.4, 2.4, .3); c.use('airlock', [0, 1.2, .5])
  },
  containers(c) { // stacked freight, two or three high
    const { g, r } = c, n = r.i(1, 3); let y = 0; for (let i = 0; i < n; i++) { const x = r.r(-.1, .1), z = r.r(-.1, .1), t = r.pick([[1.1, .45, .12], [.18, .4, .5], [.75, .68, .5], [.5, .12, .08], [.28, .36, .2]]), W = 1.45, D = 1.05, h = 2.1; g.push().move(x, y, z).rotY(r.r(-.03, .03)); g.set(PANEL, t, { rust: .8 }).slab(-W, .08, -D, W, h - .06, D, .02); for (let q = -W + .14; q < W - .1; q += .19) for (const s of [-1, 1]) g.slab(q, .14, s * (D + .012) - .02, q + .09, h - .12, s * (D + .012) + .02, .01)
      g.set(STEEL, [.8, .8, .8], { rust: .8 }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.slab(a * W - .06, 0, b * D - .06, a * W + .06, h, b * D + .06, .015); for (const b of [-1, 1]) g.slab(-W, 0, b * D - .05, W, .1, b * D + .05, .01).slab(-W, h - .1, b * D - .05, W, h, b * D + .05, .01); { // the door end, the other end, and what is painted on the sides
        const was = g.solid, band = r.pick([[1.2, 1.15, 1], [1.2, .85, .2], [.15, .17, .2]]), code = r.pick(['EREB', 'HAUL', 'FARM', 'COLD', 'SEED', 'HOME']) + ' ' + r.i(1000, 9999), big = String(r.i(1, 48)).padStart(2, '0'); g.solid = false; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [0, h - .13]) g.box(a * W, e + .065, b * D, .17, .13, .17, .02)
        g.set(PANEL, t.map(v => v * .9), { rust: .7 }); for (const s of [-1, 1]) g.slab(W, .16, s > 0 ? .012 : -D + .08, W + .025, h - .16, s > 0 ? D - .08 : -.012, .008); for (let q = -D + .16; q < D - .16; q += .19) g.slab(-W - .03, .16, q, -W + .01, h - .16, q + .1, .01)
        g.set(STEEL, [1.1, 1.1, 1.1], { rust: .6 }); for (const q of [-.78, -.26, .26, .78]) { g.cyl([W + .055, .1, q], [W + .055, h - .1, q], .02, .02, 8); for (const e of [.14, h - .2]) g.slab(W + .02, e, q - .05, W + .085, e + .05, q + .05, .006); g.slab(W + .05, .92 + Math.abs(q) * .12, Math.min(q, q - Math.sign(q) * .27), W + .075, .955 + Math.abs(q) * .12, Math.max(q, q - Math.sign(q) * .27), .005) }
        for (const s of [-1, 1]) { g.push().rotY(s > 0 ? 0 : Math.PI).move(0, 0, D + .034); g.set(PANEL, band, { rust: .6, grow: .4 }).slab(-W + .1, h - .62, -.004, W - .1, h - .54, 0, 0); text(g, code, W - .62, h - .36, .001, .17, t.map(v => v * .75)); text(g, big, -W + .42, h - .98, .001, .52, t.map(v => v * .75), { pad: .12 }); g.pop() } g.push().move(W + .027, h - .42, .52).rotY(Math.PI / 2); text(g, code, 0, 0, 0, .11, t.map(v => v * .7)); g.pop(); g.set(M.PAPER, [1, .95, .8], { rust: 0, grow: .2, ex: 2 }).slab(W + .026, 1.22, -.62, W + .029, 1.42, -.46, 0); g.solid = was }
      g.hit(0, h / 2, 0, W * 2 + .1, h, D * 2 + .1); g.pop(); y += h }
    if (r.chance(.4)) c.surf([1.8, .01, .3])
  },
  bedroll(c) { // someone sleeps here
    const { g, r } = c; { const top = mattress(g, r, -1, .95, 0, .09, .12, .85, .9); blanket(g, r, top, -.42, .97, .13, .85, { drop: .085, heap: r.r(.5, 1) }); g.set(FABRIC, [.8, .76, .66], { rust: 0 }); pillow(g, r, -.74, .08, .48, 1.5708 + r.r(-.3, .3), .54, .36, .12) } g.set(FABRIC, [.2, .26, .3], { rust: 0 }).blob(1.25, .12, .4, .2, .2, .2, 12, .25, true); g.hit(0, .06, .48, 1.95, .12, .74)
    for (let i = 0; i < 3; i++) { g.set(PAPER, [.9, .85, .7], { ex: i }).push().move(-.6 + i * .24, .1 + i * .003, .95 + i * .03).rotY(r.r(-.6, .6)); g.box(0, 0, 0, .15, .012, .21, .002); g.pop() } c.use('bed', [0, .4, .5])
  },
  camp(c) { // a crate, a candle, supper for one
    const { g, r } = c; g.set(M.TIMBER, [1.32, 1.22, 1.0], { rust: .3 }).slab(-.45, 0, .12, .45, .42, .72, .02); g.hit(0, .21, .42, .9, .42, .6); g.set(CERAMIC, [1.1, 1, .75], { rust: 0 }).cyl([.22, .42, .35], [.22, .53, .35], .03, .027, 10).cyl([.33, .42, .3], [.33, .47, .3], .025, .022, 10); g.set(LAMP, [1, .55, .2], { ex: 1 }).blob(.22, .56, .35, .008, .022, .008, 7, 0).blob(.33, .5, .3, .007, .018, .007, 7, 0); c.lamp([.24, .72, .5], [1.6, .82, .3], 60, 6.5)
    g.set(STEEL, [1.3, 1.2, 1], { rust: .3 }); for (let i = 0; i < 9; i++) { const x = -.95 + (i % 3) * .12 - (i > 5 ? .02 : 0), y = Math.floor(i / 3) * .11; g.cyl([x, y, .25 + (i % 2) * .02], [x, y + .105, .25 + (i % 2) * .02], .046, .046, 12) } g.set(CERAMIC, [.85, .9, .95], { rust: 0 }).cyl([-.12, .42, .42], [-.12, .5, .42], .036, .04, 14); c.use('den', [.05, .5, .55]); c.surf([-.28, .43, .5]); c.surf([.8, .01, .5]); c.surf([-.7, .01, .75])
  },
  drawings(c) { // pinned up with tape
    const { g, r } = c; g.solid = false; for (let i = 0; i < 11; i++) { const x = -1.05 + (i % 4) * .62 + r.r(-.1, .1), y = 1.05 + Math.floor(i / 4) * .42 + r.r(-.06, .06), w = r.r(.2, .3), h = r.r(.2, .3); g.push().move(x, y, .04).rotZ(r.r(-.16, .16)); g.set(CERAMIC, [1.15, 1.08, .9], { rust: 0, grow: 0 }).slab(-w / 2, -h / 2, 0, w / 2, h / 2, .003, .0008); g.set(STEEL, r.pick([[.12, .12, .13], [.12, .12, .13], [.5, .1, .07], [.1, .2, .4]]), { rust: 0, grow: 0 }); const L = p => g.tube(p.map(([a, b]) => [a * w * .42, b * h * .42, .005]), .0032, 3)
      const k = i % 5; if (k === 0) { L([[-.9, .1], [.5, .3], [.95, 0], [.4, -.25], [-.9, -.15], [-.9, .1]]); for (let q = 0; q < 5; q++) L([[-.6 + q * .22, 0], [-.52 + q * .22, .02]]) } else if (k === 1) { L([[-.3, .8], [0, .95], [.3, .8], [.3, .45], [0, .3], [-.3, .45], [-.3, .8]]); L([[0, .3], [0, -.4], [-.3, -.95]]); L([[0, -.4], [.3, -.95]]); L([[-.45, 0], [0, .15], [.45, 0]]) } else if (k === 2) { L([[-.9, -.8], [-.9, .8], [.9, .8], [.9, -.8], [-.9, -.8]]); L([[-.9, 0], [.2, 0], [.2, .8]]); L([[.4, -.5], [.7, -.2]]); L([[.7, -.5], [.4, -.2]]) } else if (k === 3) { L([[-.7, -.3], [-.3, .3], [.3, .3], [.7, -.3], [-.7, -.3]]); L([[-.3, .3], [-.25, .65], [-.1, .35]]); L([[.3, .3], [.25, .65], [.1, .35]]); L([[.7, -.3], [.95, .3]]) } else for (let q = 0; q < 6; q++) L([[-.8, .8 - q * .3], [r.r(.3, .9), .8 - q * .3 + r.r(-.05, .05)]]); g.pop() }
    g.solid = true; c.use('drawing', [0, 1.45, .1])
  },
  directory(c, text) { // a numbered plan with the names beside it, and a red dot where it hangs
    const { g } = c, K = .087, X = -1.13, Y = 2.1, n = c.plan.names.length, lh = Math.min(.088, 1.04 / n), th = Math.min(.08, lh * .96), css = v => [1, 3, 5].map(i => (parseInt(v.slice(i, i + 2), 16) / 255) ** 2.2 * 1.7), line = [.12, .5, .26], o = { rust: 0, grow: 0, ex: 1 }
    g.set(STEEL, [.9, .9, .9], { rust: .4 }).slab(-1.2, .98, 0, 1.2, 2.32, .05, .015); g.set(PANEL, [.08, .1, .09], { rust: 0, grow: .1 }).slab(-1.16, 1.02, .04, 1.16, 2.13, .058, .004); g.solid = false
    for (const [a, b, w, h, col, k] of c.plan.rooms) {
      const x0 = X + a * K, y1 = Y - b * K, x1 = x0 + w * K, y0 = y1 - h * K; g.set(GLOW, css(col), o).slab(x0, y0, .0582, x1, y1, .0595, .0003); g.set(GLOW, line, o); for (const [p, q, s, t] of [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1, y1]]) g.slab(p - .0015, q - .0015, .058, s + .0015, t + .0015, .061, .0005)
      if (k >= 0) text(g, String(k + 1), (x0 + x1) / 2, (y0 + y1) / 2, .0612, .058, [.015, .02, .018], { ink: 2, pad: .06 })
    }
    c.plan.names.forEach(([name, col], i) => { const y = Y - lh * (i + .5), t = String(i + 1).padStart(2, ' ') + ' ' + name; g.set(GLOW, css(col), o).slab(.0, y - lh * .36, .0582, .035, y + lh * .36, .0595, .0003); text(g, t, .05 + t.length * th * .26, y, .0594, th, [.015, .02, .018], { ink: 2, pad: 0 }) })
    const [mx, mz] = c.plan.me; g.set(GLOW, [1, .08, .04], o).cyl([X + mx * K, Y - mz * K, .058], [X + mx * K, Y - mz * K, .0635], .015, .015, 14); g.solid = true; c.use('plan', [0, 1.55, .1])
  },
  pew(c) { // free-standing, facing -z
    const { g } = c; g.set(M.TIMBER, [1.36, 1.16, 0.96], { rust: .4 }).slab(-1.4, .4, -.24, 1.4, .46, .2, .02).slab(-1.4, .46, .16, 1.4, .95, .21, .02); for (const x of [-1.3, 0, 1.3]) g.slab(x - .04, 0, -.22, x + .04, .42, .2, .01); g.hit(0, .45, 0, 2.8, .9, .46); if (c.r.chance(.3)) c.surf([c.r.r(-1, 1), .47, -.05])
  },
  candles(c) { // an altar of small lights, tended or not
    const { g, r } = c, on = r.chance(.6); g.set(M.TIMBER, [1.32, 1.16, 0.96], { rust: .4 }).slab(-1.1, 0, .08, 1.1, .95, .6, .03); g.set(FABRIC, [.5, .1, .08], { rust: 0 }).slab(-.5, .93, .06, .5, .965, .63, .01); g.hit(0, .5, .34, 2.2, 1, .55)
    g.set(STEEL, [2.2, 1.6, .7], { rust: .2 }); const ring = []; for (let i = 0; i <= 26; i++) ring.push([Math.cos(i * .2417) * .5, 1.85 + Math.sin(i * .2417) * .5, .05]); g.tube(ring, .025, 8); g.cyl([0, 1.2, .05], [0, 2.5, .05], .018, .018, 8)
    for (let i = 0; i < 13; i++) { const x = -.95 + i * .158, h = r.r(.04, .17), z = r.r(.2, .5); g.set(CERAMIC, [1.1, 1, .75], { rust: 0 }).cyl([x, .96, z], [x, .96 + h, z], .024, .022, 9); if (on && r.chance(.55)) g.set(LAMP, [1, .55, .2], { ex: 1 }).blob(x, .98 + h, z, .007, .018, .007, 6, 0) } if (on) c.lamp([0, 1.35, .5], [1, .5, .18], 60, 6.5); c.surf([.7, .97, .3])
  },
  mural(c) { // tally marks: someone was counting
    const { g, r } = c; g.solid = false; for (let k = 0; k < 3; k++) for (let i = 0; i < r.i(4, 9); i++) { const x = -1 + i * .28, y = 1.75 - k * .25; for (let j = 0; j < 5; j++) { g.push().move(x + (j < 4 ? j * .04 : .06), y, .012).rotZ(j < 4 ? r.r(-.1, .1) : -1); g.set(PAPER, [.05, .04, .04], { ex: 3, rust: 0, grow: .2 }).box(0, 0, 0, .009, j < 4 ? .15 : .24, .004, .001); g.pop() } } g.solid = true
    c.use('tally', [0, 1.5, .1])
  }
}
// ---- what the creatures leave. half: hatched, open and dry
export function eggshell(g, r, x, y, z, s, open = true) {
  const was = g.solid; g.solid = false; const hue = r.pick([[1.5, 1.35, 1], [1.3, 1.1, .85], [1.1, 1.05, .9]]), cut = open ? r.r(.35, .6) : 1, prof = []; g.push().move(x, y, z).rotY(r.r(0, 6)).rotX(open ? r.r(-.5, .5) : r.r(-.1, .1))
  for (let i = 0; i <= 8; i++) { const t = i / 8 * cut, a = t * Math.PI; prof.push([Math.sin(a) * s * .62 * (1 + .12 * Math.cos(a)), (1 - Math.cos(a)) * s * .85 - .02]) } if (open) for (let i = 7; i > 1; i--) prof.push([prof[i][0] * .92, prof[i][1] + .01])
  g.set(CERAMIC, hue, { rust: 0, grow: .1 }).lathe(0, 0, 0, prof, 16); if (open) { const top = prof[8]; for (let i = 0; i < 9; i++) { const a = i * .698; g.set(CERAMIC, hue, { rust: 0, grow: .1 }).leaf([Math.cos(a) * top[0] * .97, top[1] - .02, Math.sin(a) * top[0] * .97], [Math.cos(a) * .35, 1, Math.sin(a) * .35], s * r.r(.15, .5), s * .42, -.4, 2, 0) } g.set(M.FLESH, [.9, .6, .4], { rust: 0, grow: 0 }).blob(0, .02, 0, s * .5, s * .16, s * .5, 10, .2, true) }
  g.pop(); if (open) for (let i = r.i(2, 5); i--;) { const a = r.r(0, 6.3), d = s * r.r(.7, 1.8); g.set(CERAMIC, hue, { rust: 0, grow: .1 }).push().move(x + Math.cos(a) * d, y + .008, z + Math.sin(a) * d).rotY(a); g.box(0, 0, 0, s * .3, .01, s * .22, .003); g.pop() } g.solid = was
}
function gaugeFlat(c, x, y, z) { const { g } = c; g.set(STEEL, [1.2, 1.2, 1.1], { rust: .3 }).cyl([x, y, z], [x, y + .015, z], .07, .065, 18); g.set(PAPER, [1, 1, .9], { ex: 3 }).cyl([x, y + .015, z], [x, y + .017, z], .055, .055, 18) }
function crate(c, x, y, z, w, h, d) { // small ones for shelves: a carton or a tin. Big ones: a steel locker, a slatted wooden crate, or a ribbed case
  let kindOf = ''; const { g, r } = c, was = g.solid; g.solid = false; g.push().move(x, y, z); const W = w / 2, D = d / 2, B = (a, b, e, f, p, q, o) => g.slab(a, b, e, f, p, q, o)
  if (w <= .4 || h < .34) {
    if (r.chance(.6)) { const t = r.pick([[.95, .68, .42], [.8, .58, .38], [1, .8, .55], [.6, .66, .58]]).map(v => v * r.r(.8, 1.05)); g.set(PAPER, t, { rust: 0, ex: 2 }); B(-W * .96, 0, -D * .94, W * .96, h * .96, D * .94, .004); g.set(PAPER, t.map(v => v * .62), { rust: 0, ex: 2 }); B(-.025, h * .55, -D * .95, .025, h * .965, D * .95, .001); g.set(PAPER, [1.05, 1, .85], { rust: 0, ex: r.i(0, 2) }); const u = r.r(-W * .7, W * .2); B(u, h * .2, D * .94, u + .09, h * .2 + .06, D * .945, 0) }
    else { const t = r.pick([OLIVE, [.75, .7, .6], YEL, c.tint2, [.4, .5, .56], [.62, .2, .14]]); g.set(PANEL, t, { rust: .6 }); B(-W * .94, 0, -D * .92, W * .94, h * .7, D * .92, .012); B(-W * .97, h * .7, -D * .95, W * .97, h * .95, D * .95, .014); g.set(STEEL, [1.2, 1.15, 1], { rust: .4 }); B(-.03, h * .58, D * .93, .03, h * .78, D * .99, .003) }
  } else { const k = kindOf = r.weighted({ locker: 4, wood: 4, ribbed: 3 }), code = r.pick(['EREB', 'STORE', 'DECK', 'SPARE', 'KEEP', 'HOLD']) + ' ' + r.i(10, 99), tall = Math.min(.1, h * .16)
    if (k === 'locker') { const t = r.pick([OLIVE, OLIVE, [.42, .5, .54], YEL, c.tint2, [.68, .64, .55]]), l = h * .76; g.set(PANEL, t, { rust: .6 }); B(-W * .95, .03, -D * .95, W * .95, l - .008, D * .95, .02); B(-W * .97, l, -D * .97, W * .97, h - .012, D * .97, .025); g.set(STEEL, DARK, { rust: .7 }); for (const a of [-1, 1]) { for (const b of [-1, 1]) for (const e of [0, h - .07]) g.box(a * W * .95, e + .035, b * D * .95, .07, .07, .07, .012); B(a * W * .55 - .03, l - .07, D * .95, a * W * .55 + .03, l + .05, D * .95 + .022, .004); B(a * W * .97 - .012, h * .4, -.09, a * W * .97 + .012, h * .43, .09, .004); g.cyl([a * (W + .025), h * .36, -.07], [a * (W + .025), h * .36, .07], .01, .01, 6) } text(g, code, 0, h * .38, D * .95 + .003, tall, t.map(v => v * .8)) }
    else if (k === 'wood') { const t = [1.35, 1.05, .72].map(v => v * r.r(.75, 1.05)), n = Math.max(3, Math.round(h / .13)), e = h / n; g.set(M.TIMBER, t.map(v => v * .35), { rust: 0 }); B(-W * .9, .02, -D * .9, W * .9, h * .97, D * .9, .002); for (let i = 0; i < n; i++) { g.set(M.TIMBER, plank(r, t, .85, 1.1), { rust: 0 }); B(-W * .97, i * e + .005, D * .9, W * .97, (i + 1) * e - .007, D * .95, .003); B(-W * .97, i * e + .005, -D * .95, W * .97, (i + 1) * e - .007, -D * .9, .003); for (const a of [-1, 1]) B(a * W * .94 - .01, i * e + .005, -D * .93, a * W * .94 + .01, (i + 1) * e - .007, D * .93, .003) }
      for (let i = 0; i < 4; i++) { g.set(M.TIMBER, plank(r, t, .85, 1.1), { rust: 0 }); B(-W * .97, h - .022, -D * .95 + i * D * .475 + .005, W * .97, h, -D * .95 + (i + 1) * D * .475 - .005, .003) } g.set(M.TIMBER, t.map(v => v * .8), { rust: 0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) B(a * W * .86 - .04, 0, b * D * .97 - .014, a * W * .86 + .04, h, b * D * .97 + .014, .004); const L = Math.hypot(W * 1.6, h * .86); g.push().move(0, h / 2, D * .97).rotZ(Math.atan2(h * .8, W * 1.55) * (r.chance(.5) ? 1 : -1)); g.box(0, 0, 0, L * .93, .07, .022, .004); g.pop() }
    else { const t = r.pick([[.2, .22, .24], [.75, .28, .12], [.24, .36, .5], [.8, .62, .2], [.7, .7, .66]]), n = Math.max(3, Math.round(w / .16)); g.set(PANEL, t.map(v => v * .85), { rust: .15 }); B(-W * .92, 0, -D * .92, W * .92, h * .82, D * .92, .03); for (let i = 0; i < n; i++) { const q = -W * .8 + (i + .5) * W * 1.6 / n; for (const b of [-1, 1]) B(q - .022, .04, b * D * .92 - .02, q + .022, h * .8, b * D * .92 + .02, .008) } g.set(PANEL, t, { rust: .15 }); B(-W * .98, h * .82, -D * .98, W * .98, h * .97, D * .98, .025); B(-W * .8, h * .965, -D * .8, W * .8, h, D * .8, .01); g.set(PAPER, [1, .92, .74], { ex: r.i(0, 2) }); const u = r.r(-W * .6, W * .2); B(u, h * .35, D * .92 + .02, u + .15, h * .35 + .11, D * .92 + .024, .001) }
  } g.pop(); g.solid = was; return kindOf
}
