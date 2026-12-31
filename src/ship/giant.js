// Halls four decks high against the hull, with a window onto space. Same kit as odd.js. In here z = 0 is the inner wall
// and z = D the hull,
// whichever side of the ship it is.
import { made } from './made.js'
import { M, V } from './geo.js'
import { boat } from './boat.js'
import { castings, container, folds } from './box.js'
import { PROPS, pipe, cable } from './props.js'
import { borer, gears, press } from './forge.js'
import { LEFT } from './street.js'
import { Dice, diceFor, numberOf } from '../lib/chance.js'

const { DIRT, BARK, MOSS, WATER, LEAF, PANEL, STEEL, RUBBER, GRATE, CERAMIC, LAMP } = M
const YEL = [1.25, .85, .2]
const DARK = [.3, .3, .3]
const O = { rust: .5, grow: .3 }
const SHINE = { rust: .08, grow: .05 }
const NAMES = ['PETREL', 'LANTERN', 'MARTLET', 'OSPREY', 'SANDPIPER', 'LITTLE AUK', 'WAGTAIL', 'STORMCOCK', 'FIELDFARE',
  'NIGHTJAR']
const PAINT = [[1.05, 1, .88], [.9, .42, .14], [.42, .58, .66], [.95, .78, .25], [.55, .6, .42], [.7, .2, .14]]

// a work light on a mast: at this height the ceiling is no use to anybody
function flood(k, x, z, yaw, sure) {
  const { c, g, r } = k
  const s = c.lampState(sure ? .95 : .6) || (sure ? 1 : 0)
  const col = r.pick([[1, .86, .62], [.8, .92, 1], [1, .72, .4]])
  g.push().move(x, 0, z).rotY(yaw)
  g.set(STEEL, DARK, O).cyl([0, 0, 0], [0, 5, 0], .05, .035, 10)
  for (let i = 0; i < 3; i++) {
    g.cyl([0, .7, 0], [Math.cos(i * 2.094) * .7, .02, Math.sin(i * 2.094) * .7], .025, .025, 7)
  }
  g.solid = false
  for (const a of [-.36, .36]) {
    g.push().move(a, 5, .1).rotX(.5)
    g.set(PANEL, YEL, O).slab(-.3, -.2, -.12, .3, .2, .08, .03)
    g.set(LAMP, s ? col : [.09, .09, .09], { ex: s }).slab(-.25, -.15, .08, .25, .15, .1, .01)
    g.pop()
  }
  g.solid = true
  g.hit(0, 1, 0, .3, 2, .3)
  if (s) c.lamp([0, 4.7, .5], col.map(v => v * 17), s, 30)
  g.pop()
}

function catwalk(k) { // stairs up the inner wall to a walkway with a control desk at the end
  const { c, g, r, W, H, inner } = k
  const n = 24
  const run = .32
  const L = n * run
  const y = n * .18
  let dir = 0
  for (const d of r.shuffle([1, -1])) {
    if (!dir && inner(d > 0 ? 1 + L / 2 : W - 1 - L / 2, L / 2 + .4, 1)) dir = d
  }
  if (!dir) return null
  // (kept unmirrored: mirrored matrices would turn faces inside out)
  g.push()
  if (dir < 0) g.move(W, 0, 0).basis([-1, 0, 0], [0, 1, 0], [0, 0, 1])
  g.pop()
  const X = u => dir > 0 ? u : W - u
  const box = (a, b, y0, y1, z0, z1, m, t, o) =>
    g.set(m, t, o).slab(Math.min(X(a), X(b)), y0, z0, Math.max(X(a), X(b)), y1, z1, .01)
  const z0 = .25
  const z1 = 1.85
  for (let i = 0; i < n; i++) {
    const a = 1 + i * run
    const h = (i + 1) * .18
    box(a, a + run + .03, h - .04, h, z0, z1, GRATE, [1, 1, 1], O)
    g.hit(X(a + run / 2), h / 2, (z0 + z1) / 2, run, h, z1 - z0)
  }
  const top = 1 + L
  const end = W - 1
  for (const z of [z0, z1]) {
    g.set(PANEL, YEL, O).tube([[X(1), .02, z], [X(top), y - .1, z]], .07, 6)
    g.tube([[X(1), 1.1, z], [X(top), y + 1.05, z]], .026, 8)
  }
  for (let i = 0; i <= 6; i++) {
    g.cyl([X(1 + L * i / 6), y * i / 6, z1], [X(1 + L * i / 6), y * i / 6 + 1.08, z1], .02, .02, 7)
  }
  box(top, end, y - .12, y, z0, z1, GRATE, [1, 1, 1], O)
  g.hit(X((top + end) / 2), y - .06, (z0 + z1) / 2, end - top, .12, z1 - z0)
  g.hit(X((top + end) / 2), y + .6, z1, end - top, 1.2, .08)
  g.hit(X(end), y + .6, (z0 + z1) / 2, .08, 1.2, z1 - z0)
  g.set(PANEL, YEL, O)
  for (const q of [.55, 1.05]) {
    g.cyl([X(top), y + q, z1], [X(end), y + q, z1], .024, .024, 8).cyl([X(end), y + q, z0], [X(end), y + q, z1], .024,
      .024, 8)
  }
  for (let a = top; a < end + .1; a += (end - top) / Math.round((end - top) / 1.6)) {
    g.cyl([X(a), y, z1], [X(a), y + 1.05, z1], .02, .02, 7)
    g.set(STEEL, DARK, O).tube([[X(a), y - .1, z1], [X(a), y - .9, z0 - .04]], .03, 6)
    g.set(PANEL, YEL, O)
  }
  g.push().move(X(end - .95), y, .2)
  PROPS.terminal(c)
  g.pop()
  c.surf([X(end - 3), y + .02, .7])
  c.surf([X(end - 6), y + .02, .6])
  const s = c.lampState(.8)
  g.solid = false
  g.set(LAMP, s ? [1, .8, .5] : [.09, .09, .09], { ex: s }).slab(X(end - .95) - .5, y + 2.5, .24, X(end - .95) + .5,
    y + 2.6, .36, .02)
  g.solid = true
  if (s) c.lamp([X(end - .95), y + 2.3, .8], [1, .8, .5], s, 9)
  // is this stretch of wall clear of the stairs
  return (u, half = 1.4) => dir > 0 ? u - half > 1 + L : u + half < W - 1 - L
}

// travelling crane under the roof, its hook at height y1
function crane(k, x, z, y1, load, rails) {
  const { g, r, W, D, H } = k
  const y = H - 3.2
  g.set(PANEL, YEL, O)
  for (const q of [2.6, D - 1.6]) {
    g.slab(.3, y - .3, q - .2, W - .3, y + .3, q + .2, .03)
    g.set(STEEL, [.75, .73, .7], O)
    for (let a = 4; a < W; a += 8) g.slab(a - .12, y + .3, q - .12, a + .12, H, q + .12, .02)
    g.set(PANEL, YEL, O)
  }
  if (rails) return y
  for (const s of [-.8, .8]) {
    g.slab(x + s - .18, y + .3, 2.2, x + s + .18, y + 1.1, D - 1.2, .03)
  }
  g.set(PANEL, [.4, .42, .4], O).slab(x - 1.1, y + .9, z - .7, x + 1.1, y + 1.7, z + .7, .05)
  g.set(STEEL, DARK, O).cyl([x - .7, y + .8, z], [x + .7, y + .8, z], .34, .34, 18)
  g.set(STEEL, [.4, .4, .4], SHINE)
  for (const a of [-.16, .16]) {
    g.cyl([x + a, y + .8, z], [x + a, y1 + .9, z], .018, .018, 6, false)
  }
  g.set(PANEL, YEL, O).slab(x - .3, y1 + .45, z - .18, x + .3, y1 + 1, z + .18, .05)
  g.set(STEEL, DARK, SHINE).tube([[x, y1 + .5, z], [x, y1 + .2, z], [x + .16, y1 + .02, z], [x, y1 - .1, z], [x - .16,
    y1 + .06, z]], .05, 9)
  if (load) {
    g.push().move(x, y1 - .1, z)
    load()
    g.pop()
  }
}

function engine(g, tint) { // about two metres of rocket engine, hanging nose up
  g.set(STEEL, tint, O).lathe(0, -2.9, 0, [[.95, 0], [.9, .1], [.62, .8], [.34, 1.35], [.3, 1.55], [.5, 1.75], [.52,
    2.3], [.3, 2.5], [0, 2.6]], 30)
  g.set(STEEL, [1.7, .9, .5], SHINE)
  for (let i = 0; i < 7; i++) {
    const a = i * .9
    g.tube([[Math.cos(a) * .5, -.6, Math.sin(a) * .5], [Math.cos(a) * .68, -1.1, Math.sin(a) * .68], [
      Math.cos(a + .4) * .36,
      -1.6,
      Math.sin(a + .4) * .36
    ]], .035, 7)
  }
  g.set(STEEL, DARK).cyl([0, -.4, 0], [0, 0, 0], .05, .05, 8)
  for (const s of [-1, 1]) {
    g.set(PANEL, [.8, .3, .12], O).blob(s * .55, -.75, .1, .2, .28, .2, 14, 0)
  }
}

// what a small ship is held by: a pedestal bolted to the deck, a ram, and a padded cradle, let go
function stand(g, x, s) {
  g.push().move(x, 0, s * 2.2)
  if (s < 0) g.rotY(Math.PI)
  g.solid = false
  g.set(STEEL, [.62, .6, .56], O).slab(-.55, 0, -.55, .55, .035, .55, .008)
  for (const a of [-.46, .46]) {
    for (const b of [-.46, .46]) g.cyl([a, .035, b], [a, .075, b], .035, .035, 6)
  }
  g.set(PANEL, YEL, O).slab(-.36, .035, -.32, .36, 1.05, .32, .03).slab(-.4, 1.0, -.36, .4, 1.1, .36, .02)
  for (const a of [-1, 1]) {
    g.slab(a * .36 - (a < 0 ? .05 : 0), .035, -.4, a * .36 + (a > 0 ? .05 : 0), .42, .4, .012)
  }
  for (let i = 0; i < 5; i++) {
    g.push().move(-.28 + i * .14, .2, .326).rotZ(-.6)
    g.set(M.CERAMIC, [.05, .05, .05], O).slab(-.025, -.12, 0, .025, .12, .004, 0)
    g.pop()
  }
  g.set(STEEL, DARK, O).slab(-.24, .5, .32, .24, .86, .335, .006)
  g.set(M.CERAMIC, [.85, .84, .8], O).cyl([.1, .7, .33], [.1, .7, .36], .07, .07, 18)
  g.set(RUBBER, [.2, .2, .2], O).tube([[-.14, .62, .33], [-.2, .5, .5], [-.3, .9, .46], [-.16, 1.35, .2]], .022, 7)
  g.set(PANEL, [.4, .42, .4], O).cyl([0, 1.08, 0], [0, 1.85, .48], .15, .14, 18).cyl([0, 1.82, .46], [0, 1.9, .51], .17,
    .17, 18)
  g.set(STEEL, [1.25, 1.25, 1.25], SHINE).cyl([0, 1.85, .48], [0, 2.5, .89], .085, .085, 16)
  g.push().move(0, 2.55, .92).rotX(.5)
  g.set(STEEL, DARK, O).slab(-.62, -.05, -.3, .62, .02, .3, .015).cyl([-.2, -.1, 0], [.2, -.1, 0], .09, .09, 14)
  g.set(RUBBER, [.16, .16, .16], O)
  for (let i = 0; i < 4; i++) {
    g.slab(-.6 + i * .305, .02, -.28, -.32 + i * .305, .09, .28, .02)
  }
  g.pop()
  g.solid = true
  g.pop()
}

// what all of them share: the window light, masts, markings, things along the walls
function common(k, mid) {
  const { c, g, r, W, D, T } = k
  const clear = catwalk(k)
  for (const f of [.27, .73]) c.lamp([W * f, 8, D - 2.4], [2.2, 3, 4.4], 1, 28)
  flood(k, W - 3.2, D * .45, -Math.PI / 2, 1)
  flood(k, 3.2, D * .5, Math.PI / 2, 1)
  k.room.type === 'dock'
    ? flood(k, W * r.pick([.4, .6]), D - 1.5, Math.PI)
    : flood(k, k.mast ?? W * r.pick([.42, .6]), 2.9, 0, 1)
  g.solid = false
  g.set(PANEL, YEL, { rust: .6, grow: .12 })
  const [x0, x1, z0, z1] = mid
  for (const z of [z0, z1]) g.slab(x0, 0, z - .06, x1, .008, z + .06, .002)
  for (const x of [x0, x1]) g.slab(x - .06, 0, z0, x + .06, .008, z1, .002)
  g.solid = true
  let i = 0
  k.each((u, j, side) => {
    const w = side === k.innerSide
    if (side === k.hull ||
      !w && k.room.type === 'works' /* the wall of gears stands there, also where no hull is behind it */ &&
        side[0] === k.innerSide[0] ||
      w && clear && !clear(u))
    {
      return
    }
    const t =
      [PROPS.lockers, PROPS.workbench, PROPS.shelf, PROPS.breaker, PROPS.crates, PROPS.toolchest, PROPS.pipes,
        PROPS.workbench][i++ % 8]
    if (r.chance(.72)) t(c)
  })
}

const bend = (P, n) => { // smooth line through three or four points
  const at = t => {
    let q = P.map(p => [...p])
    while (q.length > 1) {
      q = q.slice(1).map((b, i) => b.map((v, j) => q[i][j] + (v - q[i][j]) * t))
    }
    return q[0]
  }
  return Array.from({ length: n }, (_, i) => at(i / (n - 1)))
}

// Foliage draws from its own random stream, so a phone can have less of it without moving a tree.
const own = k => k.fol ||= diceFor('leaves', k.room.seed)

const leafy = (k, f) => {
  const was = k.g.rng
  k.g.rng = own(k)
  f(k.g, own(k))
  k.g.rng = was
}

// read from below as a crown
const tuft = (k, p, n, s, tint, up = .5) =>
  leafy(k, (g, r) => {
    if (g.low) {
      n = Math.ceil(n * .6)
      s *= 1.2
    }
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r.r(-.4, .4)
      const L = s * r.r(.7, 1.25)
      g.set(LEAF, tint.map(t => t * r.r(.8, 1.9)), { rust: r.f() * .8 })
      twig(g, r, [p[0] + r.r(-.3, .3) * s, p[1] + r.r(-.2, .25) * s, p[2] + r.r(-.3, .3) * s], [Math.cos(a),
        r.r(-.3, 1) * up * 2, Math.sin(a)], L)
    }
  })

// leaves in turn left and right of a line nobody can see, one at the end: as cheap as a single large leaf
function twig(g, r, p, d, L) {
  d = V.norm(d)
  const s = V.norm(V.cross(d, [0, 1, .01]))
  const n = g.low ? 4 : 6
  g.flat = true
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const z = i === n - 1 ? 0 : i & 1 ? 1 : -1
    const l = L * r.r(.42, .6)
    g.leaf(V.add(p, V.add(V.mul(d, L * (.1 + t * .6)), [0, -.22 * L * t * t, 0])),
      V.add(V.mul(s, z * .95), V.add(V.mul(d, .75), [0, r.r(-.35, .15), 0])), l, l * r.r(.48, .62), 1, 2, .5 + t * .4)
  }
  g.flat = false
}

const rosette = (k, x, z, s, tint) =>
  leafy(k, (g, r) => {
    const n = g.low ? 6 : 9
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r.r(-.3, .3)
      const L = s * r.r(.6, 1.1)
      g.set(LEAF, tint.map(t => t * r.r(.7, 1.25)), { rust: r.f() * .7 }).leaf([x, .03, z], [Math.cos(a), r.r(.7, 2),
        Math.sin(a)], L, L * .36, 1.9, 4, 1)
    }
  })

export const grass = (k, x, y, z, n, s) =>
  leafy(k, (g, r) => {
    if (g.low) n = Math.ceil(n * .6)
    const t = r.pick([[.42, .7, .25], [.55, .7, .22], [.35, .6, .3], [.7, .65, .3]])
    for (let i = 0; i < n; i++) {
      const a = r.r(0, 6.283)
      const q = r.f() * s * .35
      const L = s * r.r(.6, 1.2)
      g.set(LEAF, t.map(v => v * r.r(.7, 1.25)), { rust: r.f() }).leaf([x + Math.cos(a) * q, y - .02,
        z + Math.sin(a) * q], [Math.cos(a), r.r(1.6, 3.4), Math.sin(a)], L, L * .06 + (g.low ? .02 : .012), 1, 2, 1)
    }
  })

// a tree that has had a century and four decks of headroom
export function elder(k, x, z, h, old) {
  const { c, g, r, W, D } = k
  const R = old ? .85 : .5
  const lean = [r.r(-1.4, 1.4), r.r(-1, 1)]
  const tint = r.pick([[1, 1, .9], [1.25, 1.1, .9], [.8, .85, .75]])
  const cl = (v, m) => Math.max(1, Math.min(m - 1, v))
  const leaf = r.pick([[.4, .72, .25], [.5, .7, .2], [.3, .62, .28], [.75, .5, .18]])
  const trunk = bend([[x, 0, z], [x + lean[0] * .2, h * .35, z - lean[1] * .4], [x + lean[0], h * .72, z + lean[1]]],
    14)
  const top = trunk[13]
  // moss climbs from the damp foot, higher on one side, and leaves bark bare above
  const n0 = g.n
  const side = own(k).r(0, 6.283)
  g.set(BARK, tint, { grow: .5 }).stem(trunk, t => R * (1 - .55 * t) + R * .8 * Math.exp(-t * 11), { seg: 44,
    n: old ? 7 : 5 })
  for (let i = n0; i < g.n; i++) {
    const y = g.pos[i * 3 + 1]
    const t = Math.min(1, y / (h * .5))
    const q = Math.cos(Math.atan2(g.nor[i * 4 + 2], g.nor[i * 4]) - side)
    g.mat[i * 4 + 2] = 255 * Math.max(.1, .62 - t * .5 + q * .14)
  }
  g.hit(x, 1.5, z, R * 2.1, 3, R * 2.1)
  const n = old ? 9 : 6
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + r.r(-.25, .25)
    const L = r.r(1.8, old ? 4.6 : 3)
    g.set(BARK, tint, { grow: .9 }).tube(
      bend([[x + Math.cos(a) * R * .4, 1, z + Math.sin(a) * R * .4], [x + Math.cos(a) * L * .45, .35,
        z + Math.sin(a) * L * .45], [x + Math.cos(a + .3) * L, -.08, z + Math.sin(a + .3) * L]], 9),
      t => R * .33 * (1.12 - t),
      9
    )
  }
  const m = old ? 17 : 11
  g.solid = false
  for (let i = 0; i < m; i++) {
    const a = i * 2.4 + r.r(-.3, .3)
    const s = trunk[7 + i % 7]
    const L = r.r(2.6, old ? 7.5 : 5)
    const e = [cl(s[0] + Math.cos(a) * L, W), Math.min(k.H - 1.6, s[1] + r.r(1.4, 5)), cl(s[2] + Math.sin(a) * L, D)]
    const P = bend([s, [(s[0] + e[0]) / 2, s[1] + r.r(.2, 1), (s[2] + e[2]) / 2], e], 9)
    g.set(BARK, tint, { grow: .3 }).tube(P, t => R * .3 * (1.1 - t), 8)
    // where a bird can sit
    for (const j of [2, 4, 6]) {
      ;(c.perch ||= []).push(g.pt([P[j][0], P[j][1] + R * .3 * (1.1 - j / 8) - .004, P[j][2]]))
    }
    for (let j = 3; j < 9; j++) {
      const q = P[j]
      tuft(k, [q[0], q[1] + .15, q[2]], j > 5 ? 14 : 8, (j > 5 ? 1.25 : 1) * r.r(.8, 1.2), leaf)
      if (r.chance(old ? .16 : .1)) c.vine(q, r.r(1, 4))
    }
  }
  for (let j = 10; j < 14; j++) tuft(k, trunk[j], 10, 1.2, leaf)
  g.solid = true
  return top
}

export const GIANT = {
  arbor(k) { // a forest, planted for people who would never see one
    const { c, g, r, W, D, H } = k
    k.turn(() => {
      catwalk(k)
      const py = [r.r(5, 7), r.r(6.5, 8.5), r.r(5, 7)]
      const path = x => {
        const t = x / W * 2
        const i = Math.min(1, Math.floor(t))
        const f = t - i
        return py[i] + (py[i + 1] - py[i]) * f * f * (3 - 2 * f)
      }
      // one step of the boardwalk: three weathered planks on two beams, with gaps between them. Little moss, or it
      // cannot be told from the ground. Square edges: nobody sees 6 mm from up there, and it is a quarter of the
      // triangles
      const br = diceFor('boardwalk', k.room.seed)
      const boards = (w, l, turn, old, t) => {
        r.f()
        const was = g.rng
        g.rng = br
        if (turn) g.push().rotY(Math.PI / 2)
        const n = 3
        const d = w / n
        g.set(M.TIMBER, [.5, .42, .34], { rust: 0, grow: .3 })
        for (const z of [-l * .34, l * .34]) {
          g.slab(-w / 2 - .05, 0, z - .045, w / 2 + .05, .035, z + .045, 0)
        }
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + d * i
          const s = t * br.r(.82, 1.12)
          const e = br.r(-.05, .03)
          const grey = br.r(0, 1)
          if (old && i === 1 && br.chance(.6)) continue
          g.set(M.TIMBER, [1.12 - grey * .3, .88 - grey * .1, .64 + grey * .08].map(v => v * s), { rust: 0,
            grow: old ? .42 : .2 }).slab(x + .012, .035, -l / 2 + e, x + d - .012, .068 + br.r(-.004, .006), l / 2 + e,
              0)
        }
        if (turn) g.pop()
        g.rng = was
      }
      for (let x = 1.6; x < W - 1.2; x += .82) {
        const z = path(x)
        g.push().move(x, 0, z).rotY(r.r(-.12, .12))
        const old = r.chance(.12)
        const t = [0, 0, 0].map(() => r.r(.75, 1.1))
        boards(.68, 1.9, false, old, t[0])
        g.pop()
      }
      const bx = W * r.r(.42, .58)
      for (let z = path(bx) + 1.3; z < D - 2.4; z += .78) {
        g.push().move(bx, 0, z).rotY(r.r(-.1, .1))
        boards(.6, 1.4, true, false, 1)
        g.pop()
      }
      const side = r.chance(.5) ? 1 : -1
      const px = bx + side * W * .23
      const pz = D - 5
      const free = (x, z, m) =>
        Math.abs(z - path(x)) > 1.3 + m && Math.abs(x - bx) > 1 + m && Math.hypot((x - px) / 1.35, z - pz) > 3 + m &&
        z > 3.2 && x > 1.4 && x < W - 1.4 && z < D - 1.2
      {
        g.solid = false
        const n = 26
        const P = []
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.283
          const q = 2.7 + .35 * Math.sin(a * 3 + 1)
          P.push([px + Math.cos(a) * q * 1.35, .1, pz + Math.sin(a) * q])
        }
        g.set(WATER, [1, 1, 1], { rust: 0, grow: 0 })
        for (let i = 0; i < n; i += 1) {
          const a = P[i]
          const b = P[(i + 1) % n]
          const o = [px, .1, pz]
          g.quad(b, a, o, o, [0, 1, 0], [b[0], b[2], a[0], a[2], px, pz, px, pz])
        }
        for (let i = 0; i < 44; i++) {
          const a = i / 44 * 6.283 + r.r(-.05, .05)
          const q = 2.78 + .35 * Math.sin(a * 3 + 1)
          const s = r.r(.14, .34)
          g.set(r.chance(.4) ? MOSS : DIRT, [1, 1, .95].map(v => v * r.r(1, 1.7)), { rust: 0, grow: .8 }).blob(
            px + Math.cos(a) * q * 1.35,
            .04,
            pz + Math.sin(a) * q,
            s,
            s * .6,
            s * r.r(.7, 1),
            9,
            .2
          )
          if (i % 3 === 0) {
            grass(k, px + Math.cos(a) * (q + .3) * 1.35, 0, pz + Math.sin(a) * (q + .3), 14, r.r(.6, 1.2))
          }
        }
        for (let i = 0; i < 12; i++) {
          const a = r.r(0, 6.283)
          const q = r.r(.6, 2.2)
          g.set(LEAF, [.4, .75, .3], { rust: r.f() * .5 }).cyl([px + Math.cos(a) * q * 1.3, .1, pz + Math.sin(a) * q], [
            px + Math.cos(a) * q * 1.3,
            .112,
            pz + Math.sin(a) * q
          ], r.r(.1, .24), r.r(.1, .24), 12)
        }
        g.solid = true
      }
      for (let i = 0; i < 9; i++) {
        const x = W * (i + .5) / 9
        ;(c.perch ||= []).push([...g.pt([x, .05, path(x)]), 1])
      }
      for (const z of [.4, .7]) {
        c.perch.push([...g.pt([bx, .05, path(bx) + (D - 3 - path(bx)) * z]), 1])
      }
      c.perch.push([...g.pt([bx + .7, .95, D - 2.47]), 2])
      // to pick beside the path
      {
        let n = 0
        for (let i = 0; i < 9 && n < 4; i++) {
          const h = numberOf('stepping stone', k.room.seed, i)
          const x = W * (i + .2) / 9
          const s = h & 1 ? 1 : -1
          const z = path(x) + s * 1.45
          if ((h >> 3) % 5 < 4 && x > 1.2 && free(x, z, 0)) {
            n++
            c.use('plot', [x, .02, z], { wild: (h >> 6) % 3 ? 'strawberry' : 'tomato' })
          }
        }
      }
      c.use('pond', [px, .1, pz])
      g.push().move(bx - side * 1.75, 0, D - 2.25)
      {
        const was = g.rng
        const wr = c.r
        g.rng = c.r = diceFor('rods in the garden', k.room.seed)
        LEFT.rods(c, g, c.r)
        g.rng = was
        c.r = wr
      }
      g.pop()
      const tr = [[px - side * 1.2, 4.2, 0], [bx - side * W * r.r(.2, .27), D - r.r(5, 6.5), 1], [bx + side * W * .4,
        D - r.r(4, 6), 0], [bx - side * W * .42, D - 4, 0]]
      for (const [x, z, old] of tr) {
        let X = Math.max(2.6, Math.min(W - 2.6, x))
        let Z = z
        for (let q = 0; q < 14 && !free(X, Z, old ? .9 : .5); q++) Z += Z < path(X) ? -.3 : .3
        if (!free(X, Z, .3)) continue
        g.solid = false
        g.set(DIRT, [1, 1, 1], { grow: 1 }).blob(X, 0, Z, old ? 3 : 2, .3, old ? 2.6 : 1.8, 18, .12, true)
        g.solid = true
        elder(k, X, Z, old ? r.r(14, 16) : r.r(9, 13), old)
        if (old) c.use('look', [X, 1.4, Z - 1.1], { what: 'elder', label: 'The oldest tree' })
      }
      g.solid = false
      for (let i = Math.round(W * D * .75); i--;) {
        const x = r.r(1, W - 1)
        const z = r.r(3, D - 1)
        const s = r.r(.3, .85)
        const kind = r.f()
        const n = r.i(9, 16)
        const ok = free(x, z, 0)
        if (!ok) continue
        if (kind < .8) {
          grass(k, x, 0, z, n, s)
        } else if (kind < .975) {
          rosette(k, x, z, s * .75, [.4, .7, .28])
        } else {
          c.plant([x, 0, z], s, r.pick(['fern', 'bulb', 'shroom']))
        }
      }
      g.solid = true
      // facing the window
      {
        const z = D - 2.1
        g.push().move(bx, 0, z)
        g.set(M.TIMBER, [1.5, 1.2, .9], { rust: 0, grow: .3 })
        for (let i = 0; i < 4; i++) {
          g.slab(-.95, .44, -.3 + i * .15, .95, .48, -.17 + i * .15, .012)
        }
        g.push().move(0, .5, -.36).rotX(-.2)
        for (let i = 0; i < 3; i++) {
          g.slab(-.95, .08 + i * .15, -.03, .95, .2 + i * .15, .01, .012)
        }
        g.pop()
        g.set(STEEL, DARK, O)
        for (const x of [-.75, .75]) {
          g.slab(x - .03, 0, -.28, x + .03, .44, .28, .01)
          g.slab(x - .03, .4, -.4, x + .03, .95, -.34, .01)
        }
        g.hit(0, .24, 0, 1.9, .48, .66)
        g.pop()
        c.surf([bx + .6, .49, z])
        c.surf([bx - .6, .49, z])
        c.use('seat', [bx, .6, z], { what: 'gardenseat', f: [0, 0, 1] })
      }
      g.solid = false
      for (const z of [D * .3, D * .7]) {
        pipe(c, [[.4, H - 1.3, z], [W - .4, H - 1.3, z]], .07, [.55, .75, .7])
        for (let x = 2; x < W - 1; x += 2.6) {
          g.set(STEEL, [1.5, 1.1, .6], O).cyl([x, H - 1.36, z], [x, H - 1.55, z], .025, .06, 8)
        }
      }
      g.solid = true
      const n = 3
      for (let i = 0; i < n; i++) {
        const x = W * (i + .5) / n
        const z = D * .5
        const s = i === 1 ? 1 : c.lampState(.7)
        const y = 10.8
        g.solid = false
        g.set(STEEL, DARK, O)
        for (const a of [-1, 1]) {
          g.cyl([x + a * 1.3, y + .1, z], [x + a * 1.3, H, z], .02, .02, 6)
        }
        const ring = Array.from({ length: 25 },
          (_, j) => [x + Math.cos(j / 12 * Math.PI) * 1.5, y, z + Math.sin(j / 12 * Math.PI) * 1.5])
        g.tube(ring.map(p => [p[0], p[1] + .13, p[2]]), .13, 8)
        g.set(LAMP, s ? [1, .88, .62] : [.09, .09, .09], { ex: s }).tube(ring, .09, 8)
        g.solid = true
        if (s) c.lamp([x, y - .5, z], [66, 56, 37], s, 34)
      }
      for (const [x, z] of [[W * .16, path(W * .16) - 1.4], [bx - 1.5, path(bx) + 2.2], [W * .84, path(W * .84) - 1.4],
        [bx + 2.6, D - 1.9]])
      {
        const s = c.lampState(.85)
        g.set(STEEL, DARK, O).cyl([x, 0, z], [x, 2.9, z], .05, .035, 10)
        g.hit(x, 1, z, .16, 2, .16)
        g.solid = false
        g.lathe(x, 3.32, z, [[.03, .16], [.26, 0], [.27, .02], [.03, .2]], 16)
        g.set(LAMP, s ? [1, .8, .5] : [.09, .09, .09], { ex: s }).blob(x, 3.12, z, .15, .19, .15, 14, 0)
        g.solid = true
        if (s) c.lamp([x, 3, z], [5.2, 4, 2.3], s, 16)
      }
      for (const f of [.27, .73]) c.lamp([W * f, 7, D - 2.4], [2.2, 3, 4.4], 1, 28)
    })
  },
  dock(k) {
    const { c, g, r, W, D } = k
    const name = r.pick(NAMES)
    const col = r.pick(PAINT)
    const state = r.weighted({ whole: 5, stripped: 3, gone: 2 })
    const cz = D / 2 + 1.2
    const cx = W / 2
    k.turn(() => {
      common(k, [cx - 9.5, cx + 9.5, cz - 5, cz + 5])
      g.push().move(cx, 0, cz)
      if (r.chance(.5)) g.rotY(Math.PI)
      // it left. When, nobody wrote down
      if (state !== 'gone') {
        boat(k, col, name, state, r.pick(PAINT.filter(p => p !== col)))
        c.use('look', [1.4, 1.5, -3.4], { what: state === 'whole' ? 'ship' : 'wreck',
          label: `The ${name[0] + name.slice(1).toLowerCase()}`, name })
      } else {
        for (const x of [-4, 3.8]) {
          for (const s of [-1, 1]) {
            stand(g, x, s)
            g.hit(x, 1, s * 2.2, .8, 2, .8)
          }
        }
        g.set(CERAMIC, [.03, .03, .03], { rust: 0, grow: .2 })
        g.solid = false
        for (let i = 0; i < 9; i++) {
          g.blob(-7 + r.r(-1.4, 1.4), 0, r.r(-1, 1), r.r(.5, 1.6), .008, r.r(.4, 1.1), 14, .2, true)
        }
        g.solid = true
        for (let i = 0; i < 4; i++) {
          cable(c, [r.r(-3, 3), .03, r.r(-2, 2)], [r.r(-3, 3), .03, r.r(-2, 2)], .02, .035)
        }
        c.use('look', [0, .8, 0], { what: 'berth', label: 'An empty berth' })
      }
      g.pop()
      const x = state === 'stripped' ? cx + (r.chance(.5) ? -1 : 1) * 5.8 : r.r(6, W - 6)
      const z = state === 'stripped' ? cz : r.r(5, D - 4)
      crane(k, x, z, state === 'stripped' ? 9.4 : r.r(9, 10.5),
        state === 'stripped' ? () => engine(g, [.8, .78, .74]) : null)
      for (let i = r.i(2, 4); i--;) {
        const a = r.pick([r.r(3, cx - 10), r.r(cx + 10, W - 3)])
        g.push().move(a, 0, r.r(4.5, D - 3)).rotY(r.r(0, 6))
        PROPS.crates(c)
        g.pop()
      }
    })
  },
  cargobay(k) { // containers in rows, stacked as high as the crane could reach
    const { c, g, r, W, D } = k
    const L = 6.1
    k.turn(() => {
      // land: kept clear for the crane. lift: a stack with one more on top, which src/game/crane.js can bring down
      const rows = Math.floor((D - 5.2) / 4)
      const n = Math.floor((W - 7) / (L + .9))
      const home = r.i(0, rows * n - 1)
      const x0 = (W - n * (L + .9)) / 2 + .45
      const mid = (n - 1) / 2
      const land =
        [...Array(n).keys()].filter(i => i !== home).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0] ?? -1
      const last = [...Array(rows * n).keys()].filter(q => q >= n && q !== home)
      const lift = land >= 0 && last.length ? r.pick(last) : -1
      const high = r.i(1, 3)
      if (lift >= 0) {
        const px = x0 + land * (L + .9) + L / 2
        k.mast = px > W / 2 ? px + 3.7 : px - 3.7
      }
      common(k, [2.4, W - 2.4, 3.2, D - 1.4])
      const box = (y, t, code) => {
        g.push()
        if (r.chance(.5)) g.move(L, 0, 2.5).rotY(Math.PI)
        container(g, r, y, t, code)
        g.pop()
      }
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < n; i++) {
          const at = j * n + i
          const m = at === home || at === land && lift >= 0
            ? 0
            : at === lift
            ? high
            : r.weighted({ 0: 1.4, 1: 2, 2: 2.6, 3: 1.6, 4: .7 })
          const x = x0 + i * (L + .9)
          const z = 3.7 + j * 4
          g.push().move(x + r.r(-.12, .12), 0, z)
          if (j * n + i === home) { // one stands open, and somebody has been living in it
            const t = [.35, .5, .42]
            g.set(PANEL, t, O).slab(0, 0, 2.42, L, 2.6, 2.5, .02).slab(0, 0, 0, .08, 2.6, 2.5, .02).slab(L - .08, 0, 0,
              L, 2.6, 2.5, .02).slab(0, 2.52, 0, L, 2.6, 2.5, .02).slab(0, 0, 0, 1.6, 2.6, .08, .02).slab(L - 1.6, 0, 0,
                L, 2.6, .08, .02)
            {
              const was = [g.rng, g.solid]
              const e = .04
              g.rng = new Dice(r.i(0, 1e9))
              g.solid = false
              g.set(PANEL, t.map(v => v * .82), O)
              for (const x of [-e, L + e - .13]) {
                for (const z of [-e, 2.5 + e - .13]) g.slab(x, 0, z, x + .13, 2.61, z + .13, .01)
              }
              for (const [u, v] of [[0, .13], [2.5, 2.605]]) {
                g.slab(0, u, 2.5, L, v, 2.5 + e, .004).slab(-e, u, 0, 0, v, 2.5, .004).slab(L, u, 0, L + e, v, 2.5,
                  .004).slab(0, u, -e, u ? L : 1.6, v, 0, .004)
                if (!u) g.slab(L - 1.6, u, -e, L, v, 0, .004)
              }
              g.set(PANEL, t, O)
              for (const w of [[.09, -e, 1.6, -e], [L - 1.6, -e, L - .09, -e], [L - .09, 2.5 + e, .09, 2.5 + e], [-e,
                2.41, -e, .09], [L + e, .09, L + e, 2.41]])
              {
                folds(g, ...w, .13, 2.5)
              }
              castings(g, -e, -e, L + e, 2.5 + e, 0, 2.61)
              ;[g.rng, g.solid] = was
            }
            g.set(BARKED, [1.2, .9, .6], O).slab(.08, 0, .08, L - .08, .04, 2.42, .01)
            for (const [a, b, d, e] of [[L / 2, 2.46, L, .1], [.04, 1.25, .1, 2.5], [L - .04, 1.25, .1, 2.5], [.8, .04,
              1.6, .1], [L - .8, .04, 1.6, .1]])
            {
              g.hit(a, 1.3, b, d, 2.6, e)
            }
            g.push().move(1.72, .04, 2.35).rotY(Math.PI)
            PROPS.bedroll(c)
            g.pop()
            g.push().move(L - 1.42, .04, 2.36).rotY(Math.PI)
            made('wood', PROPS.cabinet, [c])
            g.pop()
            g.set(LAMP, [1, .62, .3], { ex: 1 }).blob(L / 2, 2.2, 1.6, .09, .12, .09, 12, 0)
            c.lamp([L / 2, 2.05, 1.5], [1.2, .75, .36], 1, 9)
            c.surf([L / 2, .06, 2])
            c.surf([L / 2 + .7, .06, 1.8])
            c.use('look', [L / 2, 1.2, 2.3], { what: 'container', label: 'Marks on the wall' })
          } else {
            for (let q = 0; q < m; q++) {
              g.push().move(q ? r.r(-.1, .1) : 0, 0, q ? r.r(-.08, .08) : 0)
              box(q * 2.62, r.pick(PAINT), `${r.pick(['EREB', 'HAUL', 'FARM', 'COLD', 'SEED'])} ${r.i(1000, 9999)}`)
              g.pop()
            }
          }
          if (m) g.hit(L / 2, m * 1.31, 1.25, L, m * 2.62, 2.5)
          g.pop()
        }
      }
      const x = r.r(7, W - 7)
      const z = r.r(5.5, D - 4)
      if (lift < 0) {
        crane(k, x, z, 11.2)
      } else {
        const y = crane(k, x, z, 11.2, null, true)
        const cell = q => [x0 + (q % n) * (L + .9) + L / 2, 3.7 + (q / n | 0) * 4 + 1.25]
        const [px, pz] = cell(land)
        const [ax, az] = cell(lift)
        g.solid = false
        g.set(PANEL, YEL, { rust: .5, grow: .3 })
        for (const q of [-1, 1]) {
          g.slab(px - 3.35, 0, pz + q * 1.55 - .06, px + 3.35, .008, pz + q * 1.55 + .06, .002).slab(
            px + q * 3.35 - .06,
            0,
            pz - 1.55,
            px + q * 3.35 + .06,
            .008,
            pz + 1.55,
            .002
          )
        }
        for (let q = -3; q < 3; q++) {
          g.push().move(px + q + .5, 0, pz).rotY(.7)
          g.slab(-.9, 0, -.05, .9, .007, .05, .001)
          g.pop()
        }
        const u = px + (px > W / 2 ? -3.7 : 3.7)
        const v = 2.75
        g.set(RUBBER, [.6, .6, .6], O).cyl([u, 1.42, v], [u, y, v], .014, .014, 6, false)
        g.push().move(u, 1.22, v).rotY(Math.PI + r.r(-.3, .3))
        g.set(PANEL, YEL, { rust: .4, grow: .1 }).slab(-.07, -.2, -.05, .07, .2, .05, .02)
        for (let q = 0; q < 4; q++) {
          g.set(PANEL, [[.1, .5, .2], [.1, .1, .1], [.1, .1, .1], [.8, .1, .06]][q], SHINE).cyl([0, .13 - q * .085,
            .05], [0, .13 - q * .085, .068], .024, .022, 12)
        }
        g.set(STEEL, DARK, O).tube([[-.05, .2, 0], [0, .28, 0], [.05, .2, 0]], .008, 6)
        g.pop()
        g.solid = true
        c.use('crane', [u, 1.22, v], {
          rig: { y: g.pt([0, y, 0])[1], at: g.pt([ax, high * 2.62 + .05, az]), pad: g.pt([px, 0, pz]),
            park: g.pt([x, 11.4, z]), z: [g.pt([0, 0, 2.2])[2], g.pt([0, 0, D - 1.2])[2]],
            flip: k.room.open === 'z0' ? 1 : 0 }
        })
      }
    })
  },
  // the biggest machines on the ship: a press, a wall of gears, and something that used to eat asteroids
  works(k) {
    const { c, g, r, W, D, H } = k
    k.turn(() => {
      common(k, [3, W - 3, 3.4, D - 1.6])
      const z = D / 2 + 1
      {
        const x = W * .24
        const y = r.r(3.2, 5.4)
        const t = r.pick([[.42, .56, .46], [.46, .54, .6], [.72, .5, .2]])
        press(c, x, z, y, t)
        c.use('look', [x, 1.4, z - 2.5], { what: 'press', label: 'The press' })
      }
      gears(c, W * .53, D - 2.6)
      {
        const x = W * .78
        const zz = Math.min(D - 7.4, D / 2 - 1.2) + .6
        borer(c, x, zz)
        c.use('look', [x + 1, 1.5, zz - 2.4], { what: 'borer', label: 'Teeth' })
      }
      const x = r.r(W * .4, W * .6)
      crane(k, x, D * .4, r.r(8.5, 10), () => {
        g.set(STEEL, [.9, .88, .84], O).cyl([0, -.35, -1.3], [0, -.35, 1.3], .3, .3, 20)
        g.set(RUBBER, [1, 1, 1]).tube([[0, 0, 0], [0, -.1, -.8], [.32, -.35, -.8], [0, -.68, -.8], [-.32, -.35, -.8], [
          0,
          -.1,
          -.8
        ]], .025, 6)
      })
      for (let i = 0; i < 3; i++) {
        g.push().move(r.r(4, W - 4), 0, r.r(3.6, 4.6)).rotY(r.r(0, 6))
        PROPS.crates(c)
        g.pop()
      }
    })
  }
}

const BARKED = M.TIMBER
