// Cockroaches, beetles and spiders go where they like: over the deck, up the walls, across the ceiling, along shelves
// and round the edge of a table to its underside.
// They feel their way over the triangles that are really drawn. A step is planned a few centimetres at a time, and only
// so many steps are planned
// per picture (BUDGET), however many of them there are; in between they simply glide from one foothold to the next.
import { M } from '../ship/geo.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('beetles')
const TAU = Math.PI * 2
const LIFT = .012
const BUDGET = [3, 5, 10, 14]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]

const unit = a => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const along = (h, n) => unit(add(h, n, -dot(h, n)))
const SOFT = new Set([M.LEAF, M.WATER, M.GLOW, M.FUR]) // nothing to hold on to
const THIN = new Set([M.LEAF, M.FUR])

// The nearest drawn triangle along a short line, in the room's own coordinates: [distance, normal towards where the
// line came from, material]
export function touch(d, o, r, max, all) { // all: light, liquid and glass count too
  const g = d.mesh?.geometry
  if (!g?.index) return null
  const P = g.attributes.position.array
  const I = g.index.array
  const T = g.attributes.mat
  const W = T?.size
  const B = d.mesh.boxes
  const F = d.mesh.fine
  let best = max
  let hit = -1
  const ox = o[0]
  const oy = o[1]
  const oz = o[2]
  const rx = r[0]
  const ry = r[1]
  const rz = r[2]
  let lx
  let ly
  let lz
  let hx
  let hy
  let hz
  const span = () => {
    const ex = ox + rx * best
    const ey = oy + ry * best
    const ez = oz + rz * best
    lx = Math.min(ox, ex)
    hx = Math.max(ox, ex)
    ly = Math.min(oy, ey)
    hy = Math.max(oy, ey)
    lz = Math.min(oz, ez)
    hz = Math.max(oz, ez)
  }
  span()
  for (let b = 0; b < B.length; b += 6) {
    if (B[b] > hx || B[b + 3] < lx || B[b + 1] > hy || B[b + 4] < ly || B[b + 2] > hz || B[b + 5] < lz) {
      continue
    }
    // eight smaller boxes in each, of 32 triangles
    for (let c = b * 8, z = Math.min(F.length, c + 48); c < z; c += 6) {
      if (F[c] > hx || F[c + 3] < lx || F[c + 1] > hy || F[c + 4] < ly || F[c + 2] > hz || F[c + 5] < lz) {
        continue
      }
      for (let i = c * 16, e = Math.min(I.length, i + 96); i < e; i += 3) { // Möller and Trumbore
        const a = I[i] * 3
        const ax = P[a]
        const ay = P[a + 1]
        const az = P[a + 2]
        const q = I[i + 1] * 3
        const s = I[i + 2] * 3
        const ux = P[q] - ax
        const uy = P[q + 1] - ay
        const uz = P[q + 2] - az
        const vx = P[s] - ax
        const vy = P[s + 1] - ay
        const vz = P[s + 2] - az
        const jx = ry * vz - rz * vy
        const jy = rz * vx - rx * vz
        const jz = rx * vy - ry * vx
        const det = ux * jx + uy * jy + uz * jz
        if (det < 1e-10) continue /* edge on, or its back, which is never drawn */
        const f = 1 / det
        const sx = ox - ax
        const sy = oy - ay
        const sz = oz - az
        const u = f * (sx * jx + sy * jy + sz * jz)
        if (u < 0 || u > 1) continue
        const kx = sy * uz - sz * uy
        const ky = sz * ux - sx * uz
        const kz = sx * uy - sy * ux
        const v = f * (rx * kx + ry * ky + rz * kz)
        if (v < 0 || u + v > 1) continue
        const t = f * (vx * kx + vy * ky + vz * kz)
        if (t > 1e-5 && t < best && !(T && (all ? THIN : SOFT).has(Math.round(T.array[I[i] * W])))) {
          best = t
          hit = i
          span()
        }
      }
    }
  }
  if (hit < 0) return null
  const p = k => {
    const j = I[hit + k] * 3
    return [P[j], P[j + 1], P[j + 2]]
  }
  const a = p(0)
  let n = unit(cross(add(p(1), a, -1), add(p(2), a, -1)))
  if (dot(n, r) > 0) n = n.map(v => -v)
  return [best, n, T ? Math.round(T.array[I[hit] * W]) : 0, hit]
}

// The next foothold, L metres on: up what stands in the way, on along the surface, or round the edge of it.
export function step(d, p, n, h, L) {
  const o = add(p, n, LIFT)
  let t = touch(d, o, h, L + .02)
  if (t) {
    const m = t[1]
    if (dot(m, n) > .97) return null
    const q = add(o, h, t[0])
    return { p: q, n: m, h: along(add(n, h, .02), m), up: 1 }
  }
  const e = add(o, h, L)
  t = touch(d, e, n.map(v => -v), LIFT + .022)
  if (t) return { p: add(e, n, -t[0]), n: t[1], h: along(h, t[1]) }
  t = touch(d, add(add(p, n, -.008), h, L), h.map(v => -v), L + .01)
  if (t && t[0] < L) {
    return { p: add(add(add(p, n, -.008), h, L), h, -t[0]), n: t[1], h: along(n.map(v => -v), t[1]), edge: 1 }
  }
  return null
}

// Which way up and which way it looks, in two numbers. face() in POSE (insects.js) reads them back.
export function facing(n, h) {
  const k = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2])
  let u = n[0] / k
  let v = n[2] / k
  if (n[1] < 0) {
    ;[u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]
  }
  const iu = Math.round((u * .5 + .5) * 2047)
  const iv = Math.round((v * .5 + .5) * 2047)
  const m = unfold(iu, iv)
  const [a, b] = base(m)
  return [8 + iu * 2048 + iv, Math.atan2(dot(h, b), dot(h, a))]
}

const unfold = (iu, iv) => {
  let u = iu / 2047 * 2 - 1
  let v = iv / 2047 * 2 - 1
  const y = 1 - Math.abs(u) - Math.abs(v)
  if (y < 0) {
    ;[u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]
  }
  return unit([u, y, v])
}

const base = n => {
  const a = unit(cross(Math.abs(n[1]) > .7 ? [1, 0, 0] : [0, 1, 0], n))
  return [a, cross(n, a)]
}

export const FACE = `
  if (a.w > 7.5) {
    let k = a.w - 8.;
    let iu = floor(k / 2048.);
    var o = vec2f(iu, k - iu * 2048.) / 2047. * 2. - 1.;
    let y = 1. - abs(o.x) - abs(o.y);
    if (y < 0.) { o = (1. - abs(o.yx)) * select(vec2f(1.), vec2f(-1.), o < vec2f(0.)); }
    let n = normalize(vec3f(o.x, y, o.y));
    let e = normalize(cross(select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), abs(n.y) > .7), n));
    let f = e * c + cross(n, e) * s;
    return cross(n, f) * q.x + n * q.y + f * q.z + ip.xyz * (1. - isN);
  }
`

// walk, run: metres a second. shy: runs when he is this near. slip: may vanish in under the wall. lose: chance of
// losing its grip on a ceiling. rest: longest pause. hop: length of a step
export const KIND = {
  roach: { walk: .13, run: 1.05, shy: .9, slip: .3, lose: .04, rest: 7, hop: .035, legs: 62 },
  beetle: { walk: .05, run: .4, shy: .35, slip: .3, lose: .03, rest: 9, hop: .03, legs: 70 },
  spider: { walk: .11, run: 1.2, shy: 1.1, slip: 0, lose: 0, rest: 24, hop: .05, legs: 34, dash: 1 }
}

export class Crawlers {
  constructor(bugs) {
    this.b = bugs
    this.left = 0
    this.turn = 0
    this.max = BUDGET[bugs.R.t.life]
  }

  // Somewhere on any surface of the room, but never where he would see it appear.
  put(h, d, more) {
    const S = d.size
    const o = [.4 + luck.f() * (S[0] - .8), .3 + luck.f() * (Math.min(S[1], 3.2) - .5), .4 + luck.f() * (S[2] - .8)]
    const z = luck.f() * 2 - 1
    const a = luck.f() * TAU
    const q = Math.sqrt(1 - z * z)
    const r = [q * Math.cos(a), z, q * Math.sin(a)]
    const t = touch(d, o, r, 5)
    if (!t || !this.inside(d, add(o, r, t[0]))) return
    const p = add(o, r, t[0])
    const w = p.map((v, i) => v + d.org[i])
    const P = this.b.pl.p
    const dist = Math.hypot(w[0] - P[0], w[1] - P[1] - 1.2, w[2] - P[2])
    if (dist < 2 || dist < 9 && this.seen(w, dist, d)) return
    const n = t[1]
    if (d.wet && p[1] < this.b.w.level(d) + .02) return
    const c = add(w, n, .12)
    if (this.b.w.solid(c, .01, c[1] - .01, c[1] + .01, this.b.buf, d.room).length) return
    const g = along([luck.f() - .5, luck.f() - .5, luck.f() - .5], n)
    this.b.add(h, d, w, { p0: p, n, h: g, a: null, k: 1, n0: luck.f(), v: 0, s: 1 + luck.f() * .5, st: 'sit',
      t: luck.f() * 6, luck: luck.split(), ...more })
  }

  seen(w, dist) {
    const e = this.b.pl
    const f = e.dir()
    const o = [e.p[0], e.p[1] + e.h, e.p[2]]
    const v = [w[0] - o[0], w[1] - o[1], w[2] - o[2]]
    const l = Math.hypot(...v)
    return this.b.w.ray(o, v.map(x => x / l), l)[0] > l - .1 &&
      ((w[0] - e.p[0]) * f[0] + (w[1] - e.p[1] - e.h) * f[1] + (w[2] - e.p[2]) * f[2]) / dist > .35
  }

  // one purse of footholds for all of them, every picture
  begin() {
    this.left = this.max
    this.beat = (this.beat || 0) + 1
  }

  update(h, dt, noise, beam, far, K) {
    const P = this.b.pl.p
    const T = this.b.R.time
    const L = h.list
    const N = L.length
    if (N) this.turn = (this.turn + 1) % N
    const gone = new Set()
    for (let i = 0; i < N; i++) {
      // behind a wall they live in every fourth picture, and make up for it
      const j = (i + this.turn) % N
      const a = L[j]
      let t = dt
      if (!this.b.w.visible.has(a.room.id)) {
        a.lag = (a.lag || 0) + dt
        if (this.beat + j & 3) continue
      }
      if (a.lag) {
        t = Math.max(dt,
          Math.min(.1,
            a.lag)) /* j, not i: i moves on together with the beat, and the same ones would miss their turn again and again */
        a.lag = 0
      }
      if (this.one(a, t, noise, beam, far, P, T, K) === false) gone.add(a)
    }
    if (gone.size) h.list = L.filter(a => !gone.has(a))
  }

  one(a, dt, noise, beam, far, P, T, K) {
    const O = a.room.org
    a.c = a.p
    if (a.st === 'dead') {
      return !far(a) && a.t > 0 && ((a.t -= dt), a.t < .5 && (a.s *= 1 - dt * 6), true)
    }
    if (far(a) || Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) > 17 ||
      a.room.wet && a.st !== 'fall' && a.p0[1] < this.b.w.level(a.room))
    {
      return false
    }
    a.t -= dt
    const D = Math.hypot(a.p[0] - P[0], a.p[1] - P[1] - 1, a.p[2] - P[2])
    // flat as a coin, in under the edge of the wall
    if (a.st === 'slip') {
      a.s -= dt * 7
      a.v = .5
      a.ph += dt * 60
      return a.s > .1
    }
    if (a.st === 'fall' && a.dead) return this.tumble(a, dt, D)
    if (a.st === 'fall') {
      a.vy += dt * 9.8
      a.p0 = [a.p0[0], a.p0[1] - a.vy * dt, a.p0[2]]
      a.h = along(add(a.h, cross(a.n, a.h), dt * 9), a.n)
      if (a.p0[1] <= a.y) {
        a.p0[1] = a.y
        a.n = a.m
        a.h = along(a.h, a.m)
        a.st = 'run'
        a.t = 1.5
        if (D < 6) this.b.audio.patter(a.p)
      }
      return this.show(a)
    }
    // away from him, never quite straight
    if (a.st !== 'run' &&
      (a.fear || D < Math.max(K.shy, noise * 1.5) || beam && D < 7 && a.luck.chance(dt * 5) && beam(a.p)))
    {
      a.fear = 0
      if (K.dash && D < 5) this.b.audio.patter(a.p)
      a.st = 'run'
      a.t = K.dash ? .5 + a.luck.f() * .9 : 1.5 + a.luck.f() * 3
      const w = [a.p[0] - P[0], a.p[1] - P[1] - 1, a.p[2] - P[2]]
      const e = along(w, a.n)
      a.h = along(add(e, cross(a.n, e), a.luck.f() * 1.4 - .7), a.n)
      a.a = null
    }
    if (a.st === 'sit') {
      a.v = 0
      if (a.t > 0) return this.show(a)
      if (a.n[1] < -.8 && a.luck.chance(K.lose) && this.drop(a)) return this.show(a)
      a.st = 'walk'
      a.t = 1 + a.luck.f() * 6
      a.h = along(add(a.h, cross(a.n, a.h), a.luck.f() * 4 - 2), a.n)
    }
    if (a.t < 0) {
      a.st = 'sit'
      a.t = a.luck.f() * K.rest
    }
    const run = a.st === 'run'
    const sp = (run ? K.run : K.walk) * (.8 + a.n0 * .4)
    a.ph += dt * (run ? K.legs : K.legs * .25)
    a.v = .5
    if (!a.a) { // the next foothold
      if (this.left <= 0) return this.show(a)
      this.left--
      const bend = Math.sin(T * (run ? 5 : 1.7) + a.n0 * 40) * (run ? .22 : .16)
      const w = along(add(a.h, cross(a.n, a.h), bend), a.n)
      const s = step(a.room, a.p0, a.n, w, run ? K.hop * 1.7 : K.hop)
      const S = a.room.size
      const k = s?.p
      const wet = a.room.wet ? this.b.w.level(a.room) + .02 : -1
      if (!s || k[1] < wet || !this.inside(a.room, k) || s.edge && !touch(a.room, add(k, s.n, LIFT), s.n, 30)) {
        a.fail = (a.fail || 0) + 1
        if (a.fail > 7) {
          a.fail = 0
          if (a.n[1] < .8 && this.drop(a)) return true
          if (!this.probe(a.room, a)) return false
          a.st = 'sit'
          a.t = 2 + a.luck.f() * 5
        }
        a.h = along(add(a.h, cross(a.n, a.h), (a.luck.chance(.5) ? -1 : 1) * (.6 + a.luck.f() * 2)), a.n)
        return this.show(a)
      }
      a.fail = 0
      if (run && s.up && a.n[1] > .8 && a.p0[1] < .3 && Math.abs(s.n[1]) < .3 && a.luck.chance(K.slip)) {
        a.st = 'slip'
        return true
      }
      a.a = { p: a.p0, n: a.n, h: w }
      a.b = s
      a.k = 0
      a.len = Math.max(.012, Math.hypot(...add(s.p, a.p0, -1)))
    }
    a.k = Math.min(1, a.k + sp * dt / a.len)
    const A = a.a
    const B = a.b
    const k = a.k
    a.p0 = add(A.p, add(B.p, A.p, -1), k)
    const n = unit(add(A.n.map(v => v * (1 - k)), B.n, k))
    a.n = n
    a.h = along(add(A.h.map(v => v * (1 - k)), B.h, k), n)
    if (k >= 1) {
      a.p0 = B.p
      a.n = B.n
      a.h = B.h
      a.a = null
    }
    return this.show(a)
  }

  // Not round the door frame to the back of the wall. What faces out of the room has nothing in front of it, which is
  // what the long look in one() finds.
  inside(d, k) {
    const T = d.T - .03
    const S = d.size
    return k[0] > T && k[2] > T && k[0] < S[0] - T && k[2] < S[2] - T && k[1] > -.05 && k[1] < S[1]
  }

  probe(d, a) {
    return touch(d, add(a.p0, a.n, LIFT), a.n.map(v => -v), .03)
  }
  open(d, a) {
    return touch(d, add(a.p0, a.n, LIFT), a.n, 30)
  }

  // Hit or shot: it lets go, turns over on the way down and lies on its back with its legs folded in
  kill(a, push) {
    const t = touch(a.room, add(a.p0, a.n, .03), [0, -1, 0], 30)
    a.y = t ? a.p0[1] - t[0] + a.n[1] * .03 : 0
    a.p0 = add(a.p0, a.n, .03)
    a.dead = 1
    a.vy = -.4
    a.u = push || [0, 0, 0]
    a.a = null
    a.st = 'fall'
    a.t = 150
    a.r0 = a.luck.f() * 6
  }

  tumble(a, dt) {
    a.vy += dt * 9.8
    const q = [a.p0[0] + a.u[0] * dt, a.p0[1], a.p0[2] + a.u[2] * dt]
    if (this.inside(a.room, q) && !(touch(a.room, a.p0, unit([a.u[0], 0, a.u[2] + 1e-6]), .06))) {
      a.p0 = q
    }
    const t = touch(a.room, [a.p0[0], a.p0[1] + .02, a.p0[2]], [0, -1, 0], .04 + a.vy * dt)
    const hit = t && t[1][1] > .4
    a.p0 = [a.p0[0], hit ? a.p0[1] + .02 - t[0] : a.p0[1] - a.vy * dt, a.p0[2]]
    const down = hit ? t[1].map(v => -v) : [0, -1, 0]
    a.v = -1
    a.n = unit(add(a.n, down, hit ? 40 : dt * 14).map((v, i) => v + (i ? 0 : 1e-4)))
    a.h = along(add(a.h, cross(a.n, a.h), dt * 7), a.n)
    if (hit) {
      a.st = 'dead'
      a.p0 = add(a.p0, t[1], (a.tall || .012) * a.s)
      this.b.audio.noise(a.p, .1, .05, 700, 1, 'lowpass', .3, .002)
    } else if (a.p0[1] < -.5) return false
    return this.show(a)
  }

  drop(a) {
    const t = touch(a.room, add(a.p0, a.n, .02), [0, -1, 0], 4)
    if (!t || t[1][1] < .5) return false
    a.y = a.p0[1] - t[0]
    a.p0 = add(a.p0, a.n, .02)
    a.m = t[1]
    a.vy = 0
    a.a = null
    a.st = 'fall'
    return true
  }

  show(a) {
    const O = a.room.org
    a.p = [a.p0[0] + O[0], a.p0[1] + O[1], a.p0[2] + O[2]]
    ;[a.id, a.yaw] = facing(a.n, a.h)
    return true
  }
}
