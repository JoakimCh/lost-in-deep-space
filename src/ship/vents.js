// The ship breathing: ducts under the ceilings, outlets with a ribbon tied to them, and the machines that push it all
// along.
// Everything here belongs to the ship: sheet metal and white housings, that age with the room they are in (CERAMIC with
// ex 4). game/air.js moves the ribbons and makes the sound.
import { M, curve } from './geo.js'
import { PROPS } from './props.js'
import { alone } from './modern.js'
import { planned, airInto, outlet } from './pipes.js'
import { diceFor } from '../lib/chance.js'

const { STEEL, RUBBER, LAMP, GLOW, CERAMIC } = M
const O = { rust: .5, grow: .36 }
const SPUN = { rust: .5, grow: 0 }
const ZINC = [1.35, 1.38, 1.4]
const SHELL = [.93, .93, .9]
const S2 = { ...O, ex: 4 }
const DARK = [.3, .31, .33]
const TAU = Math.PI * 2

// n blades of length R round the z axis at [x, y, z]
function rotor(c, x, y, z, R, n, v, tint = [1.1, 1.1, 1.08]) {
  const { g } = c
  c.turning([x, y, z], () => {
    g.set(STEEL, tint, SPUN)
    for (let i = 0; i < n; i++) {
      g.push().move(x, y, z).rotZ(i * TAU / n)
      g.push().move(R * .56, 0, 0).rotX(.55)
      g.box(0, 0, 0, R * .8, R * .34, .014, .005)
      g.pop()
      g.pop()
    }
    g.cyl([x, y, z - .05], [x, y, z + .07], R * .17, R * .12, 16)
  }, 'z', v)
}

export function guard(g, x, y, z, R, rings) {
  g.set(STEEL, ZINC, O)
  for (let k = 0; k < (g.low ? Math.ceil(rings / 2) : rings); k++) {
    const q = R * (k + 1) / (g.low ? Math.ceil(rings / 2) : rings)
    const P = []
    for (let i = 0; i <= 26; i++) {
      P.push([x + Math.cos(i * TAU / 26) * q, y + Math.sin(i * TAU / 26) * q, z])
    }
    g.tube(P, .006, 4)
  }
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 6 + .2
    g.cyl([x + Math.cos(a) * R, y + Math.sin(a) * R, z], [x - Math.cos(a) * R, y - Math.sin(a) * R, z], .009, .009, 5,
      false)
  }
}

export const rim = (g, x, y, z0, z1, R, w) => {
  g.push().move(x, y, z0).rotX(Math.PI / 2)
  g.lathe(0, 0, 0, [[R, 0], [R, z1 - z0], [R + w, z1 - z0], [R + w, 0]], 34)
  g.pop()
}

const flex = (g, P, R) => {
  g.set(STEEL, ZINC, O)
  const C = curve(P, g.low ? 14 : 22)
  g.tube(C, R, 12)
  for (let i = 1; i < C.length - 1; i += 2) {
    const a = C[i]
    const b = C[i + 1]
    const d = b.map((v, q) => (v - a[q]) * .25)
    g.cyl(a, a.map((v, q) => v + d[q]), R * 1.06, R * 1.06, 12, false)
  }
}

Object.assign(PROPS, alone({
  // the same, against a wall
  airbox(c) {
    c.g.push().move(0, 0, .64)
    PROPS.handler(c, 1)
    c.g.pop()
  },
  // the thing that moves the air for a whole section: white, humming, looked after
  handler(c, wall = 0) {
    const { g, r, H } = c
    const on = c.lampState(.75) > 0
    const lost = r.r(-.8, .8)
    g.set(CERAMIC, SHELL, S2).slab(-1.25, .12, -.55, 1.25, 1.75, .55, .05)
    g.hit(0, .9, 0, 2.5, 1.8, 1.1)
    g.solid = false
    g.set(RUBBER, [.4, .4, .42], O).slab(-1.18, 0, -.48, 1.18, .13, .48, .01)
    g.set(CERAMIC, [.95, .5, .06], S2).slab(-1.253, .3, -.553, 1.253, .325, .553, .002)
    for (const x of [-.66, .66]) {
      g.set(RUBBER, [.14, .14, .15], SPUN).cyl([x, 1.0, .53], [x, 1.0, .556], .48, .48, 30)
      g.set(STEEL, DARK, O)
      rim(g, x, 1, .54, .64, .48, .045)
      if (on) {
        g.set(GLOW, [.2, .5, .52], { rust: 0, grow: 0, ex: 1 })
      } else {
        g.set(RUBBER, [.2, .2, .2], O)
      }
      rim(g, x, 1, .55, .562, .4, .02)
      rotor(c, x, 1, .59, .45, 5, x > 0 ? 34 : -34)
      guard(g, x, 1, .635, .47, 5)
    }
    // filter drawers
    for (let i = 0; i < 4; i++) {
      const x = -.93 + i * .62
      g.set(CERAMIC, [.8, .82, .82], S2).slab(x - .28, .42, -.575, x + .28, 1.55, -.55, .01)
      g.set(STEEL, DARK, O).slab(x - .1, .95, -.6, x + .1, .98, -.575, .005)
    }
    g.set(on ? LAMP : RUBBER, on ? [.4, 1, .6] : [.2, .2, .2], { ...O, ex: on ? 1 : 0 }).slab(-1.05, 1.64, .55, 1.05,
      1.652, .556, 0)
    const top = H - .22
    for (const s of [-1, 1]) {
      if (wall) {
        flex(g, [[s * .62, 1.74, 0], [s * .62, 2.15, 0], [s * .5, H - .5, -.12], [s * .5, H, -.12]], .17)
      } else {
        flex(g, [[s * .62, 1.74, 0], [s * .62, 2.2, 0], [s * .72, top - .12, .05 * s], [s * 1.2, top, .1 * s], [
          s * 1.62,
          top + .02,
          .1 * s
        ], [s * 1.8, H, .1 * s]], .17)
      }
    }
    g.set(STEEL, ZINC, O)
    for (const s of [-1, 1]) {
      g.cyl([s * (wall ? .5 : 1.8), H - .07, wall ? -.12 : .1 * s], [s * (wall ? .5 : 1.8), H, wall ? -.12 : .1 * s],
        .2, .29, 22)
    }
    g.set(STEEL, ZINC, O)
    for (const s of [-1, 1]) g.cyl([s * .62, 1.74, 0], [s * .62, 1.82, 0], .24, .2, 22)
    g.solid = true
    c.airs.push({ t: 'fan', p: g.pt([0, 1, .8]), on: on ? 1 : 0, r: .6 })
    if (on) c.lamp([0, 1.3, 1], [.2, .5, .42], 1, 4)
    c.surf([lost, 1.76, .2])
    c.use('look', [0, 1, .6], { what: on ? 'handler' : 'deadfan', label: 'The air' })
  }
}))

// k: as for homes() in bots.js. Ducts and outlets, after everything else, above everybody's head
// Where the long duct under the ceiling goes, if this room has one: { s, lo, hi } across the room. Asked before the
// pipes are laid, which keep clear of it.
export function ductLane({ room, W, D, H, T, big, fitted }, r = diceFor('vents', room.seed)) {
  if (room.den || room.nest || room.space || room.giant || room.sealed || T < .15 || H < 2.8 ||
    ['ladder', 'lift', 'quiet', 'upside', 'drift', 'station', 'duct', 'tram'].includes(room.type))
  {
    return null
  }
  // pipes.js draws it, from the plan. Halls and the like only get their outlets here, where the plan brings air in
  return planned(room) ? null : { r, ins: airInto(room) }
  const corr = room.type === 'corridor'
  const X = room.along ? room.along === 'x' : W >= D
  const Q = X ? D : W
  const w = corr ? .36 : .46
  if (r.f() >= (corr ? .42 : fitted || big ? 0 : .5)) return { r }
  const s = r.f() < .5 ? 1 : 0
  const a = s ? Q - T - .5 - w : T + .5
  const lo = X ? a : Q - a - w
  return { r, s, w, lo, hi: lo + w }
}

export function airways(k) {
  const { c, g, room, W, D, H, T, inWall, sides, cond } = k
  const lane = ductLane(k)
  if (!lane) return
  const corr = room.type === 'corridor'
  const r = lane.r
  g.own(r, c)
  const X = room.along ? room.along === 'x' : W >= D
  const L = X ? W : D
  const Q = X ? D : W
  const { s, w, lo } = lane
  const seen = lo !== undefined
  const ribbon = (p, n) => {
    if (r.f() < .75) {
      c.airs.push({ t: 'ribbon', p: g.pt(p), n: g.pt(n).map((v, i) => v - g.pt(p)[i]), c: r.i(0, 3), on: 1 })
    }
  }
  // one long duct, made of two metre lengths. Zinc keeps the rust off for a while: where everything rusts it is a step
  // behind the pipes, and it goes at the joints first. A tint over 1.15 would count as stainless
  if (lane.ins) {
    if (!k.wet) {
      for (const [w, v] of lane.ins) {
        outlet({ c, g, T, size: [W, D], sides, r }, w, v, Math.min(H - .42, 3))
      }
    }
  } else if (seen) {
    g.push()
    if (!X) g.move(W, 0, 0).rotY(-Math.PI / 2)
    const h = corr ? .27 : .36
    const t0 = s ? Q - T - .5 - w : T + .5
    const t1 = t0 + w
    const y1 = H - .03
    const y0 = y1 - h
    const a = T
    const b = L - T
    const n = Math.max(1, Math.round((b - a) / 2))
    const l = (b - a) / n
    const rusty = { kept: 0, worn: .5, green: .5, foul: .95 }[cond]
    const old = { green: [1.04, 1.07, 1.09], foul: [.93, .95, .97] }[cond] || ZINC
    const gone = cond === 'foul' || cond === 'worn' ? r.i(0, n * 2) : -1
    for (let i = 0; i < n; i++) {
      const x = a + i * l
      if (i === gone) {
        g.set(RUBBER, [.12, .12, .12], O).slab(x - .004, y0 + .015, t0 + .015, x + .004, y1, t1 - .015, 0).slab(
          x + l - .004,
          y0 + .015,
          t0 + .015,
          x + l + .004,
          y1,
          t1 - .015,
          0
        )
        continue
      }
      ;(cond === 'kept' || cond === 'worn'
        ? g.set(CERAMIC, [.78, .81, .82], { rust: rusty, grow: rusty * .6, ex: 4 })
        : g.set(STEEL, old, { rust: rusty, grow: rusty })).slab(x + .004, y0, t0, x + l - .004, y1, t1, .006)
      g.set(STEEL, old.map(v => v * .82), { rust: Math.min(1, rusty * 1.4), grow: rusty }).slab(x - .018, y0 - .018,
        t0 - .018, x + .018, y1, t1 + .018, .003)
      if (i % 2 === 1 - (n & 1) || n === 1) {
        const m = x + l / 2
        const z = s ? t0 : t1
        const d = s ? -1 : 1
        g.set(CERAMIC, SHELL, S2).slab(m - .27, y0 + .04, Math.min(z, z + d * .025), m + .27, y1 - .05,
          Math.max(z, z + d * .025), .004)
        g.set(RUBBER, [.15, .15, .16], O)
        for (let q = 0; q < 4; q++) {
          g.slab(m - .24, y0 + .06 + q * (h - .14) / 4, Math.min(z + d * .024, z + d * .028), m + .24,
            y0 + .06 + q * (h - .14) / 4 + .022, Math.max(z + d * .024, z + d * .028), 0)
        }
        ribbon([m, y0 + .05, z + d * .035], [m, y0 + .05, z + d * 1.035])
      }
    }
    g.pop()
  } else if (!k.wet) {
    const want = corr ? Math.ceil(L / 14) : 1
    for (let q = 0, t = 0; q < want && t < 16; t++) {
      const side = r.pick(corr ? (W > D ? ['z0', 'z1'] : ['x0', 'x1']) : ['x0', 'x1', 'z0', 'z1'])
      inWall(side, len => { // a small white outlet high on the wall
        const u = r.r(T + .5, len - T - .5)
        const y = Math.min(H - .42, 3)
        if (sides[side].some(h => Math.abs(u - h.u) < h.w / 2 + .85)) return
        if ((k.plates || []).some(([o, l]) => {
          const p = g.pt([u, 0, T])
          return Math.hypot(o[0] - p[0], o[2] - p[2]) < l + .4
        })) {
          return
        }
        if (c.keep) {
          const f = g.aabb(u, y, T, .7, .3, .3)
          if (c.keep.some(b => [0, 1, 2].every(j => b[j] < f[j + 3] && b[j + 3] > f[j]))) return
        }
        q++
        g.set(CERAMIC, SHELL, S2).slab(u - .3, y - .12, T - .02, u + .3, y + .12, T + .07, .02)
        g.set(RUBBER, [.15, .15, .16], O)
        for (let i = 0; i < 4; i++) {
          g.slab(u - .25, y - .085 + i * .046, T + .068, u + .25, y - .062 + i * .046, T + .0715, 0)
        }
        ribbon([u, y - .1, T + .08], [u, y - .1, T + 1.08])
      })
    }
  }
  g.back()
}
