// Tiny geometry kit. Everything in the ship is merged into one vertex format so a whole room is one draw call.
// Vertex: position f32x3 | normal snorm8x4 | uv f32x2 (metres) | color unorm8x4 (tint, ao) | mat uint8x4 (layer, rust,
// growth, extra)
import { VOX } from './core.js'

export const BLANK = 99 // ex for PAPER with nothing printed on it

export const M = {
  PANEL: 0,
  STEEL: 1,
  RUST: 2,
  TREAD: 3,
  GRATE: 4,
  RUBBER: 5,
  MOSS: 6,
  FLESH: 7,
  BARK: 8,
  FABRIC: 9,
  TILE: 10,
  DIRT: 11,
  LEAF: 12,
  SCREEN: 13,
  LAMP: 14,
  CERAMIC: 15,
  FUR: 16,
  GLOW: 17,
  EYE: 18,
  PAPER: 19,
  SIGN: 20,
  WATER: 21,
  // baked like the first twelve. Timber: grain along the longest side. Wallpaper: ex 0 leaves, 1 stripes, 2 squares, 3
  // plain; +4 a dark motif
  TIMBER: 22,
  WALLPAPER: 23,
  CARPET: 24
}

// not a material either: what glows on a plant. It bursts wet, and its share of the plant's light goes with it
export const BULB = 115
// nor this: one lit field of the section plan on the wall, which goes out by itself or with all the others
export const PLAN = 116
export const HOOP = 114 // not a material: a ring of light, hit only on the ring itself

const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
  norm: a => {
    const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1
    return [a[0] / l, a[1] / l, a[2] / l]
  }
}

export { V }
// four bytes written at once
const u8 = v => Math.trunc(v) & 255
const pack = c => (u8(c[0]) | u8(c[1]) << 8 | u8(c[2]) << 16 | u8(c[3]) << 24) >>> 0

// Which triangles need the big shader: busy screens, mirrors, planetarium domes and aquariums (see FULL in
// render/lib.js). Runs of the index,
// joined over small gaps, 64 at the most: the big shader can draw anything, so a run may hold ordinary triangles too.
const RARE = new Set([M.SCREEN, M.LAMP, M.FUR, M.GLOW, M.EYE, M.PAPER, M.SIGN, M.WATER])
export const isRare = (id, ex) => RARE.has(id) || id === M.CERAMIC && ex > 5
// a space behind a wall: drawn by a shader of its own (HOLE in render/lib.js), so never in one run with the others
const isHole = (id, ex) => id === M.CERAMIC && ex > 7

export function rareOf(g) {
  const { mat, idx } = g
  const R = []
  for (let i = 0; i < idx.length; i += 3) {
    const v = idx[i] * 4
    if (!isRare(mat[v], mat[v + 3])) continue
    const l = R.at(-1)
    const hole = isHole(mat[v], mat[v + 3])
    if (l && l.hole === hole && i - l.start - l.count < (hole ? 1 : 60)) {
      l.count = i + 3 - l.start
    } else {
      R.push({ start: i, count: 3, hole })
    }
  }
  while (R.length > 64) {
    let k = 0
    let b = 1e9
    for (let i = 1; i < R.length; i++) {
      if (R[i].hole || R[i - 1].hole) continue
      const q = R[i].start - R[i - 1].start - R[i - 1].count
      if (q < b) {
        b = q
        k = i
      }
    }
    if (!k) break
    R[k - 1].count = R[k].start + R[k].count - R[k - 1].start
    R.splice(k, 1)
  }
  return R
}

// A room is one mesh, but built thing by thing, so triangles that follow each other lie close together. A box round
// every BLOCK of them lets World.cull
// leave out what is behind him or cannot be seen through the doorway: x y z x y z for each block
export const FAR = 5 // metres: no wide surface has longer edges
// FINE: smaller ones, for whoever feels for a surface (touch in game/crawl.js)
export const BLOCK = 256
export const FINE = 32

export function boxesOf(g, block = BLOCK) {
  const { pos: P, idx: I } = g
  const n = block * 3
  const B = new Float32Array(Math.ceil(I.length / n) * 6)
  for (let b = 0, s = 0; s < I.length; b += 6, s += n) {
    let x0 = 1e9
    let y0 = 1e9
    let z0 = 1e9
    let x1 = -1e9
    let y1 = -1e9
    let z1 = -1e9
    for (let i = s, e = Math.min(I.length, s + n); i < e; i++) {
      const v = I[i] * 3
      const x = P[v]
      const y = P[v + 1]
      const z = P[v + 2]
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      if (z < z0) z0 = z
      if (z > z1) z1 = z
    }
    B[b] = x0
    B[b + 1] = y0
    B[b + 2] = z0
    B[b + 3] = x1
    B[b + 4] = y1
    B[b + 5] = z1
  }
  return B
}

export function sphereOf(p) { // bounding sphere [x, y, z, r]
  let a = 1e9
  let b = 1e9
  let c = 1e9
  let d = -1e9
  let e = -1e9
  let f = -1e9
  let m = 0
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i]
    const y = p[i + 1]
    const z = p[i + 2]
    if (x < a) a = x
    if (x > d) d = x
    if (y < b) b = y
    if (y > e) e = y
    if (z < c) c = z
    if (z > f) f = z
  }
  const X = (a + d) / 2
  const Y = (b + e) / 2
  const Z = (c + f) / 2
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] - X
    const y = p[i + 1] - Y
    const z = p[i + 2] - Z
    const q = x * x + y * y + z * z
    if (q > m) m = q
  }
  return [X, Y, Z, Math.sqrt(m)]
}

// One piece of wood is lighter or darker than the next, not pinker or greener. Draws as often as the tint has numbers
// a tile and its joint. g.skip = [across, up] moves the picture by whole tiles, so that cracks do not come back every
// eight
export const TILED = .15625

export const plank = (r, t, a, b) => {
  const k = r.r(a, b)
  const w = (r.f() - .5) * .07
  r.f()
  return t.map((v, i) => v * k * (1 + (1 - i) * w))
}

export class Geo {
  constructor(rng) {
    // phone detail: no bevels on small parts, fewer sides on thin round ones. 2: for old devices, no bevels at all and
    // fewer sides still. Never touches the random stream, solids or colliders
    this.low = false
    this.n = 0
    this.ni = 0
    this.cap = 4096
    this.icap = 8192
    this.rng = rng
    this.pos = new Float32Array(this.cap * 3)
    this.nor = new Int8Array(this.cap * 4)
    this.uv = new Float32Array(this.cap * 2)
    this.col = new Uint8Array(this.cap * 4)
    this.mat = new Uint8Array(this.cap * 4)
    this.idx = new Uint32Array(this.icap)
    this.col32 = new Uint32Array(this.col.buffer)
    this.mat32 = new Uint32Array(this.mat.buffer)
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] // columns x,y,z,t
    this.stack = []
    this.set(M.STEEL)
    // upright round things and boxes drawn: rounds() finds out from them which colliders are really cylinders
    this.solids = []
    this.colliders = []
    this.solid = true
    this.collide = false
    this.worn = []
    this.disc = []
    this.sq = []
    // condition of the place: scales rust and growth; dirt goes into normal.w (negative: flesh)
    this.kr = this.kg = 1
    this.kd = .5
    this.dirt = 48
  }

  set(layer, tint = [1, 1, 1], o = {}) {
    // tints are stored /4 so paint can be brighter than its base
    this.c = [...tint.map(v => Math.min(255, v * 63.75)), (o.ao ?? 1) * 255]
    this.k = [layer, Math.min(255, (o.rust ?? .5) * 255 * (this.kr ?? 1)),
      Math.min(255, (o.grow ?? this.kd) * 255 * (this.kg ?? 1)), o.ex ?? 0]
    if (layer === M.TIMBER) {
      this.k[1] = this.k[2] /* wood has no rust: there it is how rotten it is */
    }
    this.tint = tint
    this.cp = pack(this.c)
    this.kp = pack(this.k)
    this.plain = layer === 19 && o.ex === BLANK
    if (this.plain) {
      this.k[3] = 0
      this.kp = pack(this.k)
    }
    return this
  }

  place(c) {
    this.kr = c.rust
    this.kg = c.grow
    this.dirt = Math.round(Math.min(127, c.grime * 64)) * (c.flesh ? -1 : 1)
    return this
  }

  push() {
    this.stack.push(this.m.slice())
    return this
  }

  pop() {
    this.m = this.stack.pop()
    return this
  }

  // draws f there, turned, and comes back by itself
  at(x, y, z, turn, f = turn) {
    this.push().move(x, y, z)
    if (f !== turn) this.rotY(turn)
    f(this)
    return this.pop()
  }

  both(f) {
    f(-1)
    f(1)
    return this
  } // left and right, or front and back

  times(n, f) {
    for (let i = 0; i < n; i++) f(i)
    return this
  }

  // from here to back(): other dice, and nothing to bump into. With c: whatever is called with c throws them too
  own(dice, c) {
    ;(this.kept ||= []).push([this.solid, this.rng, c, c?.r])
    this.solid = false
    this.rng = dice
    if (c) c.r = dice
    return dice
  }

  back() {
    const [solid, dice, c, r] = this.kept.pop()
    this.solid = solid
    this.rng = dice
    if (c) c.r = r
    return this
  }

  // the same for one function
  loose(dice, f, c) {
    this.own(dice, c)
    f(this, dice)
    return this.back()
  }

  // where this stands, for diceFor: two of a kind in one room then differ
  spot(p = [0, 0, 0]) {
    return this.pt(p).map(v => Math.round(v * 20))
  }

  move(x, y, z) {
    const m = this.m
    for (let i = 0; i < 3; i++) m[9 + i] += m[i] * x + m[3 + i] * y + m[6 + i] * z
    return this
  }

  basis(X, Y, Z) {
    const m = this.m
    const f = v => [0, 1, 2].map(i => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2])
    this.m = [...f(X), ...f(Y), ...f(Z), m[9], m[10], m[11]]
    return this
  }

  rotY(a) {
    const c = Math.cos(a)
    const s = Math.sin(a)
    return this.basis([c, 0, -s], [0, 1, 0], [s, 0, c])
  }

  rotX(a) {
    const c = Math.cos(a)
    const s = Math.sin(a)
    return this.basis([1, 0, 0], [0, c, s], [0, -s, c])
  }

  rotZ(a) {
    const c = Math.cos(a)
    const s = Math.sin(a)
    return this.basis([c, s, 0], [-s, c, 0], [0, 0, 1])
  }

  pt(p) {
    const m = this.m
    return [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10],
      m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]]
  }

  grow() {
    this.cap *= 2
    const g = (a, T, k) => {
      const b = new T(this.cap * k)
      b.set(a)
      return b
    }
    this.pos = g(this.pos, Float32Array, 3)
    this.nor = g(this.nor, Int8Array, 4)
    this.uv = g(this.uv, Float32Array, 2)
    this.col = g(this.col, Uint8Array, 4)
    this.mat = g(this.mat, Uint8Array, 4)
    this.col32 = new Uint32Array(this.col.buffer)
    this.mat32 = new Uint32Array(this.mat.buffer)
  }

  v(p, n, u, v) {
    if (this.n >= this.cap) this.grow()
    const i = this.n++
    const m = this.m
    const q = this.pos
    const w = this.nor
    q[i * 3] = m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9]
    q[i * 3 + 1] = m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10]
    q[i * 3 + 2] = m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]
    w[i * 4] = (m[0] * n[0] + m[3] * n[1] + m[6] * n[2]) * 127
    w[i * 4 + 1] = (m[1] * n[0] + m[4] * n[1] + m[7] * n[2]) * 127
    w[i * 4 + 2] = (m[2] * n[0] + m[5] * n[1] + m[8] * n[2]) * 127
    w[i * 4 + 3] = this.dirt
    if (this.plain) u = v = .02 // the empty corner every sheet has
    this.uv[i * 2] = u
    this.uv[i * 2 + 1] = v
    this.col32[i] = this.cp
    this.mat32[i] = this.kp
    return i
  }

  tri(a, b, c) {
    if (this.ni + 3 > this.icap) {
      this.icap *= 2
      const t = new Uint32Array(this.icap)
      t.set(this.idx)
      this.idx = t
    }
    this.idx[this.ni++] = a
    this.idx[this.ni++] = b
    this.idx[this.ni++] = c
  }

  // Splits what was drawn since i0 until no wide surface has an edge over FAR: where moss, rust and water are is only
  // read in the corners (FIELD in render/lib.js). Neighbours split alike, so no gaps
  long(i0) {
    const mid = new Map()
    const P = (i, k) => this.pos[i * 3 + k]
    const len = (a, b) => Math.hypot(P(a, 0) - P(b, 0), P(a, 1) - P(b, 1), P(a, 2) - P(b, 2))
    const key = (a, b) => a < b ? a * 1e7 + b : b * 1e7 + a
    for (let pass = 0; pass < 6; pass++) {
      const T = this.idx.slice(i0, this.ni)
      const cut = new Set()
      for (let t = 0; t < T.length; t += 3) {
        const [a, b, c] = [T[t], T[t + 1], T[t + 2]]
        const x = len(a, b)
        const y = len(b, c)
        const z = len(c, a)
        const s = (x + y + z) / 2
        const L = Math.max(x, y, z)
        if (L <= FAR || 2 * Math.sqrt(Math.max(0, s * (s - x) * (s - y) * (s - z))) / L < .4) {
          continue
        }
        if (x === L) {
          cut.add(key(a, b))
        } else if (y === L) {
          cut.add(key(b, c))
        } else {
          cut.add(key(c, a))
        }
      }
      if (!cut.size) return this
      this.ni = i0
      for (let t = 0; t < T.length; t += 3) {
        const todo = [[T[t], T[t + 1], T[t + 2]]]
        while (todo.length) {
          const [a, b, c] = todo.pop()
          const e = [[a, b, c], [b, c, a], [c, a, b]].find(q => cut.has(key(q[0], q[1])))
          if (!e) {
            this.tri(a, b, c)
            continue
          }
          const [p, q, r] = e
          const k = key(p, q)
          let m = mid.get(k)
          if (m === undefined) mid.set(k, m = this.half(p, q))
          todo.push([m, q, r], [p, m, r])
        }
      }
    }
    return this
  }

  half(a, b) {
    if (this.n >= this.cap) this.grow()
    const i = this.n++
    for (const [A, k] of [[this.pos, 3], [this.uv, 2], [this.nor, 4], [this.col, 4], [this.mat, 4]]) {
      for (let j = 0; j < k; j++) A[i * k + j] = (A[a * k + j] + A[b * k + j]) / 2
    }
    return i
  }

  quad(a, b, c, d, n, uvs) { // counter-clockwise
    n = n || V.norm(V.cross(V.sub(b, a), V.sub(d, a)))
    const U = V.len(V.sub(b, a))
    const W = V.len(V.sub(d, a))
    uvs = uvs || [0, 0, U, 0, U, W, 0, W]
    const i = this.v(a, n, uvs[0], uvs[1])
    this.v(b, n, uvs[2], uvs[3])
    this.v(c, n, uvs[4], uvs[5])
    this.v(d, n, uvs[6], uvs[7])
    const i0 = this.ni
    this.tri(i, i + 1, i + 2)
    this.tri(i, i + 2, i + 3)
    return Math.max(U, W) > FAR && Math.min(U, W) > .4 && this.k[0] !== M.WATER && this.k[0] !== M.SIGN &&
        this.k[0] !== M.PAPER
      ? this.long(i0)
      : this
  }

  // Paint and bare steel wear in one piece: a face (first corner a, up to b, k corners apart) that lies on another of
  // the same material, or right above or below it, goes on with its chips.
  // Side by side with a groove between is another plate, or the same damage would come back every two metres along a
  // wall
  carry(a, b, k) {
    const P = this.pos
    const U = this.uv
    const N = this.nor
    const L = this.k[0]
    const ax = [0, 1, 2].find(i => Math.abs(N[a * 4 + i]) > 122)
    if (ax === undefined) return
    const u = ax === 0 ? 2 : 0
    const w = ax === 1 ? 2 : 1
    const c = a + 2 * k
    const u0 = Math.min(P[a * 3 + u], P[c * 3 + u])
    const u1 = Math.max(P[a * 3 + u], P[c * 3 + u])
    const w0 = Math.min(P[a * 3 + w], P[c * 3 + w])
    const w1 = Math.max(P[a * 3 + w], P[c * 3 + w])
    if (u1 - u0 < .04 || w1 - w0 < .03) return
    const s = N[a * 4 + ax] > 0
    const at = P[a * 3 + ax]
    const F = this.worn
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i]
      if (f.L !== L || f.ax !== ax || f.s !== s || Math.abs(f.at - at) > .025) continue
      const x = Math.min(u1, f.u1) - Math.max(u0, f.u0)
      const y = Math.min(w1, f.w1) - Math.max(w0, f.w0)
      if (x < .04 || y < (ax === 1 ? .04 : -.03)) continue
      for (let j = a; j < b; j++) {
        const p = P[j * 3 + u] - f.u0
        const q = P[j * 3 + w] - f.w0
        for (let t = 0; t < 2; t++) U[j * 2 + t] = f.m[t] + f.m[2 + t] * p + f.m[4 + t] * q
      }
      break
    }
    const B = a + k
    const D = a + 3 * k
    const d = (i, q) => P[i * 3 + q] - P[a * 3 + q]
    const h = (i, t) => U[i * 2 + t] - U[a * 2 + t]
    const det = d(B, u) * d(D, w) - d(B, w) * d(D, u)
    if (Math.abs(det) < 1e-6) return
    const m = [0, 0, 0, 0, 0, 0]
    for (let t = 0; t < 2; t++) {
      m[2 + t] = (h(B, t) * d(D, w) - h(D, t) * d(B, w)) / det
      m[4 + t] = (h(D, t) * d(B, u) - h(B, t) * d(D, u)) / det
      m[t] = U[a * 2 + t] + m[2 + t] * (u0 - P[a * 3 + u]) + m[4 + t] * (w0 - P[a * 3 + w])
    }
    F.push({ L, ax, s, at, u0, u1, w0, w1, m })
    if (F.length > 80) F.splice(0, 40)
  }

  aabb(x, y, z, sx, sy, sz) { // transformed bounds of a centred box
    const c = this.pt([x, y, z])
    const m = this.m
    const e = [0, 1, 2].map(i => (Math.abs(m[i]) * sx + Math.abs(m[3 + i]) * sy + Math.abs(m[6 + i]) * sz) / 2)
    return [c[0] - e[0], c[1] - e[1], c[2] - e[2], c[0] + e[0], c[1] + e[1], c[2] + e[2]]
  }

  mark(x, y, z, sx, sy, sz) {
    if (this.solid && Math.min(sx, sy, sz) > .035 && sx * sy * sz > .012) {
      this.solids.push(...this.aabb(x, y, z, sx, sy, sz), ...this.tint, this.k[0])
    }
    if (this.collide) this.colliders.push(...this.aabb(x, y, z, sx, sy, sz))
  }

  hit(x, y, z, sx, sy, sz) {
    this.colliders.push(...this.aabb(x, y, z, sx, sy, sz))
  }

  ring(x, y0, y1, z, R) {
    if (R < .13 || Math.abs(this.m[4]) < .97) return
    const a = this.pt([x, y0, z])
    const b = this.pt([x, y1, z])
    this.disc.push(a[0], a[2], R, Math.min(a[1], b[1]), Math.max(a[1], b[1]))
  }

  rounds() { // per collider: 0 for a box, else the radius of the cylinder that stands in its place
    const C = this.colliders
    const D = this.disc
    const S = this.sq
    const out = new Float32Array(C.length / 6)
    for (let i = 0; i < C.length; i += 6) {
      const h = (C[i + 3] - C[i]) / 2
      const k = (C[i + 5] - C[i + 2]) / 2
      if (h < .1 || h > 4 || Math.abs(h - k) > .04 * h) continue
      const x = C[i] + h
      const z = C[i + 2] + k
      const y0 = C[i + 1]
      const y1 = C[i + 4]
      let R = 0
      let box = 0
      for (let j = 0; j < D.length; j += 5) {
        if (D[j + 2] > h * .78 && D[j + 2] < h * 1.4 && Math.abs(D[j] - x) < h * .12 &&
          Math.abs(D[j + 1] - z) < h * .12 && D[j + 3] < y1 - .02 && D[j + 4] > y0 + .02)
        {
          R = Math.max(R, D[j + 2])
        }
      }
      if (R) {
        for (let j = 0; j < S.length && !box; j += 5) {
          box = S[j + 2] > h * .8 && Math.abs(S[j] - x) < h * .3 && Math.abs(S[j + 1] - z) < h * .3 &&
            S[j + 3] < y1 - .02 && S[j + 4] > Math.max(y0, .12)
        }
      }
      if (R && !box) out[i / 6] = R
    }
    return out
  }

  // Bevelled box. The bevel is a real rounded-normal chamfer: it is what makes hard surface look real up close.
  box(x, y, z, sx, sy, sz, b = .012) {
    this.mark(x, y, z, sx, sy, sz)
    if (sx > .25 && sz > .25) {
      const c = this.pt([x, y, z])
      this.sq.push(c[0], c[2], Math.min(sx, sz) / 2, c[1] - sy / 2, c[1] + sy / 2)
    }
    const h = [sx / 2, sy / 2, sz / 2]
    b = Math.min(b, h[0] * .5, h[1] * .5, h[2] * .5)
    const i0 = this.ni
    const o = this.rng ? this.rng.f() * 7 : 0
    const flat = !b || this.low > 1 ||
      this.low && (b < .009 || sx + sy + sz - Math.max(sx, sy, sz) - Math.min(sx, sy, sz) < .13)
    for (let ax = 0; ax < 3; ax++) {
      for (const s of [1, -1]) {
        const u = (ax + 1) % 3
        const w = (ax + 2) % 3
        const id = []
        const c0 = [x, y, z]
        // UV orientation: keep v vertical on side faces
        const flip = u === 1
        for (let ring = 0; ring < (flat ? 1 : 2); ring++) {
          for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            const p = [0, 0, 0]
            const n = [0, 0, 0]
            p[ax] = s * (h[ax] - (ring ? b * .5 : 0))
            p[u] = a * (h[u] - (flat ? 0 : ring ? b * .5 : b))
            p[w] = c * (h[w] - (flat ? 0 : ring ? b * .5 : b))
            n[ax] = s
            if (ring) {
              n[u] = a * .9
              n[w] = c * .9
            } else {
              n[u] = a * .0
              n[w] = c * .0
            }
            const l = Math.hypot(...n)
            n[0] /= l
            n[1] /= l
            n[2] /= l
            let tu = p[u] + o
            let tv = p[w] + o * 1.7
            if (this.k[0] === 10) {
              tu = p[u] + c0[u]
              tv = p[w] + c0[w]
            } /* tiles follow one grid, wherever a panel begins */
            if (flip) [tu, tv] = [tv, tu]
            if (this.k[0] === 10 && this.skip) {
              tu += this.skip[0] * TILED
              tv += this.skip[1] * TILED
            }
            // timber: grain runs the long way
            if (this.k[0] === 22 && h[u] !== h[w] && (h[u] > h[w]) !== flip) [tu, tv] = [tv, tu]
            // paper: the whole print, upright and readable from every side; thin edges stay blank
            if (this.k[0] === 19) {
              const q = i => .5 + p[i] / h[i] * .495
              if (Math.min(h[u], h[w]) < .3 * Math.max(h[u], h[w]) && Math.max(...h) !== Math.min(h[u], h[w])) {
                tu = tv = .02
              } else if (ax === 1) {
                tu = s > 0 ? q(0) : 1 - q(0)
                tv = q(2)
              } else {
                tu = (ax === 2) === (s > 0) ? q(ax === 2 ? 0 : 2) : 1 - q(ax === 2 ? 0 : 2)
                tv = 1 - q(1)
              }
            }
            id.push(this.v([c0[0] + p[0], c0[1] + p[1], c0[2] + p[2]], n, tu, tv))
          }
        }
        if (this.k[0] < 2) this.carry(id[0], this.n, 1)
        const q = (a, b2, c, d) => {
          if (s > 0) {
            this.tri(a, b2, c)
            this.tri(a, c, d)
          } else {
            this.tri(a, c, b2)
            this.tri(a, d, c)
          }
        }
        q(id[0], id[1], id[2], id[3])
        if (!flat) {
          for (let k = 0; k < 4; k++) q(id[4 + k], id[4 + (k + 1) % 4], id[(k + 1) % 4], id[k])
        }
      }
    }
    const big = [sx, sy, sz].sort((a, b) => b - a)
    return big[0] > FAR && big[1] > .4 ? this.long(i0) : this
  }

  slab(x0, y0, z0, x1, y1, z1, b) {
    return this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, b)
  }

  // A pressed plate seen from +z: the face at z, and round it a soft edge f wide that sinks to zo and gets darker (k).
  // Plates side by side share that edge, so a joint is a shallow groove with nothing
  // behind it to see: no slit that breaks up into dashes on a coarse picture. zb: how far back its sides go; c: rounded
  // corners. One throw of the dice, like a slab
  press(x0, y0, x1, y1, z, f, zo, { zb, c = 0, k = .5 } = {}) {
    if (zb !== undefined) {
      this.mark((x0 + x1) / 2, (y0 + y1) / 2, (z + zb) / 2, x1 - x0, y1 - y0, z - zb)
    }
    const o = this.rng ? this.rng.f() * 7 : 0
    const i0 = this.ni
    const m = c ? this.low > 1 ? 2 : this.low ? 3 : 5 : 1
    const P = []
    f = Math.min(f, (x1 - x0) / 4, (y1 - y0) / 4)
    for (const [X, Y, sx, sy, a] of [[x0, y0, -1, -1, Math.PI], [x1, y0, 1, -1, Math.PI * 1.5], [x1, y1, 1, 1, 0], [x0,
      y1, -1, 1, Math.PI / 2]])
    {
      for (let j = 0; j < m; j++) {
        const t = a + (c ? j / (m - 1) * Math.PI / 2 : 0)
        const dx = c ? Math.cos(t) : sx
        const dy = c ? Math.sin(t) : sy
        P.push([X - sx * c, Y - sy * c, dx, dy])
      }
    }
    const N = P.length
    const ring = (r, Z, t, nz) =>
      P.map(([X, Y, dx, dy]) => {
        const x = X + dx * (c - r)
        const y = Y + dy * (c - r)
        return this.v([x, y, Z], V.norm([dx * t, dy * t, nz]), x + o, y + o * 1.7)
      })
    const inn = ring(f, z, 0, 1)
    const out = ring(0, zo, .7, 1)
    if (this.k[0] < 2) this.carry(inn[0], this.n, m)
    for (const i of out) {
      for (let q = 0; q < 3; q++) this.col[i * 4 + q] *= k
    }
    for (let i = 1; i < N - 1; i++) this.tri(inn[0], inn[i], inn[i + 1])
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N
      this.tri(out[i], out[j], inn[j])
      this.tri(out[i], inn[j], inn[i])
    }
    if (zb !== undefined) {
      for (let i = 0; i < N; i++) {
        const [a, b] = [P[i], P[(i + 1) % N]]
        const n = V.norm([b[1] - a[1], a[0] - b[0], 0])
        const q = [[a, zb], [b, zb], [b, zo], [a, zo]].map(([p, Z]) =>
          this.v([p[0] + p[2] * c, p[1] + p[3] * c, Z], n, p[0] + p[1] + o, Z + o)
        )
        this.tri(q[0], q[1], q[2])
        this.tri(q[0], q[2], q[3])
      }
    }
    return x1 - x0 > FAR || y1 - y0 > FAR ? this.long(i0) : this
  }

  // A smooth cloth: f(u, v) gives the point, u and v from 0 to 1. Seen from the side where u runs right and v runs up
  sheet(nu, nv, f, k = 1) {
    if (this.low) {
      const q = this.low > 1 && nu * nv > 40 ? .45 : .6
      nu = Math.max(3, Math.ceil(nu * q), nu > 17 && nv < 7 ? 14 : 0)
      nv = Math.max(2, Math.ceil(nv * q))
    }
    const e = .004
    const id = []
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const v = j / nv
        const p = f(u, v)
        const a = V.sub(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v))
        const b = V.sub(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e)))
        const n = V.cross(a, b)
        id.push(this.v(p, V.len(n) > 1e-12 ? V.norm(n) : [0, 0, 1], u * k, v * k))
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const q = j * (nu + 1) + i
        this.tri(id[q], id[q + 1], id[q + nu + 2])
        this.tri(id[q], id[q + nu + 2], id[q + nu + 1])
      }
    }
    return this
  }

  // hanging cloth: its size in metres times about 3
  weave(from, a, b = a) {
    for (let i = from; i < this.n; i++) {
      this.uv[i * 2] *= a
      this.uv[i * 2 + 1] *= b
    }
    return this
  }

  // a colour for every corner of a sheet, from its own u and v
  paint(from, f) {
    for (let i = from; i < this.n; i++) {
      const t = f(this.uv[i * 2], this.uv[i * 2 + 1])
      for (let q = 0; q < 3; q++) this.col[i * 4 + q] = Math.max(0, Math.min(255, t[q] * 63.75))
    }
    return this
  }

  // the pattern straight down from above: for round and lying sheets, whose own runs in rings
  laid(from, k = 1) {
    for (let i = from; i < this.n; i++) {
      this.uv[i * 2] = this.pos[i * 3] * k
      this.uv[i * 2 + 1] = this.pos[i * 3 + 2] * k
    }
    return this
  }

  frame(d) {
    d = V.norm(d)
    const a = Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0]
    const x = V.norm(V.cross(a, d))
    return [x, V.cross(d, x), d]
  }

  few(seg, r) {
    return this.low > 1
      ? Math.min(seg, r < .013 ? 3 : r < .03 ? 4 : r < .05 ? 6 : r < .08 ? 8 : r < .2 ? 10 : r < .5 ? 14 : 20)
      : this.low
      ? Math.min(seg, r < .006 ? 3 : r < .013 ? 4 : r < .03 ? 5 : r < .05 ? 8 : r < .08 ? 11 : r < .2 ? 14 : 99)
      : seg
  }

  cyl(p, q, r0, r1 = r0, seg = 14, caps = true) {
    seg = this.few(seg, Math.max(r0, r1))
    if (this.low && r0 < .012 && r1 < .012) caps = false
    const [X, Y, Z] = this.frame(V.sub(q, p))
    const L = V.len(V.sub(q, p))
    const o = this.rng ? this.rng.f() * 5 : 0
    const base = this.n
    const sl = (r0 - r1) / L
    const circ = Math.max(1, Math.round(2 * Math.PI * Math.max(r0, r1) / .5)) * .5
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2
      const c = Math.cos(a)
      const s = Math.sin(a)
      const d = V.add(V.mul(X, c), V.mul(Y, s))
      const n = V.norm(V.add(d, V.mul(Z, sl)))
      this.v(V.add(p, V.mul(d, r0)), n, i / seg * circ + o, o)
      this.v(V.add(q, V.mul(d, r1)), n, i / seg * circ + o, o + L)
    }
    for (let i = 0; i < seg; i++) {
      const a = base + i * 2
      this.tri(a, a + 2, a + 3)
      this.tri(a, a + 3, a + 1)
    }
    if (caps) {
      for (const [c, r, n, f] of [[p, r0, V.mul(Z, -1), 1], [q, r1, Z, 0]]) {
        if (r > .001) {
          const card = this.k[0] === 19
          const k = this.v(c, n, card ? .5 : o, card ? .5 : o)
          for (let i = 0; i <= seg; i++) {
            const a = i / seg * Math.PI * 2
            const x = Math.cos(a) * r
            const y = Math.sin(a) * r
            this.v(V.add(c, V.add(V.mul(X, x), V.mul(Y, y))), n,
              ...(card ? [.5 + x / r * .49, .5 - y / r * .49] : [o + x, o + y]))
          }
          for (let i = 0; i < seg; i++) {
            f ? this.tri(k, k + 2 + i, k + 1 + i) : this.tri(k, k + 1 + i, k + 2 + i)
          }
        }
      }
    }
    const c = V.mul(V.add(p, q), .5)
    const r = Math.max(r0, r1) * 1.8
    const e = [0, 1, 2].map(i => Math.abs(Z[i]) * L + (1 - Math.abs(Z[i])) * r)
    this.mark(...c, ...e)
    if (Math.abs(Z[1]) > .97) {
      this.ring(c[0], Math.min(p[1], q[1]), Math.max(p[1], q[1]), c[2], Math.max(r0, r1))
    }
    return this
  }

  // Tube along a polyline (parallel-transported frame). rad may be a function of t.
  tube(pts, rad, seg = 7, caps = false) {
    const n = pts.length
    const rf = typeof rad === 'function' ? rad : () => rad
    const base = this.n
    const o = this.rng ? this.rng.f() * 5 : 0
    let X = this.frame(V.sub(pts[1], pts[0]))[0]
    let len = 0
    let m = 0
    let last = null
    seg = this.few(seg, rf(0))
    const thin = this.low && n > 3 && Math.max(rf(0), rf(.5)) < .05
    const circ = Math.max(.25, Math.round(2 * Math.PI * rf(0) / .25) * .25)
    for (let i = 0; i < n; i++) {
      const Z = V.norm(V.sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]))
      X = V.norm(V.sub(X, V.mul(Z, V.dot(X, Z))))
      const Y = V.cross(Z, X)
      const r = rf(i / (n - 1))
      if (i) len += V.len(V.sub(pts[i], pts[i - 1]))
      // phones: no ring where it runs straight on
      if (thin && i && i < n - 1 && V.dot(last, V.norm(V.sub(pts[i + 1], pts[i]))) > .985) {
        continue
      }
      m++
      if (i < n - 1) last = V.norm(V.sub(pts[i + 1], pts[i]))
      for (let k = 0; k <= seg; k++) {
        const a = k / seg * 6.28318
        const d = V.add(V.mul(X, Math.cos(a)), V.mul(Y, Math.sin(a)))
        this.v(V.add(pts[i], V.mul(d, r)), d, k / seg * circ + o, len + o)
      }
    }
    for (let i = 0; i < m - 1; i++) {
      for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k
        const b = a + seg + 1
        this.tri(a, a + 1, b + 1)
        this.tri(a, b + 1, b)
      }
    }
    if (rf(0) > .09 && this.solid) {
      for (let i = 0; i < n - 1; i += 2) {
        const j = Math.min(n - 1, i + 2)
        const c = V.mul(V.add(pts[i], pts[j]), .5)
        const d = V.sub(pts[j], pts[i])
        this.mark(...c, Math.abs(d[0]) + rf(0), Math.abs(d[1]) + rf(0), Math.abs(d[2]) + rf(0))
      }
    }
    return this
  }

  // a trunk: ridges that run up it, turn slowly and spread into the roots
  stem(pts, rad, { seg = 34, n = 5, amp = .13, twist = 1.4, flare = 2.6 } = {}) {
    if (this.low) seg = Math.round(seg * .66)
    const N = pts.length
    const o = this.rng.f() * 5
    const ph = o * 7
    const P = []
    const C = Math.max(1, Math.round(2 * Math.PI * rad(.4) / .5)) * .5
    let X = this.frame(V.sub(pts[1], pts[0]))[0]
    let len = 0
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1)
      const Z = V.norm(V.sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]))
      X = V.norm(V.sub(X, V.mul(Z, V.dot(X, Z))))
      const Y = V.cross(Z, X)
      const r = rad(t)
      const A = amp * (1 + flare * Math.exp(-t * 8))
      const row = []
      for (let k = 0; k <= seg; k++) {
        const a = k / seg * 6.28318
        const w = a + twist * t
        const q = r *
          (1 +
            A *
              (.62 * Math.cos(n * w + ph) + .3 * Math.cos((n + 3) * w - ph * 2 + t * 3) +
                .2 * Math.cos((2 * n + 1) * w + ph * 3 - t * 5)))
        row.push(V.add(pts[i], V.add(V.mul(X, Math.cos(a) * q), V.mul(Y, Math.sin(a) * q))))
      }
      P.push(row)
    }
    const base = this.n
    for (let i = 0; i < N; i++) {
      if (i) len += V.len(V.sub(pts[i], pts[i - 1]))
      for (let k = 0; k <= seg; k++) {
        const u = V.sub(P[i][k === seg ? 1 : k + 1], P[i][k ? k - 1 : seg - 1])
        const v = V.sub(P[Math.min(N - 1, i + 1)][k], P[Math.max(0, i - 1)][k])
        this.v(P[i][k], V.norm(V.cross(u, v)), k / seg * C + o, len * .5 + o)
      }
    }
    for (let i = 0; i < N - 1; i++) {
      for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k
        const b = a + seg + 1
        this.tri(a, a + 1, b + 1)
        this.tri(a, b + 1, b)
      }
    }
    if (this.solid) {
      for (let i = 0; i < N - 1; i += 2) {
        const j = Math.min(N - 1, i + 2)
        const c = V.mul(V.add(pts[i], pts[j]), .5)
        const d = V.sub(pts[j], pts[i])
        const R = rad(0)
        this.mark(...c, Math.abs(d[0]) + R, Math.abs(d[1]) + R, Math.abs(d[2]) + R)
      }
    }
    return this
  }

  // thin roots winding down round a trunk; own numbers, so nothing else moves
  cords(pts, rad, m, w = .05) {
    const N = pts.length
    for (let c = 0; c < m; c++) {
      const h = (c * 2.399 + pts[0][0] * 1.7) % 6.283
      const turn = (c % 2 ? -1 : 1) * (.9 + (c * .37) % 1)
      const end = .55 + (c * .23) % .4
      const L = []
      for (let i = 0; i <= 14; i++) {
        const t = i / 14 * end
        const k = Math.min(N - 2, Math.floor(t * (N - 1)))
        const f = t * (N - 1) - k
        const p = V.add(V.mul(pts[k], 1 - f), V.mul(pts[k + 1], f))
        const a = h + turn * t * 3 + Math.sin(i * 1.3 + c) * .16
        const r = rad(t) * (1.03 + .5 * Math.exp(-t * 16))
        L.push([p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r])
      }
      this.tube(L, t => w * (1.25 - t) * (.7 + (c * .41) % .6), 7)
    }
    return this
  }

  lathe(x, y, z, prof, seg = 16) { // profile [[r,y],...] bottom to top
    seg = this.few(seg, Math.max(...prof.map(p => p[0])))
    const base = this.n
    let len = 0
    for (let i = 0; i < prof.length; i++) {
      const a = prof[Math.max(0, i - 1)]
      const b = prof[Math.min(prof.length - 1, i + 1)]
      const t = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const nr = (b[1] - a[1]) / t
      const ny = -(b[0] - a[0]) / t
      if (i) len += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])
      for (let k = 0; k <= seg; k++) {
        const w = k / seg * 6.28318
        const c = Math.cos(w)
        const s = Math.sin(w)
        this.v([x + c * prof[i][0], y + prof[i][1], z + s * prof[i][0]], [c * nr, ny, s * nr], k / seg * 2, len)
      }
    }
    // a round top is sawn from planks: its grain runs straight across
    const flat = i =>
      this.k[0] === 22 && Math.max(prof[i][0], prof[i + 1][0]) > .1 &&
      Math.abs(prof[i + 1][1] - prof[i][1]) < .35 * Math.abs(prof[i + 1][0] - prof[i][0])
    const rows = []
    for (let i = 0; i < prof.length - 1; i++) {
      rows.push(base + i * (seg + 1))
      if (flat(i)) {
        const n0 = base + i * (seg + 1)
        rows[i] = this.n
        for (let q = 0; q < 2 * (seg + 1); q++) {
          const w = q % (seg + 1) / seg * 6.28318
          const [R, Y] = prof[i + (q > seg ? 1 : 0)]
          const N = this.nor
          const j = (n0 + q) * 4
          this.v([x + Math.cos(w) * R, y + Y, z + Math.sin(w) * R], [0, 1, 0], x + Math.cos(w) * R, z + Math.sin(w) * R)
          for (let e = 0; e < 4; e++) N[(this.n - 1) * 4 + e] = N[j + e]
        }
      }
    }
    for (let i = 0; i < prof.length - 1; i++) {
      for (let k = 0; k < seg; k++) {
        const a = rows[i] + k
        const b = a + seg + 1
        if (prof[i][0]) this.tri(a, b + 1, a + 1)
        if (prof[i + 1][0]) this.tri(a, b, b + 1)
      }
    }
    const R = Math.max(...prof.map(p => p[0]))
    const y0 = Math.min(...prof.map(p => p[1]))
    const y1 = Math.max(...prof.map(p => p[1]))
    this.mark(x, y + (y0 + y1) / 2, z, R * 1.7, y1 - y0, R * 1.7)
    this.ring(x, y + y0, y + y1, z, R)
    return this
  }

  // Noisy ellipsoid; cut: keep only the upper part (mounds on a surface)
  blob(x, y, z, rx, ry, rz, seg = 10, amp = .2, half = false) {
    if (this.low) {
      seg = Math.min(seg,
        this.low > 1 ? rx < .05 ? 4 : rx < .16 ? 5 : rx < .4 ? 8 : 12 : rx < .05 ? 5 : rx < .16 ? 7 : 99)
    }
    const rows = half ? Math.ceil(seg / 2) : seg
    const base = this.n
    const s = this.rng.f() * 99
    const P = []
    const f = (a, b) =>
      1 +
      amp *
        (Math.sin(a * 2 + s) * Math.sin(b * 3 + s * 2) +
          .6 * Math.sin(a * 5 + s * 3) * Math.sin(b * 6 + s) * Math.sin(b))
    const pos = (i, k) => {
      const b = i / rows * Math.PI * (half ? .56 : 1)
      const a = k / seg * 6.28318
      const r = f(a, b)
      return [Math.sin(b) * Math.cos(a) * rx * r, Math.cos(b) * ry * r, Math.sin(b) * Math.sin(a) * rz * r]
    }
    for (let i = 0; i <= rows; i++) {
      for (let k = 0; k <= seg; k++) {
        const p = pos(i, k)
        const du = V.sub(pos(i, k + .1), pos(i, k - .1))
        const dv = V.sub(pos(i + .1, k), pos(i - .1, k))
        let n = V.cross(du, dv)
        n = i === 0 ? [0, 1, 0] : V.norm(V.dot(n, p) < 0 ? V.mul(n, -1) : n)
        const flat = half && rx > .6
        this.v([x + p[0], y + p[1], z + p[2]], n, flat ? p[0] : k / seg * 6.28 * rx * .7,
          flat ? p[2] : i / rows * 3 * ry)
        P.push(p)
      }
    }
    // none without an area at the tips
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k
        const b = a + seg + 1
        if (i) this.tri(a, a + 1, b + 1)
        if (half || i < rows - 1) this.tri(a, b + 1, b)
      }
    }
    if (Math.abs(rx - rz) < rx * .12) this.ring(x, y - ry, y + ry, z, rx)
    if (rx > .25) this.mark(x, y, z, rx * 1.3, ry * 1.2, rz * 1.3)
    return this
  }

  // Curved two-sided leaf strip; ex carries the sway amount (0 at the root).
  leaf(p, dir, len, width, droop, seg = 4, sway = 1) {
    dir = V.norm(dir)
    let side = V.norm(V.cross(dir, [0, 1, 0.01]))
    let q = p
    let d = dir
    const base = this.n
    const ex = this.k[3]
    const tw = this.rng.r(-.4, .4)
    const thin = this.low && (len < .16 || width < .07)
    if (this.low && len < .5) seg = Math.min(seg, 3)
    side = V.norm(V.add(side, [0, tw, 0]))
    // a small leaf on a phone: a diamond of four points, bent at the middle
    if (thin && len < .2 || this.far && this.low || this.flat) {
      const n0 = V.norm(V.cross(side, d))
      const nn = n0[1] < 0 ? V.mul(n0, -1) : n0
      const w = width * .5
      const mid = V.add(q, V.mul(d, len * .45))
      const end = V.add(mid, V.mul(V.norm(V.add(d, [0, -droop * .55, 0])), len * .55))
      const at = (p, n, u, t) => {
        this.k[3] = Math.min(255, sway * t * 60)
        this.kp = pack(this.k)
        this.v(p, n, u, t)
      }
      at(q, nn, .5, 0)
      at(V.add(mid, V.mul(side, -w)), V.norm(V.add(nn, V.mul(side, -.5))), 0, .45)
      at(V.add(mid, V.mul(side, w)), V.norm(V.add(nn, V.mul(side, .5))), 1, .45)
      at(end, nn, .5, 1)
      this.tri(base, base + 1, base + 3)
      this.tri(base, base + 3, base + 2)
      this.tri(base, base + 3, base + 1)
      this.tri(base, base + 2, base + 3)
      this.k[3] = ex
      this.kp = pack(this.k)
      return this
    }
    for (let i = 0; i <= seg; i++) {
      const t = i / seg
      const w = width * Math.sin(Math.PI * Math.min(1, t * .88 + .1)) * .5
      const n = V.norm(V.cross(side, d))
      const nn = n[1] < 0 ? V.mul(n, -1) : n
      this.k[3] = Math.min(255, sway * t * 60)
      this.kp = pack(this.k)
      this.v(V.add(q, V.mul(side, -w)), V.norm(V.add(nn, V.mul(side, -.5))), 0, t)
      if (!thin) this.v(V.add(q, V.mul(nn, -w * .35)), nn, .5, t)
      this.v(V.add(q, V.mul(side, w)), V.norm(V.add(nn, V.mul(side, .5))), 1, t)
      q = V.add(q, V.mul(d, len / seg))
      d = V.norm(V.add(d, [0, -droop / seg, 0]))
    }
    if (thin) {
      for (let i = 0; i < seg; i++) {
        const a = base + i * 2
        this.tri(a, a + 1, a + 3)
        this.tri(a, a + 3, a + 2)
        this.tri(a, a + 3, a + 1)
        this.tri(a, a + 2, a + 3)
      }
    } else {
      for (let i = 0; i < seg; i++) {
        for (let k = 0; k < 2; k++) {
          const a = base + i * 3 + k
          this.tri(a, a + 1, a + 4)
          this.tri(a, a + 4, a + 3)
          this.tri(a, a + 4, a + 1)
          this.tri(a, a + 3, a + 4)
        }
      }
    }
    this.k[3] = ex
    this.kp = pack(this.k)
    return this
  }

  // From here on, remember where every lamp, screen and small round thing of china or glass lies, so that it can be
  // broken (game/parts.js). tough: not this one
  fragile() {
    this.frag = []
    this.made = []
    for (const [i, k] of ['box', 'quad', 'cyl', 'lathe', 'blob', 'tube'].entries()) {
      const f = Geo.prototype[k]
      this[k] = function(...a) {
        const l = this.k[0]
        if (this.deep || this.tough ||
          !(l === M.LAMP && i !== 1 || l === M.SCREEN || (l === M.CERAMIC || l === M.GLOW) && i > 1 && i < 5))
        {
          return f.apply(this, a)
        }
        this.deep = true
        const n = this.n
        const o = this.ni
        f.apply(this, a)
        this.deep = false
        if (this.n > n) this.frag.push(l, o, this.ni, n, this.n)
        return this
      }
    }
    return this
  }

  // everything f draws is really made of this (made.js)
  as(kind, f) {
    const i = this.ni
    const r = f()
    if (this.ni > i) this.made?.push(i, this.ni, kind)
    return r
  }

  // what was drawn since then is one lit thing: a sign (M.SIGN) or a ring of light (HOOP), which goes out when it is
  // hit
  lit(kind, i0, n0) {
    if (this.frag && !this.tough && this.n > n0) {
      this.frag.push(kind, i0, this.ni, n0, this.n)
    }
    return this
  }

  // the last n squares are a screen (n0 is found in shards)
  pane(n) {
    this.frag?.push(M.SCREEN, this.ni - 6 * n, this.ni, 0, this.n)
    return this
  }

  shards() { // [layer, i0, i1, n0, n1, lo, hi] of each that is small enough
    const F = this.frag || []
    const out = []
    for (let k = 0; k < F.length; k += 5) {
      if (!F[k + 3]) {
        let m = 1e9
        for (let i = F[k + 1]; i < F[k + 2]; i++) m = Math.min(m, this.idx[i])
        F[k + 3] = m
      }
      const lo = [1e9, 1e9, 1e9]
      const hi = [-1e9, -1e9, -1e9]
      for (let v = F[k + 3]; v < F[k + 4]; v++) {
        for (let a = 0; a < 3; a++) {
          const q = this.pos[v * 3 + a]
          if (q < lo[a]) lo[a] = q
          if (q > hi[a]) hi[a] = q
        }
      }
      const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
      if (s > .008 &&
        s <
          (F[k] === M.CERAMIC
            ? .36
            : F[k] === M.GLOW
            ? .5
            : F[k] === M.LAMP
            ? 16
            : F[k] === M.SIGN
            ? 6
            : F[k] === HOOP
            ? 3
            : 1.3))
      {
        out.push(F[k], F[k + 1], F[k + 2], F[k + 3], F[k + 4], ...lo, ...hi)
      }
    }
    return Float64Array.from(out)
  }

  // take a stretch of what was drawn out as a mesh of its own, origin at p; it leaves nothing behind
  cut(i0, n0, i1, n1, p) {
    const pos = this.pos.slice(n0 * 3, n1 * 3)
    const idx = Uint32Array.from(this.idx.subarray(i0, i1), i => i - n0)
    for (let i = 0; i < pos.length; i++) pos[i] -= p[i % 3]
    this.idx.fill(0, i0, i1)
    return { pos, nor: this.nor.slice(n0 * 4, n1 * 4), uv: this.uv.slice(n0 * 2, n1 * 2),
      col: this.col.slice(n0 * 4, n1 * 4), mat: this.mat.slice(n0 * 4, n1 * 4), idx }
  }

  finish() {
    const n = this.n
    return {
      pos: this.pos.slice(0, n * 3),
      nor: this.nor.slice(0, n * 4),
      uv: this.uv.slice(0, n * 2),
      col: this.col.slice(0, n * 4),
      mat: this.mat.slice(0, n * 4),
      idx: n < 65536 ? Uint16Array.from(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni)
    }
  }
}

export function curve(pts, n) { // Catmull-Rom resample
  const out = []
  const L = pts.length - 1
  for (let i = 0; i <= n; i++) {
    const t = i / n * L
    const k = Math.min(L - 1, Math.floor(t))
    const f = t - k
    const P = j => pts[Math.max(0, Math.min(L, j))]
    const a = P(k - 1)
    const b = P(k)
    const c = P(k + 1)
    const d = P(k + 2)
    out.push(
      [0, 1, 2].map(j =>
        .5 *
        (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f)
      )
    )
  }
  return out
}

// average albedo per layer, for the voxel light field
export const LAYER_RGB = [[.42, .43, .40], [.16, .16, .17], [.28, .13, .06], [.2, .2, .2], [.1, .1, .1], [.04, .04,
  .04], [.07, .12, .03], [.22, .09, .07], [.14, .1, .07], [.25, .23, .2], [.5, .52, .5], [.1, .075, .05], [.08, .16,
  .04], [.02, .1, .04], [.7, .7, .7], [.5, .5, .5], [.1, .08, .07], [.1, .3, .25], [0, 0, 0], [.5, .46, .36], [.2, .2,
  .18], [.02, .03, .02], [.18, .125, .08], [.42, .42, .42], [.22, .21, .2]]

export { VOX }
