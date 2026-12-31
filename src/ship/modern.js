// What the ship came with, before anybody moved in: moulded, white, quiet, with the light built into it. Scattered
// among the wood and the wallpaper.
// Wall pieces: origin at the wall, z out into the room. holo stands free.
import { M, V } from './geo.js'
import { PROPS } from './props.js'
import { bedding } from './bedding.js'
import { MIDDLE } from './middle.js'
import { text } from './signs.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, RUBBER, FABRIC, LAMP, GLOW, CERAMIC, SCREEN } = M
const O = { rust: .4, grow: .22 }
const SHELL = [.93, .93, .9]
const S2 = { rust: .4, grow: .22, ex: 4 }
const DARK = [.28, .29, .31]
const TAU = Math.PI * 2
const CUSH = [[.85, .36, .12], [.16, .42, .46], [.72, .6, .2], [.55, .16, .14], [.35, .42, .5]]
const LIT = ex => ({ rust: 0, grow: 0, ex })

// a rounded rectangle, n points a corner, counter-clockwise from the lower right
const round = (w, h, R, n = 5) => {
  const P = []
  for (const [sx, sy, a0] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]]) {
    for (let i = 0; i <= n; i++) {
      const a = a0 + i / n * Math.PI / 2
      P.push([sx * (w - R) + Math.cos(a) * R, sy * (h - R) + Math.sin(a) * R])
    }
  }
  return P
}

// a hollow with soft corners: a lip on the outside, sides going back, a back wall
function niche(g, x, y, w, h, R, z0, z1, lip, back) {
  const A = round(w, h, R)
  const B = round(w + lip, h + lip, R + lip)
  const n = A.length
  const at = (p, z) => [x + p[0], y + p[1], z]
  g.set(CERAMIC, SHELL, S2)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    g.quad(at(A[i], z1), at(B[i], z1), at(B[j], z1), at(A[j], z1), [0, 0, 1])
    g.quad(at(B[i], 0), at(B[j], 0), at(B[j], z1), at(B[i], z1))
    g.quad(at(A[i], z1), at(A[j], z1), at(A[j], z0), at(A[i], z0))
  }
  g.set(...back)
  for (let i = 1; i < n - 1; i++) {
    g.quad(at(A[0], z0), at(A[i], z0), at(A[i + 1], z0), at(A[i + 1], z0), [0, 0, 1])
  }
}

const seat = (c, x, z, yaw, t) => { // an egg on a foot
  const { g } = c
  g.push().move(x, 0, z).rotY(yaw)
  g.set(STEEL, [1.5, 1.5, 1.5], O).lathe(0, 0, 0, [[.27, 0], [.26, .02], [.05, .045], [.035, .3], [0, .3]], 22)
  const N = g.low ? 24 : 60
  const K = 9
  const q = (i, k, R) => {
    const a = Math.PI / 2 + (i / N - .5) * TAU
    const front = Math.max(0, Math.sin(a))
    const v = k / K
    const top = 1.2 - .76 * front ** .7
    const y = .3 + (top - .3) * v ** 1.25
    const b = (R -
      (R < .42
        ? .036 * (1 - Math.abs(Math.sin(i / N * 12 * Math.PI)) ** .8) * Math.min(1, v * 3) * Math.min(1, (1 - v) * 5)
        : 0)) * Math.sqrt(1 - (1 - Math.min(1, v * 1.5)) ** 2) * (1 - .24 * Math.max(0, v - .55) * (1 - front))
    return [Math.cos(a) * b, y, Math.sin(a) * b * .95]
  }
  for (const [R, inside] of [[.44, 0], [.405, 1]]) {
    g.set(inside ? FABRIC : CERAMIC, inside ? t : SHELL, inside ? { ...O } : S2)
    const base = g.n
    const sg = inside ? -1 : 1
    for (let k = 0; k <= K; k++) {
      for (let i = 0; i <= N; i++) {
        const a = q(i, k, R)
        const u = V.sub(q(i + .5, k, R), q(i - .5, k, R))
        const w = V.sub(q(i, Math.min(K, k + .5), R), q(i, Math.max(.05, k - .5), R))
        g.v(a, V.norm(V.mul(V.cross(w, u), sg)), i / N * (inside ? 7 : 1), k / K * (inside ? 3 : 1))
      }
    }
    for (let k = 0; k < K; k++) {
      for (let i = 0; i < N; i++) {
        const a = base + k * (N + 1) + i
        const b = a + 1
        const e = b + N + 1
        const f = a + N + 1
        inside ? (g.tri(a, b, e), g.tri(a, e, f)) : (g.tri(b, a, f), g.tri(b, f, e))
      }
    }
    if (inside) {
      g.paint(base, (u, v) => {
        const s = Math.abs(Math.sin(u / 7 * 12 * Math.PI))
        const k = 1 - .5 * (1 - s) ** 2 * Math.min(1, (3 - v) * 2)
        return t.map(z => z * k)
      })
    }
  }
  g.set(CERAMIC, SHELL, S2)
  for (let i = 0; i < N; i++) {
    g.quad(q(i, K, .405), q(i + 1, K, .405), q(i + 1, K, .44), q(i, K, .44))
  }
  g.set(FABRIC, t.map(v => v * .5), O).tube(Array.from({ length: N + 1 }, (_, i) => q(i, K - .3, .405)), .009, 6)
  {
    const n0 = g.n
    g.set(FABRIC, t, O).sheet(g.low ? 20 : 32, 9, (u, v) => {
      const a = u * TAU
      const s = Math.min(1, v / .72)
      const e = Math.max(0, (v - .72) / .28) * 1.5708
      const R = .3 * s + .035 * Math.sin(e)
      const k = 1 - .1 * Math.max(0, -Math.sin(a))
      return [Math.cos(a) * R * k, .535 - .035 * (1 - Math.cos(e)) - (e >= 1.57 ? .05 : 0) -
        .022 * Math.exp(-(((s * Math.cos(a)) + .1) ** 2 + (s * Math.sin(a) - .2) ** 2) * 4) -
        .02 * Math.exp(-s * s * 90), .03 + Math.sin(a) * R * k]
    }).laid(n0, 3)
    g.set(FABRIC, t.map(v => v * .5), O).tube(Array.from({ length: 25 }, (_, i) => {
      const a = i / 24 * TAU
      const k = 1 - .1 * Math.max(0, -Math.sin(a))
      return [Math.cos(a) * .336 * k, .5, .03 + Math.sin(a) * .336 * k]
    }), .007, 5)
  }
  g.solid = true
  g.hit(0, .35, 0, .7, .7, .7)
  g.solid = false
  g.pop()
}

// its own dice: with the power on there is more to draw
const own = f => (c, ...a) => {
  const solid = c.g.solid
  c.g.own(diceFor('modern piece', c.seed, c.nth = (c.nth || 0) + 1), c)
  c.g.solid = solid
  f(c, ...a)
  c.g.back()
}

export const alone = L => {
  for (const k in L) L[k] = own(L[k])
  return L
}

Object.assign(PROPS, alone({
  sleeper(c) { // a bed that grew out of the wall, with the light on for you
    const { g, r } = c
    const on = c.lampState(.7) > 0
    const t = r.pick(CUSH)
    g.solid = false
    g.set(CERAMIC, SHELL, S2).slab(-1.3, 0, 0, 1.3, .36, .98, .05)
    g.solid = true
    g.hit(0, .28, .5, 2.6, .56, 1)
    g.hit(0, 1.2, .1, 2.6, 2, .2)
    g.solid = false
    niche(g, 0, 1.0, 1.14, .62, .3, .05, .3, .15, on ? [GLOW, [.5, .36, .2], LIT(1)] : [CERAMIC, [.6, .6, .6], S2])
    bedding(g, r, -1.14, 1.14, .355, .165, .09, .935, { state: r.weighted({ made: 3, slept: 3, bare: 1 }), drop: .08,
      colour: t })
    g.set(on ? LAMP : RUBBER, on ? [1, .72, .4] : DARK, LIT(on ? 1 : 0)).slab(-1.05, 1.585, .1, 1.05, 1.6, .24, 0)
    g.set(CERAMIC, [.95, .5, .06], S2).slab(-1.302, .2, .5, -1.2, .215, .982, 0)
    g.set(RUBBER, [.2, .2, .22], O).slab(1.17, .95, .3, 1.25, 1.2, .306, .002)
    g.set(on ? LAMP : RUBBER, on ? [.4, .9, 1] : DARK, LIT(on ? 1 : 0)).slab(1.185, 1.1, .3, 1.235, 1.15, .309, 0)
    g.set(CERAMIC, SHELL, S2).slab(-1.0, .8, .06, -.45, .82, .26, .006)
    g.solid = true
    if (on) c.lamp([0, 1.3, .5], [1.2, .78, .4], 1, 5.5)
    c.surf([-.75, .825, .16])
    if (r.f() < .85) c.use('bed', [0, .6, .7], { mod: 'sleeper' })
  },
  eggs(c) { // two seats and a table that glows
    const { g, r } = c
    const t = r.pick(CUSH)
    const on = c.lampState(.7) > 0
    g.solid = false
    seat(c, -.82, .62, .42 + r.r(-.15, .15), t)
    seat(c, .82, .62, -.42 + r.r(-.15, .15), r.chance(.6) ? t : r.pick(CUSH))
    g.set(CERAMIC, SHELL, S2).lathe(0, 0, .62, [[.2, 0], [.19, .02], [.07, .1], [.06, .3], [.25, .44], [.27, .46], [.27,
      .475], [0, .475]], 26)
    g.set(on ? LAMP : CERAMIC, on ? [.55, .8, .9] : [.5, .52, .54], on ? LIT(1) : S2).cyl([0, .44, .62], [0, .455, .62],
      .272, .272, 26, false)
    g.solid = true
    g.hit(0, .24, .62, .5, .48, .5)
    if (on) c.lamp([0, .8, .7], [.32, .5, .6], 1, 4.5)
    c.use('bed', [-.82, .6, .8], { mod: 'eggs' })
    if (r.chance(.6)) c.surf([.05, .48, .6])
  },
  printer(c) { // it makes food. It has opinions about which
    const { g, r } = c
    const on = c.lampState(.8) > 0
    g.set(CERAMIC, SHELL, S2).slab(-.62, .0, .02, .62, .84, .56, .04).slab(-.62, 1.4, .02, .62, 1.95, .5, .06)
    g.hit(0, .98, .26, 1.24, 1.95, .52)
    g.solid = false
    g.slab(-.62, .84, .02, -.5, 1.42, .5, .03).slab(.5, .84, .02, .62, 1.42, .5, .03)
    g.set(CERAMIC, on ? [.95, .95, .93] : [.5, .5, .5], S2).slab(-.5, .84, .02, .5, 1.4, .05, 0)
    g.set(STEEL, [1.6, 1.6, 1.6], O).slab(-.5, .835, .05, .5, .85, .54, .003)
    g.set(STEEL, [1.4, 1.4, 1.4], O).cyl([0, 1.4, .27], [0, 1.27, .27], .05, .03, 14).cyl([0, 1.27, .27], [0, 1.22,
      .27], .014, .008, 10)
    for (const s of [-.14, .14]) g.cyl([s, 1.4, .27], [s, 1.33, .27], .022, .016, 10)
    g.set(on ? LAMP : RUBBER, on ? [.8, .92, 1] : DARK, LIT(on ? 1 : 0)).slab(-.46, 1.385, .4, .46, 1.398, .43, 0)
    g.set(CERAMIC, [.95, .92, .84], S2).lathe(0, .85, .27, [[0, .004], [.07, 0], [.11, .03], [.105, .032], [.07, .009],
      [0, .008]], 20)
    if (on) {
      for (let i = 0; i < 3; i++) {
        g.set(CERAMIC, [[.85, .35, .12], [.45, .6, .2], [.9, .75, .35]][i], S2).slab(-.05 + i * .035, .858, .24,
          -.02 + i * .035, .885 + (i & 1) * .01, .3, .004)
      }
    }
    g.set(RUBBER, [.2, .2, .22], O).slab(-.5, 1.5, .49, .1, 1.86, .506, .01)
    g.set(SCREEN, [1, 1, 1], { ex: on ? 20 + 32 * (r.f() < .4) : 0, grow: .02 })
    {
      const b = g.n
      ;[[-.47, 1.53], [.07, 1.53], [.07, 1.83], [-.47, 1.83]].forEach(([x, y], i) =>
        g.v([x, y, .5075], [0, 0, 1], i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0)
      )
      g.tri(b, b + 1, b + 2)
      g.tri(b, b + 2, b + 3)
      g.pane(1)
    }
    for (let i = 0; i < 4; i++) {
      g.set(CERAMIC, CUSH[i], S2).cyl([.2 + (i % 2) * .16, 1.75 - (i >> 1) * .14, .5], [.2 + (i % 2) * .16,
        1.75 - (i >> 1) * .14, .515], .045, .042, 16)
    }
    text(g, 'FOOD', -.5, .7, .5615, .07, SHELL, { ink: 1, pad: 0 })
    g.set(CERAMIC, [.95, .5, .06], S2).slab(-.622, .6, .4, .622, .612, .5625, 0)
    g.solid = true
    if (on) c.lamp([0, 1.2, .7], [.5, .58, .62], 1, 4)
    c.use('printer', [0, 1.15, .4], { off: on ? 0 : 1, f: [0, 0, -1] })
  },
  scanner(c) { // lie down, and it tells you what it sees
    const { g, r } = c
    const on = c.lampState(.75) > 0
    g.push().move(0, 0, 1)
    g.set(CERAMIC, SHELL, S2).slab(-.3, 0, -.7, .3, .5, .6, .08).slab(-.4, .5, -1, .4, .6, 1, .05)
    g.set(FABRIC, [.2, .36, .4], O).slab(-.34, .6, -.95, .34, .67, .95, .035)
    g.set(FABRIC, [.9, .9, .87], O).slab(-.26, .66, -.92, .26, .75, -.62, .04)
    g.hit(0, .36, 0, .85, .75, 2)
    g.solid = false
    const N = g.low ? 26 : 38
    const q = (i, R, z) => {
      const a = i / N * TAU
      return [Math.cos(a) * R, .74 + Math.sin(a) * R, z]
    }
    g.set(CERAMIC, SHELL, S2)
    for (let i = 0; i < N; i++) {
      const e = i + 1
      g.quad(q(i, .52, .16), q(i, .68, .16), q(e, .68, .16), q(e, .52, .16), [0, 0, 1])
      g.quad(q(e, .52, -.16), q(e, .68, -.16), q(i, .68, -.16), q(i, .52, -.16), [0, 0, -1])
      g.quad(q(i, .68, -.16), q(e, .68, -.16), q(e, .68, .16), q(i, .68, .16))
      g.quad(q(e, .52, -.16), q(i, .52, -.16), q(i, .52, .16), q(e, .52, .16))
    }
    g.set(on ? LAMP : RUBBER, on ? [.3, .85, 1] : DARK, LIT(on ? 1 : 0))
    const i0 = g.ni
    const n0 = g.n
    for (let i = 0; i < N; i++) {
      for (const z of [-.05, .05]) {
        g.quad(q(i + 1, .517, z - .012), q(i, .517, z - .012), q(i, .517, z + .012), q(i + 1, .517, z + .012))
      }
    }
    if (on) g.lit(LAMP, i0, n0)
    for (const s of [-1, 1]) g.hit(s * .59, .75, 0, .16, 1.5, .34)
    g.pop()
    g.solid = true
    if (on) c.lamp([0, 1.1, 1.3], [.22, .6, .72], 1, 5)
    c.use('scanner', [0, .8, 1.3], { off: on ? 0 : 1 })
    r.f()
  },
  holo(c) { // the ship, or the sky, made of light above a table
    const { g, r } = c
    const on = c.lampState(.75) > 0
    const kind = r.i(0, 2)
    const S = Array.from({ length: 30 }, () => [r.r(-1, 1), r.r(-.6, .6), r.r(-1, 1), r.r(.008, .018)])
    g.set(CERAMIC, SHELL, S2).lathe(0, 0, 0, [[.36, 0], [.34, .05], [.19, .14], [.21, .5], [.62, .78], [.65, .81], [.65,
      .85], [.5, .86], [.48, .82], [0, .82]], 34)
    g.hit(0, .43, 0, 1.15, .86, 1.15)
    g.solid = false
    g.set(RUBBER, [.12, .12, .13], O).cyl([0, .815, 0], [0, .823, 0], .48, .48, 30)
    g.set(on ? LAMP : RUBBER, on ? [.3, .7, 1] : DARK, LIT(on ? 1 : 0)).lathe(0, .824, 0, [[.48, 0], [.48, .004], [.455,
      .004]], 34)
    if (on) {
      const L = [.16, .52, .8]
      const line = (P, q = .004) => g.tube(P, q, 3)
      const y = 1.34
      c.turning([0, y, 0], () => {
        g.set(GLOW, L, LIT(1))
        if (kind === 0) {
          for (const [w, h, x] of [[.05, .03, -.62], [.13, .08, -.45], [.17, .12, -.1], [.17, .12, .25], [.1, .07, .5],
            [.03, .02, .64]])
          {
            const P = round(w, h, Math.min(w, h) * .6, 2).map(p => [x, y + p[1], p[0]])
            P.push(P[0])
            line(P, .0035)
          }
          for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            line(
              [[-.62, .03 * b, .05 * a], [-.45, .08 * b, .13 * a], [-.1, .12 * b, .17 * a], [.25, .12 * b, .17 * a], [
                .5,
                .07 * b,
                .1 * a
              ], [.64, .02 * b, .03 * a]].map(p => [p[0], p[1] + y, p[2]]),
              .0035
            )
          }
          g.set(GLOW, [.9, .4, .1], LIT(1)).blob(.12, y + .03, .05, .014, .014, .014, 8, 0)
        } else {
          for (const s of S) g.blob(s[0] * .5, y + s[1] * .42, s[2] * .5, s[3], s[3], s[3], 6, 0)
          if (kind === 1) {
            const P =
              i => [Math.cos(i * .2) * (.1 + i * .011), y + Math.sin(i * .3) * .1, Math.sin(i * .2) * (.1 + i * .011)]
            line(Array.from({ length: 36 }, (_, i) => P(i)), .003)
            g.set(GLOW, [.9, .4, .1], LIT(1)).blob(...P(24), .016, .016, .016, 8, 0)
          } else {
            for (const R of [.18, .32, .5]) {
              line(
                Array.from({ length: 33 },
                  (_,
                    i) => [Math.cos(i * TAU / 32) * R, y + Math.sin(i * TAU / 32) * R * .3,
                    Math.sin(i * TAU / 32) * R]),
                .003
              )
            }
          }
        }
      }, 'y', 2.2)
      c.lamp([0, 1.35, 0], [.16, .42, .62], 1, 5)
    }
    g.solid = true
    c.surf([.56, .87, .1])
    c.use('look', [0, 1.2, 0], { what: on ? ['holoship', 'holoway', 'holosky'][kind] : 'holooff',
      label: on ? 'A model made of light' : 'A round table' })
  }
}))

for (const t of ['lounge', 'lab']) {
  const was = MIDDLE[t]
  MIDDLE[t] = (k, A, B) =>
    k.r.f() > .24 ? was(k, A, B) : (PROPS.holo(k.c), A > 2.6 && t !== 'lab' && [-1, 1].forEach(s => {
      k.g.push().move(s * 2.5, 0, 0).rotY(-s * Math.PI / 2)
      k.g.move(0, 0, -.6)
      PROPS.eggs(k.c)
      k.g.pop()
    }))
}

// k: as for homes(). Thin lines of light where the floor meets the wall: the ship showing you the way, with gaps
export function guides(k) {
  const { c, g, room, T, sides, inWall, cond, wet } = k
  if (room.type !== 'corridor' || wet || cond === 'foul' || room.nest) return
  const r = diceFor('modern wall', room.seed)
  if (r.f() > (cond === 'kept' ? .75 : .42)) return
  g.own(r, c)
  const col = r.pick([[.35, .8, 1], [.35, .8, 1], [.85, .9, 1], [1, .55, .2]])
  const both = r.f() < .6
  const one = r.f() < .5
  for (const [i, s] of (room.along === 'x' ? ['z0', 'z1'] : ['x0', 'x1']).entries()) {
    if (both || one === !!i) {
      inWall(s, len => {
        let u = T
        const H = [...sides[s]].sort((a, b) => a.u - b.u)
        for (const h of [...H, { u: len - T + .16, w: 0 }]) {
          const e = h.u - h.w / 2 - .16
          for (let x = u; x < e - .3; x += 1.5) {
            const x1 = Math.min(e, x + 1.47)
            const dead = r.f() < { kept: .03, worn: .22, green: .3 }[cond]
            const f = r.f()
            const blink = r.i(2, 250)
            g.set(CERAMIC, SHELL, S2).slab(x, .015, T, x1, .1, T + .045, .006)
            const on = c.lampState(k.live ? 1 : .55) && !dead
            g.set(on ? LAMP : RUBBER, on ? col.map(v => v * .62) : DARK, LIT(on ? f < .04 ? blink : 1 : 0)).slab(
              x + .02,
              .042,
              T + .04,
              x1 - .02,
              .062,
              T + .0475,
              0
            )
            if (on && Math.round((x - T) / 1.5) % 3 === 1) {
              c.lamp([(x + x1) / 2, .12, T + .3], col.map(v => v * .32), 1, 3)
            }
          }
          u = h.u + h.w / 2 + .16
        }
      })
    }
  }
  g.back()
}
