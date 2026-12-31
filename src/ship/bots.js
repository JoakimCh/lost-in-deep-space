// The ship's own hands: a floor scrubber, a gardener, a welder that lives on the wall, and the hatches they come out
// of.
// Shapes only, and where they belong. They move in game/robots.js. Unlike everything people brought along they are
// white, smooth and looked after.
import { M, curve } from './geo.js'
import { text } from './signs.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { STEEL, RUBBER, FABRIC, LAMP, GLOW, CERAMIC } = M
const O = { rust: .04, grow: .02 }
const SHELL = [.93, .93, .9]
const S2 = { ...O, ex: 2 }
const GREY = [.62, .64, .66]

// low and round: brushes under a dark skirt, a white shell, and a sensor that sees all the way round
export function scrubber(g, on = 1) {
  const BLACK = [.035, .038, .042]
  const LIT = { ex: on }
  const L = on ? LAMP : RUBBER
  const green = on ? [.4, 1, .6] : [.12, .13, .13]
  // brush, and the skirt that keeps the water in
  g.set(FABRIC, [.5, .52, .5], O).cyl([0, .004, 0], [0, .035, 0], .272, .25, 32, false)
  g.set(CERAMIC, BLACK, S2).lathe(0, .03, 0, [[.2, 0], [.268, .004], [.272, .055], [.25, .07]], 36)
  // a dark band all the way round
  g.set(CERAMIC, SHELL, S2).lathe(0, .1, 0, [[.236, -.004], [.262, .01], [.264, .08], [.25, .125], [.215, .152], [.1,
    .163], [0, .165]], 36)
  g.set(CERAMIC, BLACK, S2).lathe(0, .1, 0, [[.2645, .03], [.2665, .032], [.2665, .06], [.2645, .062]], 36)
  g.set(L, green, LIT)
  for (let i = -3; i < 3; i++) {
    const a = i * .11
    const b = a + .11
    g.quad([Math.sin(a) * .2675, .143, Math.cos(a) * .2675], [Math.sin(b) * .2675, .143, Math.cos(b) * .2675], [
      Math.sin(b) * .2675,
      .15,
      Math.cos(b) * .2675
    ], [Math.sin(a) * .2675, .15, Math.cos(a) * .2675])
  }
  // the puck, and the seam of the lid
  g.set(CERAMIC, BLACK, S2).cyl([0, .262, -.06], [0, .275, -.06], .062, .062, 28).cyl([0, .275, -.06], [0, .318, -.06],
    .05, .05, 28)
  g.lathe(0, .318, -.06, [[.056, 0], [.058, .004], [.054, .015], [0, .018]], 28).lathe(0, .1, 0, [[.196, .1555], [.194,
    .1575], [.19, .158], [.188, .156]], 36)
  // lid of the dust box and the catch it opens with
  g.set(CERAMIC, BLACK, S2).slab(-.07, .256, .06, .07, .2625, .075, .002)
  g.set(CERAMIC, [.9, .5, .08], S2).slab(-.02, .258, .1, .02, .264, .12, .002)
}

// lift(from) marks the parts on the telescope, tip(from) those that nod with the nozzle. No face, no clothes (owner): a
// machine as clean as the ship's own
export function gardener(g, lift = () => {}, tip = () => {}, on = 1) {
  const BLACK = [.035, .038, .042]
  const LIT = { ex: on }
  const green = on ? [.4, 1, .6] : [.12, .13, .13]
  const L = on ? LAMP : RUBBER
  // chassis: a dark tray with a white deck on it
  g.set(RUBBER, [.5, .5, .5], O)
  for (const s of [-1, 1]) {
    for (const z of [-.16, .16]) g.cyl([s * .15, .07, z], [s * .2, .07, z], .07, .07, 18)
  }
  g.set(CERAMIC, BLACK, S2).slab(-.165, .045, -.25, .165, .12, .25, .03)
  // which way is forward
  g.set(CERAMIC, SHELL, S2).slab(-.19, .115, -.27, .19, .2, .27, .04)
  g.set(L, green, LIT).slab(-.1, .15, .268, .1, .157, .2725, 0)
  // the tank, with a window on each side to show how much is left
  g.set(CERAMIC, SHELL, S2).slab(-.155, .2, -.235, .155, .57, .085, .055)
  g.set(CERAMIC, BLACK, S2).slab(-.157, .205, -.2, .157, .222, .05, .003)
  for (const s of [-1, 1]) {
    const a = s * .1535
    const b = s * .1575
    const c = s * .159
    const X = (p, q) => [Math.min(p, q), Math.max(p, q)]
    let [x, y] = X(a, b)
    g.set(CERAMIC, BLACK, S2).slab(x, .27, -.115, y, .51, -.035, .002)
    ;[x, y] = X(b, c)
    g.set(CERAMIC, [.12, .42, .5], S2).slab(x, .278, -.107, y, .425, -.043, 0)
  }
  // where it is filled
  g.set(CERAMIC, BLACK, S2).cyl([0, .57, -.075], [0, .578, -.075], .05, .05, 24)
  g.set(STEEL, [1.5, 1.5, 1.5], O).cyl([0, .578, -.075], [0, .584, -.075], .036, .036, 20)
  g.set(CERAMIC, SHELL, S2).cyl([0, .2, .15], [0, .5, .15], .036, .032, 18)
  g.set(CERAMIC, BLACK, S2).cyl([0, .5, .15], [0, .515, .15], .034, .034, 18)
  // the sensor head: a white hood round a dark pane, one lens and a line of light
  let n = g.n
  g.set(STEEL, [1.6, 1.6, 1.6], O).cyl([0, .5, .15], [0, .94, .15], .019, .019, 14)
  g.set(CERAMIC, SHELL, S2).slab(-.11, .935, .09, .11, 1.05, .235, .032)
  g.set(CERAMIC, BLACK, S2).slab(-.096, .952, .225, .096, 1.033, .243, .012)
  g.set(STEEL, [1.3, 1.3, 1.3], O).cyl([-.045, .994, .242], [-.045, .994, .252], .026, .024, 22)
  g.set(CERAMIC, [.02, .03, .05], S2).cyl([-.045, .994, .25], [-.045, .994, .2545], .019, .017, 20)
  g.set(L, green, LIT).slab(.005, .99, .242, .075, .997, .2455, 0)
  lift(n)
  // the arm: two straight pieces, two joints, a nozzle
  n = g.n
  const A = [.125, .955, .16]
  const B = [.125, 1.06, .37]
  const C = [0, 1.068, .585]
  const joint = (p, r) => g.set(CERAMIC, BLACK, S2).cyl([p[0] - .022, p[1], p[2]], [p[0] + .022, p[1], p[2]], r, r, 18)
  g.set(CERAMIC, SHELL, S2).cyl(A, B, .02, .017, 14).cyl(B, C, .017, .013, 14)
  joint(A, .032)
  joint(B, .026)
  joint(C, .021)
  g.set(STEEL, [1.6, 1.6, 1.6], O).cyl(C, [0, 1.02, .625], .013, .013, 12)
  g.set(CERAMIC, BLACK, S2).cyl([0, 1.028, .618], [0, 1.0, .642], .017, .022, 14)
  lift(n)
  tip(n)
}

// The one that fetches what has died: low and quick, with a wide scoop in front. scoop(from) marks what tips up. The
// rat lies across the scoop, so that is as wide as a rat is long
// where it hinges, and how far in front of that the middle of the tray is
export const SCOOP = { y: .075, z: .15, reach: .2 }

export function collector(g, scoop = () => {}, on = 1) {
  const BLACK = [.035, .038, .042]
  const L = on ? LAMP : RUBBER
  const green = on ? [.4, 1, .6] : [.12, .13, .13]
  g.set(RUBBER, [.5, .5, .5], O)
  for (const s of [-1, 1]) {
    for (const z of [-.17, .05]) g.cyl([s * .135, .05, z], [s * .175, .05, z], .05, .05, 18)
  }
  g.set(CERAMIC, BLACK, S2).slab(-.14, .03, -.24, .14, .1, .13, .02)
  // the lid of the box it empties itself through
  g.set(CERAMIC, SHELL, S2).slab(-.165, .095, -.25, .165, .215, .12, .045)
  g.set(CERAMIC, BLACK, S2).slab(-.125, .2125, -.215, .125, .2175, -.02, .002)
  g.set(CERAMIC, BLACK, S2).slab(-.1, .135, .112, .1, .185, .126, .006)
  g.set(STEEL, [1.3, 1.3, 1.3], O).cyl([-.055, .16, .124], [-.055, .16, .133], .017, .016, 18)
  g.set(CERAMIC, [.02, .03, .05], S2).cyl([-.055, .16, .131], [-.055, .16, .135], .012, .011, 16)
  g.set(L, green, { ex: on }).slab(-.01, .157, .125, .08, .163, .1275, 0)
  const n = g.n
  g.set(CERAMIC, BLACK, S2).cyl([-.17, .075, .15], [.17, .075, .15], .014, .014, 14)
  for (const s of [-1, 1]) {
    g.set(CERAMIC, SHELL, S2).slab(Math.min(s * .15, s * .168), .012, .14, Math.max(s * .15, s * .168), .088, .3, .006)
  }
  // back, floor and sides of the scoop
  g.set(CERAMIC, SHELL, S2).slab(-.168, .006, .2, .168, .1, .216, .006)
  g.set(STEEL, [1.4, 1.4, 1.4], O).slab(-.166, .004, .214, .166, .009, .47, .002)
  g.set(CERAMIC, SHELL, S2)
  for (const s of [-1, 1]) {
    g.slab(Math.min(s * .16, s * .172), .004, .214, Math.max(s * .16, s * .172), .05, .43, .005)
  }
  g.set(RUBBER, [.3, .3, .3], O).slab(-.166, .003, .465, .166, .007, .482, .001)
  scoop(n)
}

// flat on a wall: y points out into the room, z is where its torch is. leg null: without legs, game/welders.js moves
// its own
export function welder(g, leg = () => {}, on = 1) {
  g.set(CERAMIC, SHELL, S2).lathe(0, .05, -.02, [[0, 0], [.11, 0], [.135, .03], [.12, .075], [.07, .095], [0, .1]], 20)
  g.set(CERAMIC, [.95, .5, .06], S2).cyl([0, .077, -.02], [0, .092, -.02], .1365, .1345, 20, false)
  g.set(STEEL, GREY, O).cyl([-.05, .13, -.05], [.05, .13, -.05], .03, .03, 12)
  g.set(RUBBER, [.5, .5, .5], O).tube(curve([[.05, .13, -.05], [.12, .16, .02], [.07, .13, .1], [.02, .09, .13]], 10),
    .011, 7)
  g.set(STEEL, [1.3, 1.3, 1.3], O).cyl([0, .1, .06], [0, .1, .14], .024, .018, 10).cyl([0, .1, .14], [0, .035, .2],
    .014, .006, 8)
  g.set(RUBBER, [.2, .2, .2], O).cyl([0, .13, .05], [0, .145, .09], .03, .027, 14)
  g.set(on ? LAMP : RUBBER, on ? [.3, .7, 1] : [.3, .3, .3], { ex: on }).cyl([0, .145, .089], [0, .147, .093], .018,
    .016, 12)
  if (leg) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const n = g.n
        const z = .06 - i * .085
        const e = .15 - i * .15
        g.set(STEEL, GREY, O).tube(curve([[s * .1, .075, z], [s * .19, .15, (z + e) / 2], [s * .265, .02, e]], 8), t =>
          .013 * (1.1 - t * .5), 7)
        g.set(RUBBER, [.5, .5, .5], O).cyl([s * .265, 0, e], [s * .265, .02, e], .026, .02, 10)
        leg(n, s, i)
      }
    }
  }
}

export const HOLE = { w: .66, h: .74 } // of a hatch; the shutter itself is drawn by game/robots.js

const WANTS = each('robots')

// Where its wheels go in and out every day the floor is darker: a patch of that same floor, blackened along two lines
// and fading out on all sides
function tracks({ g, floors, uvo, grow }, u, T, r) {
  const at = g.pt([0, 0, .7])
  const f = floors.find(q => q.k[0] !== M.GRATE && at[0] > q.b[0] && at[0] < q.b[2] && at[2] > q.b[1] && at[2] < q.b[3])
  if (!f) return
  for (const s of [-.17, .17]) {
    const n = g.n
    const L = r.r(.75, 1.3)
    const dark = r.r(.45, .62)
    const bend = r.r(-.09, .09)
    g.set(f.k[0], f.tint).sheet(4, 8, (a, b) => [s + (a - .5) * .13 + bend * b * b, .004, .3 + (1 - b) * L])
    g.paint(n, (a, b) => {
      const w = Math.sin(a * Math.PI) * Math.min(1, b * 1.6) ** 1.3 * Math.min(1, (1 - b) * 8 + .4)
      return f.tint.map(v => v * (1 - dark * w))
    })
    for (let i = n; i < g.n; i++) {
      const X = g.pos[i * 3]
      const Z = g.pos[i * 3 + 2]
      g.uv[i * 2] = X + uvo[0]
      g.uv[i * 2 + 1] = Z + uvo[1]
      g.nor[i * 4] = g.nor[i * 4 + 2] = 0
      g.nor[i * 4 + 1] = 127
      for (let q = 1; q < 4; q++) g.mat[i * 4 + q] = f.k[q]
      if (grow) g.mat[i * 4 + 2] = 255 * grow(X, Z)
    }
  }
}

// Which way the passage behind a hatch goes: inside the wall, away from the nearest door in it, unless the corner is
// right there and the door is not. Without a door: to the longer side
const away = (k, side, u, len) => {
  let near = null
  for (const h of k.sides[side] || []) {
    if (h.kind !== 'window' && (!near || Math.abs(h.u - u) < Math.abs(near.u - u))) near = h
  }
  if (!near) return u < len / 2 ? 1 : -1
  const s = u > near.u ? 1 : -1
  const corner = s > 0 ? len - k.T - u : u - k.T
  return corner < 1.3 && Math.abs(near.u - u) - near.w / 2 > 1.5 ? -s : s
}

// k: { c, g, room, W, D, T, sides, crossing, inWall, wet, cond, live, tears }. Runs after the furniture, takes only
// what floor is left. Returns the hatches.
export function homes(k) {
  const { c, g, room, W, D, T, sides, crossing, inWall, cond } = k
  const out = []
  const r = diceFor('robots', room.seed)
  const was = [g.rng, g.solid, c.r]
  if (k.wet || room.nest || room.den || room.sealed || room.space || T < .15) return out
  const free = (P, Q) => {
    const lo = [Math.min(P[0], Q[0]), Math.min(P[2], Q[2])]
    const hi = [Math.max(P[0], Q[0]), Math.max(P[2], Q[2])]
    const b = g.colliders
    for (let i = 0; i < b.length; i += 6) {
      if (b[i] < hi[0] && b[i + 3] > lo[0] && b[i + 2] < hi[1] && b[i + 5] > lo[1] && b[i + 4] > .04 && b[i + 1] < 1) {
        return false
      }
    }
    return true
  }
  g.rng = c.r = r
  const plan = k.service?.[1].flatMap(u => [0, .9, -.9, 1.5, -1.5].map(d => u + d)) ||
    [] /* the planned ship has its hatches where the plan says, or a step beside */
  const want = k.service
    ? k.service[1].length
    : r.f() < (WANTS[room.type] || .12) * (cond === 'foul' ? .4 : 1)
    ? room.type === 'corridor' && Math.max(W, D) > 30 ? 2 : 1
    : 0
  for (let q = 0, t = 0; q < want && t < (k.service ? plan.length : 26); t++) {
    const side = k.service
      ? k.service[0]
      : r.pick(room.type === 'corridor' ? (W > D ? ['z0', 'z1'] : ['x0', 'x1']) : ['x0', 'x1', 'z0', 'z1'])
    inWall(side, len => {
      const u = k.service ? plan[t] : r.r(T + .5, len - T - .5)
      if (u < T + .5 || u > len - T - .5 || !free(g.pt([u - .42, 0, T + .02]), g.pt([u + .42, 0, T + 1])) ||
        free(g.pt([u - .4, 0, .02]), g.pt([u - .3, 0, T - .02])) ||
        free(g.pt([u + .3, 0, .02]), g.pt([u + .4, 0, T - .02])))
      {
        return
      }
      const p = g.pt([u, 0, T])
      const e = g.pt([u, 0, T + 1])
      if (k.nearFrame(p, .7) || k.uses.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < .7 && o.p[1] < 1) ||
        out.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < (k.service ? 2.5 : 8)))
      {
        return
      }
      if (k.tears.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < o.w / 2 + .4)) return
      const a = HOLE.w / 2
      const h = HOLE.h
      g.push().move(u, 0, T)
      g.solid = false
      g.set(CERAMIC, [.012, .012, .014], S2).slab(-a, .01, .0, a, h, .07, 0)
      const s = away(k, side, u, len)
      {
        const n = g.n
        g.set(CERAMIC, [1, 1, 1], { rust: 0, grow: 0, ex: (s > 0 ? 8 : 9) + (k.live ? 0 : 4) }).quad([-a, .005, .076], [
          a,
          .005,
          .076
        ], [a, h, .076], [-a, h, .076], [0, 0, 1])
        for (let i = n; i < g.n; i++) {
          const e = [[-a, .005], [a, .005], [a, h], [-a, h]][i - n]
          g.uv[i * 2] = e[0]
          g.uv[i * 2 + 1] = e[1]
        }
      }
      g.set(CERAMIC, SHELL, S2).slab(-a - .075, 0, 0, -a, h + .13, .13, .018).slab(a, 0, 0, a + .075, h + .13, .13,
        .018).slab(-a, h, 0, a, h + .13, .15, .018)
      g.set(RUBBER, [.4, .4, .4], O).slab(-a, h - .012, .07, a, h, .13, 0)
      g.set(CERAMIC, [.9, .5, .08], S2)
      for (const s of [-1, 1]) {
        g.slab(s * (a + .038) - .012, .1, .125, s * (a + .038) + .012, .42, .132, .001)
      }
      g.set(STEEL, GREY, O).slab(-a - .02, 0, .02, a + .02, .008, .34, .002)
      tracks(k, u, T, r)
      const tag = 'M' + (10 + numberOf('robot number', room.seed, q) % 89)
      text(g, tag, -a + .1, h + .068, .1505, .055, SHELL, { ink: 1, pad: 0 })
      g.set(k.live ? LAMP : GLOW, k.live ? [.45, 1, .5] : [.05, .09, .06], { ex: k.live ? 1 : 0 }).slab(a - .14,
        h + .055, .149, a - .04, h + .078, .153, .001)
      g.pop()
      g.solid = true
      g.hit(u, h / 2, T + .06, HOLE.w + .15, h, .12)
      c.use('look', [0, 0, 0], { what: 'hatch' })
      const me = k.uses[k.uses.length - 1]
      me.p = [p[0] + (e[0] - p[0]) * .16, .45, p[2] + (e[2] - p[2]) * .16]
      me.label = 'A small hatch'
      out.push({ p, tag, n: [Math.round(e[0] - p[0]), Math.round(e[2] - p[2])], side: s,
        deep: !k.service ? .3 : room.type === 'corridor' ? .5 : .6 })
      q++
    })
  }
  // one that never got back to its hatch
  if (r.f() < { kept: 0, worn: .025, green: .03, foul: .08 }[cond]) {
    for (let t = 0; t < 14; t++) {
      const x = r.r(T + .5, W - T - .5)
      const z = r.r(T + .5, D - T - .5)
      if (!free([x - .4, 0, z - .4], [x + .4, 0, z + .4]) || crossing.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.4)) {
        continue
      }
      const kind = r.i(0, 2)
      g.solid = false
      g.push().move(x, 0, z).rotY(r.r(0, 6))
      if (kind === 0) {
        g.move(0, .26, 0).rotX(1.75).move(0, -.1, 0), scrubber(g, 0)
      } else if (kind === 1) {
        g.move(0, .19, 0).rotZ(1.53), gardener(g, undefined, undefined, 0)
      } else {
        g.move(0, .16, 0).rotX(3.05), welder(g, undefined, 0)
      }
      g.pop()
      g.solid = true
      g.hit(x, .15, z, .5, .3, .5)
      c.use('look', [x, .25, z], { what: 'deadbot', label: 'A robot' })
      break
    }
  }
  ;[g.rng, g.solid, c.r] = was
  return out
}
