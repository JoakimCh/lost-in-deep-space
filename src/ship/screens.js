// Which system a computer runs, what that looks like on its glass from across the room, and the flat screens built into
// the walls.
import { M } from './geo.js'
import { text } from './signs.js'
import { diceFor, numberOf } from '../lib/chance.js'
import { each } from '../rooms/index.js'

const { STEEL, RUBBER, LAMP, GLOW, CERAMIC, SCREEN } = M
const O = { rust: .4, grow: .3 }
const SHELL = [.93, .93, .9]
const S2 = { ...O, ex: 4 }
const BY = each('screens')

// { sys, hue }: ship, own, med, grow, dump, trend or chart, and the colour of its phosphor
export function sysOf(type, seed, n) {
  const r = diceFor('screen', seed, n)
  const sys = r.weighted(BY[type] || { ship: 6, dump: 2, trend: 2 })
  const f = r.f()
  return { sys, hue: sys === 'med' && f < .6 || sys === 'chart' && f < .5
    ? 'white'
    : sys === 'dump' && f < .3 || sys === 'own' && f < .35
    ? 'amber'
    : 'green', v: r.i(0, 99) }
}

// the picture for the CRT material: 1-15 stills from the atlas, 16-23 alive (render/lib.js), +32 amber, +64 white
export const picture = ({ sys, hue, v }) =>
  ({ ship: 1 + v % 15, own: [18, 22, 18, 22, 1 + v % 15][v % 5], med: 23, grow: 20, dump: 16, trend: 17,
    chart: v & 1 ? 21 : 19 })[sys] + { green: 0, amber: 32, white: 64 }[hue]

export const alive = (seed, n) => {
  const r = diceFor('screen picture', seed, n)
  return r.f() < .5 ? r.pick([16, 16, 17, 17, 18, 19, 20, 21, 22, 23]) + (r.f() < .12 ? r.pick([32, 64]) : 0) : 0
}

const TINT = { green: [.12, .55, .2], amber: [.55, .3, .08], white: [.3, .38, .48] }

// k: as for homes() in bots.js, plus hung (posters) and slots. Flat, white and still working, at the height of a hand
export function wallscreens(k) {
  const { c, g, room, W, D, T, inWall, cond } = k
  if (k.wet || room.nest || room.den || room.sealed || room.space || T < .15 || cond === 'foul') {
    return
  }
  const corr = room.type === 'corridor'
  const r = diceFor('wall screens', room.seed)
  const was = [g.rng, g.solid, c.r]
  g.rng = c.r = r
  const want = corr ? r.f() < .7 ? Math.ceil(Math.max(W, D) / 26) : 0 : r.f() < (BY[room.type] ? .3 : .15) ? 1 : 0
  const clear = (P, Q) => {
    const lo = [Math.min(P[0], Q[0]), Math.min(P[2], Q[2])]
    const hi = [Math.max(P[0], Q[0]), Math.max(P[2], Q[2])]
    const b = g.colliders
    for (let i = 0; i < b.length; i += 6) {
      if (b[i] < hi[0] && b[i + 3] > lo[0] && b[i + 2] < hi[1] && b[i + 5] > lo[1] && b[i + 4] > .04 &&
        b[i + 1] < 2.1)
      {
        return false
      }
    }
    return true
  }
  const busy = []
  const done = []
  for (const [side, u, name] of k.slots) {
    if (name) inWall(side, () => busy.push(g.pt([u, 0, T])))
  }
  const near = (L, p, d) =>
    L.some(o => {
      const q = o.p || o
      return Math.hypot(q[0] - p[0], q[2] - p[2]) < d
    })
  for (let q = 0, t = 0; q < want && t < 30; t++) {
    const side = r.pick(corr ? (W > D ? ['z0', 'z1'] : ['x0', 'x1']) : ['x0', 'x1', 'z0', 'z1'])
    inWall(side, len => {
      const u = r.r(T + .6, len - T - .6)
      const p = g.pt([u, 0, T])
      const wall = q => {
        const [x, , z] = g.pt([u + q, 0, T * .5])
        const b = g.colliders
        for (let i = 0; i < b.length; i += 6) {
          if (b[i] <= x && b[i + 3] >= x && b[i + 2] <= z && b[i + 5] >= z && b[i + 1] < .4 && b[i + 4] > 1.8) {
            return true
          }
        }
        return false
      }
      if (![-.4, -.2, 0, .2, .4].every(wall) || k.sides[side].some(h => Math.abs(h.u - u) < h.w / 2 + .5) ||
        !clear(g.pt([u - .45, 0, T + .02]), g.pt([u + .45, 0, T + .9])) ||
        clear(g.pt([u - .5, 0, .02]), g.pt([u - .35, 0, T - .02])) ||
        clear(g.pt([u + .35, 0, .02]), g.pt([u + .5, 0, T - .02])))
      {
        return
      }
      if (k.nearFrame(p, .75) || near(done, p, 11) || near(busy, p, 1.75) || near(k.uses, p, .95) ||
        near(k.maps.concat(k.uses.filter(o => o.t === 'plan')), p, 1.7) || near(k.hung, p, .75) ||
        near(k.plates.map(o => o[0]), p, 1.9) || k.tears.some(o =>
          Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < o.w / 2 + .5
        ))
      {
        return
      }
      const on = c.lampState(.75) > 0
      const n = 40 + q
      const s = sysOf(room.type === 'quarters' && r.f() < .6 ? 'corridor' : room.type, room.seed, n)
      const y = 1.46
      q++
      k.hung.push(p)
      done.push(p)
      g.solid = false
      g.push().move(u, 0, T)
      g.set(CERAMIC, SHELL, S2).slab(-.37, y - .5, 0, .37, y + .36, .075, .03)
      g.set(RUBBER, [.25, .25, .27], O).slab(-.315, y - .21, .07, .315, y + .285, .079, .01)
      g.set(SCREEN, [1, 1, 1], { ex: on ? picture(s) : 0, grow: .02 })
      const b = g.n
      const G = [[-.295, y - .19], [.295, y - .19], [.295, y + .265], [-.295, y + .265]]
      G.forEach(([x, v], i) => g.v([x, v, .0805], [0, 0, 1], i === 1 || i === 2 ? 1 : 0, i < 2 ? 1 : 0))
      g.tri(b, b + 1, b + 2)
      g.tri(b, b + 2, b + 3)
      g.pane(1)
      g.set(RUBBER, [.45, .45, .47], O)
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 6; i++) {
          g.slab(-.25 + i * .06, y - .33 - j * .055, .07, -.205 + i * .06, y - .29 - j * .055, .084, .003)
        }
      }
      g.set(STEEL, [1.4, 1.4, 1.4], O).cyl([.2, y - .335, .07], [.2, y - .335, .1], .035, .032, 18)
      g.set(on ? LAMP : GLOW, on ? [.5, 1, .55] : [.05, .08, .05], { ex: on ? 1 : 0 }).slab(-.3, y + .315, .072, .3,
        y + .322, .0775, 0)
      text(g, 'W' + (100 + numberOf('screen number', room.seed, q) % 899), -.24, y - .45, .0755, .036, SHELL, { ink: 1,
        pad: 0 })
      g.pop()
      g.solid = true
      if (on) c.lamp([u, y, T + .4], TINT[s.hue], 1, 2.6)
      c.use('terminal', [u, y, T + .1], { sid: r.i(0, 1e6), sys: s.sys, hue: s.hue, dark: on ? 0 : 1, pic: picture(s) })
    })
  }
  ;[g.rng, g.solid, c.r] = was
}
