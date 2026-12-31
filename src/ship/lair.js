// Where a weaver lives (weaverAt() in plan.js): silk, and what it leaves behind. The nearer the lair, the more of it,
// so that somebody who looks at the floor knows in time.
// room.web: 0-1, how near. room.lair: its own length of tunnel. The animal itself is game/weaver.js.
import { M, curve } from './geo.js'

const { RUBBER, FUR, FLESH, CERAMIC, FABRIC, PAPER } = M
const NO = { rust: 0, grow: 0 }
const TAU = Math.PI * 2
const SILK = [1.25, 1.25, 1.2]
const BONE = [.98, .92, .76]
// the funnel: metres along the lair, and the angle on the tube (0 is level with the axis, on the hull side)
export const HOME = 7
export const HOLE = .62
const thread = (g, P, q = .0028) => g.tube(P, q, 3)

// Lying on its side, legs out, for some time. dry: flat, and grey
export function deadRat(g, r, dry) {
  // haunches, chest
  const t = dry ? [1.35, 1.2, 1] : [1.7, 1.35, 1.05]
  const k = dry ? .6 : 1
  const y = .03 * k
  const skin = [1.5, 1.05, .95]
  g.set(FUR, t, NO).blob(0, y, -.052, .046, .034 * k, .062, 14, .03).blob(.004, y, .018, .037, .029 * k, .062, 14, .03)
  g.cyl([0, y * .95, .055], [-.012, y * .72, .1], .029 * k, .022 * k, 12).blob(-.012, y * .72, .1, .021, .021 * k, .026,
    12, 0).cyl([-.013, y * .72, .108], [-.022, y * .42, .152], .018 * k, .0045, 10)
  g.set(FLESH, skin, NO).blob(-.0225, y * .4, .153, .005, .004, .005, 7, 0).blob(-.006, y * .72 + .02 * k, .088, .012,
    .012, .004, 9, 0)
  g.set(RUBBER, [.05, .05, .05], NO).blob(-.012, y * .72 + .018 * k, .115, .004, .003, .004, 6, 0)
  for (const [z, a, h] of [[.048, .5, 0], [.03, .1, .012], [-.06, -.2, 0], [-.078, -.55, .012]]) {
    const e = [.058, .012 + h * .6, z + a * .03]
    g.set(FUR, t, NO).cyl([.024, y * .8 + h, z], e, .0125 * k, .006, 8)
    g.set(FLESH, skin, NO).cyl(e, [.074, .006, z + a * .055], .0038, .003, 6).blob(.079, .005, z + a * .065, .0065,
      .0028, .005, 6, 0)
  }
  g.set(FLESH, skin, NO)
  const T = curve([[-.004, y * .7, -.108], [.012, .009, -.15], [-.012, .006, -.2], [.014, .005, -.262]], 7)
  for (let i = 0; i < T.length - 1; i++) {
    g.cyl(T[i], T[i + 1], .0062 - i * .00065, .0055 - i * .00065, 6, false)
  }
}

// z = 1 a cat, about .55 a rat. On its side, a little pulled apart
export function bones(g, r, cat) {
  r.apart(() => skeleton(g, r, cat))
}

function skeleton(g, r, cat) {
  const z = cat ? 1 : .5
  const n = cat ? 13 : 11
  const q = .006 * z
  const S = i => {
    const u = i / (n - 1)
    return [Math.sin(u * 2.6) * .05 * z, .016 * z, (.17 - u * .36) * z]
  }
  g.set(CERAMIC, BONE, { ...NO, ex: 2 })
  for (let i = 0; i < n; i++) {
    const p = S(i)
    g.push().move(p[0] + r.r(-.004, .004) * z, p[1], p[2]).rotY(r.r(-.3, .3))
    g.box(0, 0, 0, .017 * z, .013 * z, .016 * z, .003 * z).box(-.011 * z, .004 * z, 0, .014 * z, .004 * z, .006 * z,
      .001)
    g.pop()
  }
  // ribs, both sides fallen together
  for (let i = 0; i < (g.low ? 6 : 8); i++) {
    const [x, y, a] = S(1.6 + i * (n * .055))
    const L = (.075 - Math.abs(i - 3) * .008) * z
    const off = r.f() < .15 ? .03 * z : 0
    for (const s of [0, 1]) {
      thread(g,
        curve([[x + .005 * z, y, a], [x + L * .5, y + (s ? .034 : .002) * z, a - .008 * z], [x + L + off,
          y * .6 + (s ? .014 : 0) * z, a - .02 * z]], 4), q * .42)
    }
  }
  {
    const [x, , a] = S(0)
    const k = cat ? 1 : .8
    g.push().move(x - .012 * z, 0, a + .055 * z).rotY(r.r(-.6, .3)).rotZ(.35)
    g.blob(0, .03 * z * k, 0, .029 * z * k, .026 * z * k, .036 * z * k, 12, .02).blob(0, .021 * z * k,
      (cat ? .034 : .044) * z, .016 * z * k, .013 * z * k, (cat ? .022 : .034) * z, 9, .02)
    g.tube(
      curve([[-.02 * z, .012 * z, 0], [-.012 * z, .004 * z, .035 * z], [0, .005 * z, .058 * z], [.012 * z, .004 * z,
        .035 * z], [.02 * z, .012 * z, 0]], 8),
      q * .6,
      4
    )
    g.set(RUBBER, [.08, .07, .06], NO)
    for (const s of [-1, 1]) {
      g.blob(s * .0175 * z * k, .034 * z * k, .022 * z * k, .0095 * z, .0095 * z, .008 * z, 8, 0)
    }
    g.set(CERAMIC, BONE, { ...NO, ex: 2 })
    for (const s of [-1, 1]) {
      g.cyl([s * .006 * z, .014 * z, (cat ? .05 : .073) * z], [s * .006 * z, .001, (cat ? .052 : .076) * z], .0026 * z,
        .0005, 4, false)
    }
    g.pop()
  }
  for (const [i, s, a] of [[2, 1, .3], [2.6, 1, -.25], [n - 2.4, 1, .25], [n - 2, 1, -.35]]) {
    const [x, , b] = S(i)
    const k1 = [x + s * .07 * z, .009 * z, b + a * .06 * z + r.r(-.01, .01) * z]
    const k2 = [k1[0] + .055 * z, .006 * z, k1[2] - a * .16 * z + r.r(-.01, .01) * z]
    g.cyl([x + .012 * z, .012 * z, b], k1, .0052 * z, .0042 * z, 6).cyl([k1[0] + .004 * z, k1[1], k1[2] - a * .01 * z],
      k2, .004 * z, .003 * z, 6)
    g.blob(...k1, .0065 * z, .0055 * z, .0065 * z, 6, 0)
    for (let f = -1; f < 2; f++) {
      g.cyl(k2, [k2[0] + .024 * z, .003 * z, k2[2] + f * .009 * z], .0018 * z, .001 * z, 4, false)
    }
  }
  for (let i = 0; i < (g.low ? 7 : 11); i++) {
    const u = i / 10
    const [x, , a] = S(n - 1)
    g.box(x + Math.sin(u * 2.2) * .06 * z, .006 * z, a - .02 * z - u * (cat ? .22 : .19) * z, .007 * z * (1.2 - u * .7),
      .006 * z, .011 * z, .001)
  }
}

export function bundle(g, r, L) { // something wrapped, hanging head down
  g.set(FABRIC, [1.15, 1.13, 1.05], NO).tube(
    curve([[0, 0, 0], [.004, -L * .2, .002], [0, -L * .55, 0], [.006, -L * .85, 0], [0, -L, 0]], 10),
    u => L * .2 * Math.pow(Math.sin(Math.PI * Math.min(1, .04 + u * .93)), .75) + .002,
    10
  )
  g.set(PAPER, SILK, NO)
  for (let i = 0; i < 6; i++) {
    const y = -L * (.18 + i * .12)
    const q = L * .2 * Math.pow(Math.sin(Math.PI * (.04 - y / L * .93)), .75) + .003
    const a = r.r(0, 6)
    thread(g,
      Array.from({ length: 10 },
        (_, k) => [Math.cos(a + k * .7) * q, y + (k - 5) * L * .012, Math.sin(a + k * .7) * q]), .0016)
  }
  g.set(PAPER, SILK, NO)
}

export const litter = (g, r) => {
  const k = r.f()
  if (k < .3) {
    deadRat(g, r, 0)
  } else if (k < .48) {
    deadRat(g, r, 1)
  } else {
    bones(g, r, 0)
  }
}

// In a tunnel, after everything else. t: { R, Y, m, top, at }. Returns the sheets that are strung across: [x, side,
// where the edge is]
export function lair(k, r, t) {
  const { c, g, room, W } = k
  const { R, Y, m, top, at } = t
  const z = R / 1.62
  const near = room.web
  const out = []
  g.solid = false
  g.rng = c.r = r
  // drawn first: a phone draws fewer of the rest
  const P = (x, a, lift = 0) => {
    const [, y, w] = at(0, a)
    return [x, y - Math.sin(a) * lift, w - Math.cos(a) * lift]
  }
  const S = room.lair
    ? [HOME - 3.4, HOME + 3.4].concat(W > 13 ? [W - 2.6] : [])
    : near > .5 && r.f() < .7
    ? [r.r(3, W - 3)]
    : []
  // under the funnel most of all
  const n = Math.round(W * (room.lair ? 1.5 : near * .5))
  for (let i = 0; i < n; i++) {
    g.push().move(room.lair && i % 5 < 3 ? HOME + (r.f() + r.f() - 1) * 2.6 : r.r(.8, W - .8), .012,
      m + (r.f() < .6 ? r.pick([-1, 1]) * r.r(.25, .52) : r.r(-.4, .4)) * R).rotY(r.r(0, TAU))
    litter(g, r)
    g.pop()
  }
  if (room.lair || near > .5 && r.f() < .4) {
    g.push().move(room.lair ? HOME + r.r(-1.6, 1.6) : r.r(1, W - 1), .012, m + r.pick([-1, 1]) * R * .42).rotY(
      r.r(0, TAU)
    )
    bones(g, r, 1)
    g.pop()
  }
  for (let i = Math.round(W * near * .55); i--;) {
    const x = r.r(.6, W - .6)
    const a = Math.PI / 2 + r.r(-.75, .75)
    const p = P(x, a)
    const L = r.r(.13, .2) * (.6 + z * .5)
    const d = r.r(.05, .5) * z
    if (p[1] - d - L < top * .62) continue
    g.set(PAPER, SILK, NO)
    thread(g, [p, [p[0], p[1] - d, p[2]]], .002)
    g.push().move(p[0], p[1] - d, p[2]).rotY(r.r(0, 6))
    bundle(g, r, L)
    g.pop()
  }
  // loose ends
  g.set(PAPER, SILK, NO)
  for (let i = Math.round(W * near * 2.2); i--;) {
    const x = r.r(.4, W - .4)
    const a = r.r(-.2, Math.PI + .2)
    const b = a + r.r(.4, 1.1) * r.pick([-1, 1])
    const p = P(x, a)
    const q = P(x + r.r(-.7, .7), Math.max(-.3, Math.min(Math.PI + .3, b)))
    const s = r.r(.02, .12) * z
    thread(g, curve([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - s, (p[2] + q[2]) / 2], q], 5), .0022)
  }
  // sheets: a wheel over one side of the tunnel, with room to get past it on the other
  S.forEach((x, i) => {
    x = Math.round((x - 1) / 2) * 2 + 1 + .35
    const side = (i & 1 ? 1 : -1) * (hashSide(room.seed) ? 1 : -1)
    const e = .14 * R
    const hub = [Y + .12 * R, m + side * (R * .5)]
    const N = 15
    const rim = i => {
      const a = i / N * TAU
      const dy = Math.sin(a)
      const dz = Math.cos(a) * side
      let q = 9
      {
        const oy = hub[0] - Y
        const oz = hub[1] - m
        const b = oy * dy + oz * dz
        const h = oy * oy + oz * oz - R * R * .985
        q = -b + Math.sqrt(b * b - h)
      }
      if (dz * side < -1e-3) q = Math.min(q, (side * (hub[1] - m) - e) / -(dz * side))
      if (dy < 0) q = Math.min(q, (hub[0] - .05) / -dy)
      return [q * r.r(.93, 1), dy, dz]
    }
    const A = Array.from({ length: N }, (_, i) => rim(i))
    const at2 = (i, f, s = 0) => {
      const [q, dy, dz] = A[(i + N) % N]
      return [x + Math.sin(f * 3.14) * .05 * z, hub[0] + dy * q * f - s, hub[1] + dz * q * f]
    }
    for (let j = 0; j < N; j++) thread(g, [at2(j, 0), at2(j, .5), at2(j, 1)], .002)
    for (let j = 0; j < N; j++) thread(g, [at2(j, 1), at2(j + 1, 1)], .003)
    const rings = g.low ? 7 : 11
    for (let q = 1; q <= rings; q++) {
      for (let j = 0; j < N; j++) {
        if (r.f() > .1) {
          const f = .1 + q / (rings + 1) * .88
          const a = at2(j, f)
          const b = at2(j + 1, f)
          thread(g, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .012 * z, (a[2] + b[2]) / 2], b], .0015)
        }
      }
    }
    out.push([x, side, e])
  })
  if (room.lair) { // the funnel: a dark throat in the wall, and the silk that runs into it
    const u = z ** .7
    const F = (a, q, lift) => {
      const x = HOME + Math.cos(a) * q
      const b = HOLE + Math.sin(a) * q / R
      return P(x, b, lift)
    }
    const N = 26
    const r0 = .23 * u
    const An = Array.from({ length: N }, () => r.r(.62, 1.05) * u)
    g.set(RUBBER, [.03, .03, .03], NO)
    for (let i = 0; i < 20; i++) {
      g.quad(F(0, 0, .012), F(i / 20 * TAU, r0 * 1.12, .012), F((i + .5) / 20 * TAU, r0 * 1.12, .012),
        F((i + 1) / 20 * TAU, r0 * 1.12, .012), [0, -Math.sin(HOLE), -Math.cos(HOLE)])
    }
    g.set(PAPER, SILK, NO)
    const Lf = f => .02 + .13 * u * Math.pow(Math.max(0, 1 - f), 1.5)
    const ringAt = (i, f) => {
      const a = i / N * TAU
      return F(a, r0 + (An[i % N] - r0) * f, f > .97 ? .004 : Lf(f))
    }
    for (let i = 0; i < N; i++) {
      thread(g, [0, .12, .35, .65, 1].map(f => ringAt(i, f)), .0032)
    }
    for (let q = 0; q < (g.low ? 9 : 14); q++) {
      const f = (q / (g.low ? 9 : 14)) ** 1.35 * .92
      for (let i = 0; i < N; i++) {
        if (r.f() > f * .3) thread(g, [ringAt(i, f), ringAt(i + 1, f)], q ? .0022 : .006)
      }
    }
    g.set(FABRIC, [.7, .69, .64], NO)
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU
      const b = (i + 1) / N * TAU
      g.quad(F(b, r0, Lf(0)), F(a, r0, Lf(0)), F(a, r0 * .8, .02), F(b, r0 * .8, .02))
      if (r.f() < .7) {
        const p = ringAt(i, .03)
        const q = ringAt(i + 1, .03)
        const s = ringAt(i + 1, .3)
        const t = ringAt(i, .3)
        g.quad(p, t, s, q)
        g.quad(q, s, t, p)
      }
    }
  }
  return out
}

const hashSide = s => (s >>> 7) & 1
