// The welders: six legs with a magnet on each foot, at home on any wall and on the ceiling. The way is planned on the
// coarse shape of the room (d.vox, 25 cm cells, made
// for the light): from cell to cell along a wall, and where wall and ceiling meet over onto the next. Openings are gone
// round. Then every foot feels for the triangles
// that are really there (touch in crawl.js), three legs at a time, reaching ahead of the body. The body hangs between
// its feet, so it tips over
// a corner by itself, bit by bit, as one pair of legs after the other takes hold on the other side.
// What stands out from the wall (pipes, frames, lamps) is climbed over. How far it stands out is felt once, along the
// whole way, before it sets off (survey), a few rays a picture;
// the way is then lifted over it (raise), and walking costs no more than on a bare wall. What is too high goes out of
// the plan of the room (d.cling), and it finds another way.
import { pose } from '../render/poses.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { M } from '../ship/geo.js'
import { VOX } from '../ship/core.js'
import { welder } from '../ship/bots.js'
import { touch, facing, FACE } from './crawl.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('welders')
// rig.x: how far along the leg, which can be pushed out like a telescope (a.y)
const POSE = pose(
  `
    fn posei(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) { q.z += r.x * (a.y - 1.); }
      let c = cos(ip.w);
      let s = sin(ip.w);
      ${FACE}
      return q;
    }
  `
)
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const sub = (a, b) => add(a, b, -1)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = a => Math.hypot(a[0], a[1], a[2])

const unit = a => {
  const l = len(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const mean = L => L.reduce((a, b) => add(a, b), [0, 0, 0]).map(v => v / L.length)
const N = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]
const FEMUR = .155
const TIBIA = .2
const WIDE = .25
const LEGS = [-1, 1].flatMap(s => [.17, 0, -.17].map((z, i) => ({ s, z, group: (i + (s > 0 ? 1 : 0)) % 2 })))

const turnTo = (h, to, n, k) => {
  const c = Math.max(-1, Math.min(1, dot(h, to)))
  const e = Math.acos(c) * (dot(cross(h, to), n) < 0 ? -1 : 1)
  const a = Math.abs(e) > 3.1 ? k : Math.max(-k, Math.min(k, e))
  return [unit(add(h.map(v => v * Math.cos(a)), cross(n, h), Math.sin(a))), Math.abs(e)]
}

// the highest it climbs, how close together it feels, and how many rays a picture for all of them
const CLIMB = .36
const STEP = .08
const RAYS = 8
// the directions along each kind of wall
const SIDES = N.map(n => N.concat([[0, 1, 0]]).filter(t => !dot(t, n)))

export class Welders {
  constructor(bots) {
    Object.assign(this, { b: bots, R: bots.R, w: bots.w, audio: bots.audio, list: [], seen: [] })
    const R = this.R
    const G = [.62, .64, .66]
    const O = { rust: .04, grow: .02 }
    const at = (g, rig, n) => {
      for (let i = n; i < g.n; i++) rig[i * 4] = g.pos[i * 3 + 2] > .06 ? 1 : 0
    }
    let g = start(10)
    welder(g, null)
    this.body = new Herd(R, 'i', 4, inst(g, []), POSE)
    g = start(14)
    g.set(M.STEEL, G, O).tube([[0, 0, 0], [0, 0, FEMUR]], t => .0155 - t * .003, 8).blob(0, 0, 0, .021, .021, .021, 9,
      0)
    g.set(M.CERAMIC, [.93, .93, .9], { ...O, ex: 2 }).slab(-.0145, .004, .03, .0145, .021, FEMUR - .035, .005)
    g.set(M.RUBBER, [.5, .5, .5], O).cyl([-.02, 0, FEMUR], [.02, 0, FEMUR], .0165, .0165, 10)
    this.thigh = new Herd(R, 'i', 24, inst(g, []), POSE)
    g = start(15)
    let rig = []
    g.set(M.STEEL, G, O).tube([[0, 0, 0], [0, 0, TIBIA * .55]], .0125, 8).blob(0, 0, 0, .0165, .0165, .0165, 8, 0)
    g.set(M.STEEL, [1.5, 1.5, 1.5], O).tube([[0, 0, .05], [0, 0, TIBIA - .02]], .0075, 7)
    at(g, rig, 0)
    for (let i = 0; i < g.n; i++) rig[i * 4] = g.pos[i * 3 + 2] > TIBIA * .6 ? 1 : 0
    this.shin = new Herd(R, 'i', 24, inst(g, rig), POSE)
    g = start(16)
    g.set(M.RUBBER, [.5, .5, .5], O).cyl([0, 0, 0], [0, .012, 0], .03, .027, 12)
    g.set(M.STEEL, [1.2, 1.2, 1.2], O).cyl([0, .012, 0], [0, .02, 0], .017, .012, 10).blob(0, .025, 0, .012, .012, .012,
      8, 0)
    this.foot = new Herd(R, 'i', 24, inst(g, []), POSE)
  }

  load(d) {
    const T = d.tears || []
    if (!T.length || d.nest || d.brood || d.wet || !(chanceOf('welder', d.room.seed) < (d.live ? .35 : .2))) {
      return
    }
    this.w.soon(d, () => this.grid(d))
    this.w.soon(d, () => {
      for (let i = 0; i < 6; i++) {
        const at = this.spot(d, T[(d.room.seed + i) % T.length])
        if (!at) continue
        if (this.rise(d, this.point(d, at), N[at.k]) === null) {
          this.grid(d).on[this.id(this.grid(d), at)] = 0
          continue
        }
        this.list.push(this.make(d, at))
        break
      }
    })
  }

  make(d, node) {
    const own = luckOf('welder', d.room.seed)
    const n = N[node.k]
    const q = this.point(d, node)
    const e = Math.max(0, this.rise(d, q, n) ?? 0)
    const p = add(q, n, e)
    const h = Math.abs(n[1]) ? [1, 0, 0] : [0, 1, 0]
    const b = { kind: 'weld', d, node, P: p, e, n, h, s0: 0, line: [{ p, n }, { p: add(p, h, .01), n }], total: 0,
      st: 'burn', in: true, luck: own, t: 1 + own.f() * 2, look: .5, v: 0, feet: null, C: p, up: n, fwd: h,
      p: p.map((v, i) => v + d.org[i]), swing: -1 }
    return b
  }

  unload(d) {
    this.list = this.list.filter(b => b.d !== d)
  }

  // ---- where it can walk. A place is an empty cell and the side of it that holds: four walls or the ceiling
  grid(d) {
    if (d.cling) return d.cling
    const [nx, ny, nz] = d.dims
    const on = new Uint8Array(nx * ny * nz * 5)
    const solid = (x, y, z) =>
      x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 1 : d.vox[((z * ny + y) * nx + x) * 4 + 3] > 0 ? 1 : 0
    const S = d.size
    const T = d.T
    const w = Math.round(T / VOX)
    const ups = []
    for (let i = 0; i < 25; i++) {
      const t = touch(d, [S[0] * (.12 + .19 * (i % 5)), Math.min(2, S[1] - .5), S[2] * (.12 + .19 * (i / 5 | 0))], [0,
        1, 0], S[1])
      if (t) ups.push(Math.min(2, S[1] - .5) + t[0])
    }
    const top = ups.length ? ups.sort((a, b) => a - b)[ups.length * .6 | 0] : S[1]
    const cy = Math.ceil(top / VOX - .3) - 1
    for (let z = 0; z < nz; z++) {
      for (let y = 3; y < ny; y++) {
        for (let x = 0, mid = z > w && z < nz - 1 - w && Math.abs(y - cy) > 1; x < nx; x++) {
          if (mid && x === w + 1 && nx - 1 - w > x) {
            x = nx - 1 - w /* nothing to hold on to out there */
          }
          if (solid(x, y, z)) continue
          for (let k = 0; k < 5; k++) {
            const n = N[k]
            if (!solid(x - n[0], y - n[1], z - n[2])) continue
            if (k === 0 && x > w || k === 1 && x < nx - 1 - w || k === 2 && z > w || k === 3 && z < nz - 1 - w ||
              k === 4 && Math.abs(y - cy) > 1)
            {
              continue
            }
            let ok = 1
            for (const t of SIDES[k]) {
              if (!solid(x + t[0], y + t[1], z + t[2]) && !solid(x + t[0] - n[0], y + t[1] - n[1], z + t[2] - n[2])) {
                ok = 0
                break
              }
            }
            if (ok) on[((z * ny + y) * nx + x) * 5 + k] = 1
          }
        }
      }
    }
    return d.cling = { nx, ny, nz, on, solid, top, w, plane: [T, S[0] - T, T, S[2] - T, top] }
  }

  id(G, c) {
    return ((c.z * G.ny + c.y) * G.nx + c.x) * 5 + c.k
  }

  node(G, i) {
    const k = i % 5
    const q = (i - k) / 5
    const x = q % G.nx
    const r = (q - x) / G.nx
    return { x, y: r % G.ny, z: Math.floor(r / G.ny), k }
  }

  point(d, c) {
    const G = this.grid(d)
    const p = [(c.x + .5) * VOX, (c.y + .5) * VOX, (c.z + .5) * VOX]
    p[c.k < 2 ? 0 : c.k < 4 ? 2 : 1] = G.plane[c.k]
    return p
  }

  spot(d, t) { // a place to stand in a torn piece of wall
    const G = this.grid(d)
    const k = t.n[0] ? t.n[0] > 0 ? 0 : 1 : t.n[1] > 0 ? 2 : 3
    const L = []
    const w = t.w / 2
    for (let y = 3; y < G.ny; y++) {
      for (let e = 0; e < (k < 2 ? G.nz : G.nx); e++) {
        for (const o of [G.w - 1, G.w]) {
          const c = { x: k === 0 ? o : k === 1 ? G.nx - 1 - o : e, y, z: k === 2 ? o : k === 3 ? G.nz - 1 - o : e, k }
          if (!G.on[this.id(G, c)] || this.corner(G, c)) continue
          const p = this.point(d, c)
          const u = Math.abs((p[0] - t.p[0]) * t.n[1]) + Math.abs((p[2] - t.p[2]) * t.n[0])
          if (u < Math.max(.15, w - .1) && p[1] > t.y0 && p[1] < Math.min(G.top - .5, t.y1)) {
            L.push(c)
          }
        }
      }
    }
    return luck.pick(L)
  }

  corner(G, c) {
    const n = N[c.k]
    return N.concat([[0, 1, 0]]).some(t => !dot(t, n) && G.solid(c.x + t[0], c.y + t[1], c.z + t[2]))
  }

  flood(d, from) { // everything it can reach, and the way there
    const G = this.grid(d)
    const a = this.id(G, from)
    const prev = new Map([[a, -1]])
    let Q = [a]
    for (let s = 0; s < 46 && Q.length; s++) {
      const L = []
      for (const i of Q) {
        const c = this.node(G, i)
        const n = N[c.k]
        for (const t of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
          if (dot(t, n)) continue
          const e = { x: c.x + t[0], y: c.y + t[1], z: c.z + t[2], k: c.k }
          if (G.solid(e.x, e.y, e.z)) {
            const k = N.findIndex(m => m[0] === -t[0] && m[1] === -t[1] && m[2] === -t[2])
            if (k < 0) continue
            Object.assign(e, { x: c.x, y: c.y, z: c.z, k })
          }
          const j = this.id(G, e)
          if (G.on[j] && !prev.has(j)) {
            prev.set(j, i)
            L.push(j)
          }
        }
      }
      Q = L
    }
    return prev
  }

  // to a torn spot anywhere in the room, more often than not another one, or somewhere just to have a look
  plan(b) {
    const { d } = b
    const G = this.grid(d)
    const prev = this.flood(d, b.node)
    const all = [...prev.keys()]
    const here = this.id(G, b.node)
    let to = null
    let work = b.luck.chance(.68) || !b.in
    for (let i = 0; i < 14 && !to; i++) {
      const c = work && i < 9 ? this.spot(d, b.luck.pick(d.tears)) : this.node(G, b.luck.pick(all))
      const j = c && this.id(G, c)
      if (!c || j === here || !prev.has(j) || this.corner(G, c)) continue
      const p = this.point(d, c)
      if (len(sub(p, b.P)) < .5 && i < 7) continue
      to = c
      b.in = work && i < 9
    }
    if (!to) {
      b.t = 3
      return
    }
    const L = []
    for (let j = this.id(G, to); j >= 0; j = prev.get(j)) L.unshift(this.node(G, j))
    const straight = (p, q) => {
      const A = L[p]
      const B = L[q]
      const m = Math.max(Math.abs(A.x - B.x), Math.abs(A.y - B.y), Math.abs(A.z - B.z)) * 3
      for (let i = 1; i < m; i++) {
        const c = { x: Math.round(A.x + (B.x - A.x) * i / m), y: Math.round(A.y + (B.y - A.y) * i / m),
          z: Math.round(A.z + (B.z - A.z) * i / m), k: A.k }
        if (!G.on[this.id(G, c)]) return false
      }
      return true
    }
    const line = [{ p: this.point(d, b.node), n: N[L[0].k] }]
    for (let i = 0; i < L.length - 1;) {
      if (L[i + 1].k !== L[i].k) {
        const p = this.point(d, L[i])
        const q = this.point(d, L[i + 1])
        const m = N[L[i + 1].k]
        const ax = m.findIndex(v => v)
        const k = [...p]
        k[ax] = q[ax]
        const l = line[line.length - 1]
        if (Math.abs(l.p[ax] - k[ax]) < .2 && line.length > 1 && len(sub(l.p, p)) < .01) {
          line.pop()
        }
        line.push({ p: k, n: m })
        i++
        continue
      }
      let e = i + 1
      while (e + 1 < L.length && L[e + 1].k === L[i].k && e - i < 40 && straight(i, e + 1)) e++
      line.push({ p: this.point(d, L[e]), n: N[L[e].k] })
      i = e
    }
    for (let i = line.length - 1; i > 0; i--) {
      if (len(sub(line[i].p, line[i - 1].p)) < .02) {
        line[i - 1].n = line[i].n
        line.splice(i, 1)
      }
    }
    if (line.length < 2) {
      b.t = 2
      return
    }
    const pts = []
    line.forEach((q, j) => {
      const B = line[j + 1]
      if (!B) return
      const v = sub(B.p, q.p)
      const l = len(v)
      const h = unit(v)
      const m = Math.max(1, Math.ceil(l / STEP))
      for (let i = 0; i <= m; i++) {
        pts.push({ p: add(q.p, h, l * i / m), n: q.n, h, j, a: l * i / m, z: l - l * i / m, e: 0, o: 0 })
      }
    })
    Object.assign(b, { st: 'scan', scan: { pts, i: 0, L, to } })
  }

  // how far whatever is there stands out from the wall at p. null: more than it can climb, and nothing to go under
  rise(d, p, n) {
    const m = n.map(v => -v)
    const t = touch(d, add(p, n, .8), m, .92)
    if (!t) return 0
    const e = .8 - t[0]
    if (e < CLIMB) return e
    const q = add(p, n, CLIMB)
    if (!touch(d, q, n, e - CLIMB + .01)) return null
    const u = touch(d, q, m, CLIMB + .12)
    return u ? CLIMB - u[0] : 0
  }

  // the way as it was planned, a bit at a time: under the body (two rays) and under the feet (two)
  survey(b) {
    const S = b.scan
    while (this.rays >= 4 && S.i < S.pts.length) {
      const q = S.pts[S.i++]
      const side = cross(q.n, q.h)
      const at = w => this.rise(b.d, add(q.p, side, w), q.n)
      const u = at(-.09)
      const v = at(.09)
      this.rays -= 4
      q.e = u === null || v === null ? null : Math.max(0, u, v)
      q.o = Math.max(0, at(-WIDE) ?? 0, at(WIDE) ?? 0)
    }
    if (S.i >= S.pts.length) this.raise(b)
  }

  raise(b) { // lift the way over what was found
    const { pts, L, to } = b.scan
    const legs = []
    for (const q of pts) (legs[q.j] ||= []).push(q)
    const most = (l, f) => l.reduce((m, q) => f(q) ? Math.max(m, q.e ?? CLIMB) : m, 0)
    for (let j = 1; j < legs.length; j++) {
      const A = legs[j - 1]
      const B = legs[j]
      if (dot(A[0].n, B[0].n) > .5)
        continue /* where two walls meet it turns off earlier, by as much as things stand out from the next one */
      const u = most(A, q => q.z > .1 && q.z < .5)
      const v = most(B, q => q.a >= u && q.a < u + .4)
      legs[j - 1] = A.filter((q, i) => !i || q.z >= v)
      legs[j] = B.filter((q, i) => i === B.length - 1 || q.a >= u)
    }
    // it stands there already
    for (const q of legs[0]) {
      if (q.e === null && q.a < .3) q.e = b.e || 0
    }
    const bad = legs.flat().filter(q => q.e === null)
    b.scan = null
    if (bad.length) {
      const G = this.grid(b.d)
      for (const o of bad) {
        let c = null
        let m = 9
        for (const q of L.slice(1)) {
          const l = len(sub(this.point(b.d, q), o.p))
          if (l < m) {
            m = l
            c = q
          }
        }
        if (c) G.on[this.id(G, c)] = 0
      }
      b.st = 'burn'
      b.in = false
      b.look = 99
      b.tries = (b.tries || 0) + 1
      b.t = b.tries % 4 ? .1 : 5
      return
    }
    const line = []
    for (let j = 0; j < legs.length;) {
      const R = [...legs[j++]]
      while (j < legs.length && dot(legs[j][0].n, R[0].n) > .5) R.push(...legs[j++])
      let s = 0
      R.forEach((q, i) => {
        if (i) s += len(sub(q.p, R[i - 1].p))
        q.s = s
      })
      const near = (q, d, f) => {
        let m = 0
        let c = 0
        for (const o of R) {
          if (Math.abs(o.s - q.s) < d) {
            c++
            m = f(m, o)
          }
        }
        return [m, c]
      }
      for (const q of R) q.top = near(q, .2, (m, o) => Math.max(m, o.e ?? 0))[0]
      for (const q of R) {
        const [m, c] = near(q, .13, (m, o) => m + o.top)
        q.up = m / c < .012 ? 0 : m / c
        q.out = near(q, .13, (m, o) => Math.max(m, o.o))[0]
      }
      for (const q of R) {
        line.push({ p: add(q.p, q.n, q.up), n: q.n, e: q.up, o: Math.max(0, q.out - q.up) })
      }
    }
    for (let i = line.length - 1; i > 0; i--) {
      if (len(sub(line[i].p, line[i - 1].p)) < .02) {
        line[i - 1].n = line[i].n
        line.splice(i, 1)
      }
    }
    if (line.length < 2) {
      b.st = 'burn'
      b.t = 2
      return
    }
    let s = 0
    line.forEach((q, i) => {
      if (i) s += len(sub(q.p, line[i - 1].p))
      q.s = s
    })
    Object.assign(b, { line, s0: 0, total: s, node: to, st: 'turn', tries: 0 })
  }

  // a point on the way: where, which side is out, which way it goes. Before the start and after the end it goes
  // straight on
  along(b, s) {
    const L = b.line
    let i = 1
    while (i < L.length - 1 && L[i].s < s) i++
    const A = L[i - 1]
    const B = L[i]
    const h = unit(sub(B.p, A.p))
    return { p: add(A.p, h, s - (A.s || 0)), n: A.n, h, e: Math.max(A.e || 0, B.e || 0),
      o: Math.max(A.o || 0, B.o || 0) }
  }

  // the way it goes, without up and down
  flat(b, s) {
    const A = this.along(b, s)
    const h = add(A.h, A.n, -dot(A.h, A.n))
    return len(h) > .2 ? unit(h) : b.h
  }

  // ---- feet
  home(b, l, lead) { // where a foot wants to stand: beside the way, on whatever is really there
    const q = b.st === 'walk'
      ? this.along(b, b.s0 + l.z + lead)
      : { p: add(b.P, b.h, l.z), n: b.n, h: b.h, e: b.e, o: b.o }
    const side = unit(cross(q.n, q.h))
    const H = .13 + (q.o || 0)
    const far = H + .12 + (q.e || 0)
    let best = null
    for (const [w, f] of [[WIDE, 0], [WIDE - .05, .03], [WIDE + .04, -.03], [WIDE - .09, 0]]) {
      const p = add(add(q.p, side, l.s * w), q.h, f)
      const t = touch(b.d, add(p, q.n, H), q.n.map(v => -v), far)
      if (t && dot(t[1], q.n) > .6) return { p: add(add(p, q.n, H), q.n, -t[0]), n: t[1] }
      best ||= { p, n: q.n }
    }
    return best // nothing there: it feels about in the air just over the wall
  }

  walk(b, dt) {
    // feeling for the wall is dear: about 20 times a second on the way (10 on old devices, where it goes 3 cm
    // meanwhile), now and then while it stands
    b.feet ||= LEGS.map(l => ({ ...this.home(b, l, 0), k: 1 }))
    b.due ??= 0
    const F = b.feet
    const moving = b.st === 'walk' || b.st === 'turn'
    const every = this.R.t.low > 1 ? .1 : .05
    let busy = false
    b.rest = Math.min((b.rest || 0) - dt, moving ? every : 9)
    F.forEach((f, i) => {
      if (f.k >= 1) return
      f.k = Math.min(1, f.k + dt / f.time)
      busy = true
      const e = f.k * f.k * (3 - 2 * f.k)
      const up = unit(add(f.a.n, f.b.n))
      f.p = add(mix(f.a.p, f.b.p, e), up, Math.sin(Math.PI * f.k) * f.lift)
      f.n = unit(mix(f.a.n, f.b.n, e))
      if (f.k >= 1) {
        f.p = f.b.p
        f.n = f.b.n
        if (b.near < 9 && i % 3 === 1) {
          this.audio.noise(b.p, .035, .035, 1900 + b.luck.f() * 700, 2, 'bandpass', .4, .002)
        }
      }
    })
    if (!busy && b.rest <= 0) {
      b.rest = moving ? every : .5
      const H = LEGS.map(l => this.home(b, l, 0))
      const E = [0, 1].map(g => Math.max(...LEGS.map((l, i) => l.group === g ? len(sub(H[i].p, F[i].p)) : 0)))
      const g = E[0] > E[1] ? 0 : 1
      b.due = E[g] > (moving ? .055 : .03)
      if (b.due) {
        LEGS.forEach((l, i) => {
          if (l.group !== g) return
          const to = b.st === 'walk' ? this.home(b, l, .09) : H[i]
          const far = len(sub(to.p, F[i].p))
          const over = dot(to.n, F[i].n) < .6
          Object.assign(F[i], { a: { p: F[i].p, n: F[i].n }, b: to, k: 0, time: over ? .62 : .3 + (i % 3) * .03,
            lift: over ? .1 : .045 + far * .12 })
        })
      }
    }
    // the body: between its feet, turned the way they are
    const gp = F.map(f => f.k < 1 ? mix(f.a.p, f.b.p, f.k) : f.p)
    const front = mean([gp[0], gp[3]])
    const back = mean([gp[2], gp[5]])
    const left = mean([gp[0], gp[1], gp[2]])
    const right = mean([gp[3], gp[4], gp[5]])
    const nn = mean(F.map(f => f.n))
    const out = 1 - len(nn)
    const f0 = unit(sub(front, back))
    let n = cross(f0, unit(sub(right, left)))
    if (dot(n, nn) < 0) n = n.map(v => -v)
    n = unit(add(unit(n), unit(nn), .6))
    // the way lies over whatever is there, and the belly stays above the way
    let C = add(mean(gp), n, .01 + Math.max(0, out) * .5)
    {
      const q = b.st === 'walk' ? this.along(b, b.s0) : { p: b.P, n: b.n }
      const low = dot(n, q.n) > .5 ? Math.max(0, Math.min(CLIMB, .012 - dot(sub(C, q.p), q.n))) : 0
      b.belly = (b.belly || 0) + (low - (b.belly || 0)) * Math.min(1, dt * 6)
      C = add(C, q.n, b.belly)
    }
    const k = Math.min(1, dt * 7)
    b.C = mix(b.C, C, b.fresh ? k : 1)
    b.up = unit(mix(b.up, n, b.fresh ? k : 1))
    const h = add(f0, b.up, -dot(f0, b.up))
    b.fwd = unit(mix(b.fwd, unit(h), b.fresh ? k : 1))
    b.fwd = unit(add(b.fwd, b.up, -dot(b.fwd, b.up)))
    b.fresh = 1
    b.p = b.C.map((v, i) => v + b.d.org[i])
    return busy
  }

  // out of sight it has no feet, only a place. They are put down again in the picture in which it is seen
  blind(b) {
    const q = b.st === 'walk' ? this.along(b, b.s0) : { p: b.P, n: b.n, h: b.h }
    b.feet = null
    b.due = b.fresh = b.rest = 0
    b.C = add(q.p, q.n, .1)
    b.up = q.n
    b.fwd = q.h
    b.p = b.C.map((v, i) => v + b.d.org[i])
  }

  // ---- knocked off the wall. It falls, lies on its back with its legs going, turns over, walks to a wall and climbs
  // up to where it can work again
  knock(b, v, f) { // v: which way it was hit
    const n = b.up || b.n
    const on = b.st === 'down' && !b.fly
    Object.assign(b, {
      st: 'down',
      fly: 1,
      vel: add(add(n.map(q => q * (on ? 0 : 1.1)), v, .9 * f), [0, 1, 0], on ? 1.8 : .5),
      spin: unit([b.luck.f() - .5, (b.luck.f() - .5) * .4, b.luck.f() - .5]),
      rate: 5 + b.luck.f() * 5,
      scan: null,
      up: [...n],
      fwd: [...(b.fwd || b.h)],
      C: [...b.C],
      back: 0,
      tries: 0,
      jumps: b.jumps || 0,
      on: b.on || b.node
    })
    b.feet ||= LEGS.map(() => ({ p: b.C, n, k: 1 }))
  }

  twist(b, ax, a) {
    const c = Math.cos(a)
    const s = Math.sin(a)
    const R = v => {
      const k = dot(ax, v) * (1 - c)
      const x = cross(ax, v)
      return v.map((q, i) => q * c + x[i] * s + ax[i] * k)
    }
    b.up = unit(R(b.up))
    b.fwd = unit(R(b.fwd))
    b.fwd = unit(add(b.fwd, b.up, -dot(b.fwd, b.up)))
  }

  legs(b, dt, T) { // in the air, or on its back: they feel for something to hold
    const side = cross(b.up, b.fwd)
    const O = b.d.org
    const low = .012
    LEGS.forEach((l, i) => {
      const w = T * (b.fly ? 13 : 6.5) + i * 1.9
      const a = b.fly ? .5 : 1
      const q = add(add(add(b.C, side, l.s * (.2 + .05 * Math.sin(w) * a)), b.fwd, l.z * 1.05 + .06 * Math.cos(w) * a),
        b.up, .13 + .07 * Math.sin(w * .8 + 1) * a)
      if (b.floor !== undefined && q[1] < b.floor + low) q[1] = b.floor + low
      const f = b.feet[i]
      f.p = mix(f.p, q, Math.min(1, dt * 16))
      f.n = b.up
      f.k = 1
    })
  }

  tumble(b, dt) {
    const d = b.d
    const W = this.w
    const A = this.audio
    const world = p => p.map((q, i) => q + d.org[i])
    const T = this.R.time
    b.t = 1
    if (b.fly) {
      const n = Math.max(1, Math.ceil(dt / .012))
      const h = dt / n
      for (let i = 0; i < n && b.fly; i++) {
        b.vel[1] -= 9.8 * h
        for (const a of [0, 2]) {
          const was = b.C[a]
          b.C[a] += b.vel[a] * h
          const p = world(b.C)
          if (W.solid(p, .15, p[1] - .05, p[1] + .08, this.buf ||= [], d.room).length) {
            b.C[a] = was
            b.vel[a] *= -.35
          }
        }
        const top = b.C[1]
        b.C[1] += b.vel[1] * h
        const p = world([b.C[0], Math.max(top, .1) + .05, b.C[2]])
        const [t] = W.ray(p, [0, -1, 0], 6)
        const floor = b.floor = Math.max(0, p[1] - t - d.org[1])
        const rest = floor + (b.up[1] < 0 ? .15 : .05)
        this.twist(b, b.spin, b.rate * h)
        if (b.C[1] < rest && b.vel[1] < 0) {
          b.C[1] = rest
          const hard = -b.vel[1]
          if (hard > .6) {
            const at = world(b.C)
            A.clang(at, 1.3 + b.luck.f() * .3, Math.max(.15, 1 - hard / 6))
            A.noise(at, Math.min(.5, hard * .1), .12, 700, .8, 'bandpass', .5, .001)
            if (hard > 2) this.b.game?.impacts.sparks(at, [0, 1, 0], 8, .5)
          }
          b.vel = [b.vel[0] * .45, hard > 1.4 ? hard * .24 : 0, b.vel[2] * .45]
          b.rate *= .5
          if (!b.vel[1]) {
            b.fly = 0
            b.lie = 0
            b.wait = 2.2 + b.luck.f() * 1.6
            b.side0 = 0
            b.path = b.leg = null
          }
        }
      }
      this.legs(b, dt, T)
    } else if (b.lie !== undefined) { // settles on its back or its belly, whichever is nearer, then swings its legs until it is over
      b.lie += dt
      const down = b.up[1] < 0 && b.lie < b.wait
      const want = [0, down ? -1 : 1, 0]
      const c = dot(b.up, want)
      if (c < .9995) {
        let ax = cross(b.up, want)
        if (len(ax) < .05) ax = b.fwd
        const a = Math.min(Math.acos(Math.max(-1, Math.min(1, c))), dt * (b.lie < .4 ? 7 : 4.2))
        this.twist(b, unit(ax), a)
      }
      if (b.lie > b.wait && !b.side0) {
        b.side0 = 1
        this.b.servo(world(b.C))
      }
      const s = b.up[1]
      const y = b.floor + (s < 0 ? .15 * -s : .05 * s) + .12 * Math.sqrt(Math.max(0, 1 - s * s))
      b.C[1] += (y - b.C[1]) * Math.min(1, dt * 12)
      if (down) b.C = add(b.C, [Math.sin(T * 5), 0, Math.cos(T * 4.3)], .0012)
      this.legs(b, dt, T)
      if (b.lie > b.wait + .3 && s > .999) {
        b.lie = undefined
        b.n = [0, 1, 0]
        b.h = [...b.fwd]
        b.P = [b.C[0], b.floor, b.C[2]]
        b.e = b.o = b.belly = 0
        b.fresh = 1
        b.seek = 0
      }
    } else { // on its feet: where can it get up?
      b.st = 'turn'
      b.hold = 0
      b.line = [{ p: b.P, n: b.n, s: 0 }, { p: add(b.P, b.h, .01), n: b.n, s: .01 }]
      this.walk(b, dt)
      b.st = 'down'
      if ((b.seek += dt) < .25) return
      b.seek = 0
      const way = this.ashore(b)
      if (way) {
        Object.assign(b, { line: way.line, total: way.total, node: way.node, s0: 0, st: 'turn', in: false, t: 1,
          jumps: 0 })
      } else if (++b.tries > 14 && !W.visible.has(d.id)) {
        const at = this.spot(d, d.tears[0]) || b.on
        const q = this.make(d, at)
        if (b.L && d.lampsW.includes(b.L)) d.lampsW.splice(d.lampsW.indexOf(b.L), 1)
        Object.assign(b, q, { L: b.L })
      }
    }
    b.p = world(b.C)
  }

  // one wall to try at a time: over the floor to the foot of it, round the furniture, and up to the first place that
  // holds
  ashore(b) {
    // it lies on a table: down from there first
    const { d } = b
    const G = this.grid(d)
    const B = this.b
    const o = d.org
    const from = add(b.C, o)
    if (b.floor > .12) {
      if (b.jumps++ < 4) {
        const F = B.grid(d)
        let m = 9
        let g = null
        for (let i = 0; i < F.b.length; i++) {
          if (!F.b[i]) {
            const q = B.mid(d, i)
            const l = Math.hypot(q[0] - from[0], q[2] - from[2])
            if (l < m) {
              m = l
              g = q
            }
          }
        }
        if (g) {
          const v = unit([g[0] - from[0], 0, g[2] - from[2]])
          this.knock(b, [0, 0, 0], 0)
          b.vel = [v[0] * 1.5, 1.3, v[2] * 1.5]
          b.rate = 2
        }
      }
      return null
    }
    if (!b.feet0) {
      const L = []
      for (let z = 0; z < G.nz; z++) {
        for (let x = 0; x < G.nx; x++) {
          for (let k = 0; k < 4; k++) {
            for (let y = 3; y < 8; y++) {
              const c = { x, y, z, k }
              if (G.on[this.id(G, c)] && !this.corner(G, c)) {
                const p = this.point(d, c)
                L.push([Math.hypot(p[0] - b.C[0], p[2] - b.C[2]) + b.luck.f() * .6, c, p])
                break
              }
            }
          }
        }
      }
      b.feet0 = L.sort((a, c) => a[0] - c[0])
    }
    // close to furniture, where the way-finding sees no floor: it starts from the nearest free place
    {
      const F = B.grid(d)
      if (F.b[B.cell(d, from)]) {
        let m = 9
        let g = null
        for (let i = 0; i < F.b.length; i++) {
          if (!F.b[i]) {
            const q = B.mid(d, i)
            const l = Math.hypot(q[0] - from[0], q[2] - from[2])
            if (l < m) {
              m = l
              g = q
            }
          }
        }
        if (g) {
          from[0] = g[0]
          from[2] = g[2]
        }
      }
    }
    const D = B.flood(d, from)
    const cand = b.feet0.splice(0, 5)
    if (!b.feet0.length) b.feet0 = null
    for (const [, c, p] of cand) {
      const n = N[c.k]
      const foot = add([p[0], 0, p[2]], n, .38)
      const cell = B.cell(d, add(foot, o))
      if (B.grid(d).b[cell] || D[cell] < 0) continue
      let e = 0
      let ok = true
      for (let y = .2; y <= p[1] + .05 && ok; y += .15) {
        for (const w of b.tries > 24 ? [-.1, .1] : [-.2, 0, .2]) {
          const u = this.rise(d, add([p[0], y, p[2]], cross([0, 1, 0], n), w), n)
          if (u === null || u > (b.tries > 8 ? CLIMB - .02 : .22) /* it gets less choosy */) {
            ok = false
            break
          }
          e = Math.max(e, u)
        }
      }
      if (!ok) continue
      const W = B.way(d, from, add(foot, o))
      if (!W) continue
      const up = [0, 1, 0]
      const pts = [[...b.P], ...W.map(q => [q[0] - o[0], b.floor, q[2] - o[2]])].filter((q, i, L) =>
        !i || len(sub(q, L[i - 1])) > .05
      )
      const line = pts.map(q => ({ p: q, n: up, e: 0, o: 0 }))
      const wall = q => add(q, n, e)
      line.push({ p: wall([p[0], b.floor, p[2]]), n, e, o: 0 }, { p: wall(p), n, e, o: 0 })
      let s = 0
      line.forEach((q, i) => {
        if (i) s += len(sub(q.p, line[i - 1].p))
        q.s = s
      })
      if (line.length < 3 || s < .5) continue
      b.feet0 = null
      return { line, total: s, node: c }
    }
    return null
  }

  // ---- what it does with its day
  update(dt, P) {
    this.rays = RAYS
    this.seen = this.list.filter(b => this.w.visible.has(b.d.id)).slice(0, 4)
    const T = this.R.time
    for (const b of this.list) {
      const d = b.d
      const near = b.near = Math.hypot(b.p[0] - P[0], b.p[2] - P[2])
      const lit = b.L && d.lampsW.includes(b.L)
      const off = () => {
        if (lit) d.lampsW.splice(d.lampsW.indexOf(b.L), 1)
      }
      if (near > 28 || Math.abs(P[1] - d.org[1]) > 5) {
        off()
        continue
      }
      b.t -= dt
      if (b.st === 'down') {
        off()
        this.tumble(b, dt)
        continue
      }
      if (b.st === 'scan') {
        this.survey(b)
      } else if (b.st === 'turn') {
        const [h, e] = turnTo(b.h, this.flat(b, .1), b.n, dt * .9)
        b.h = h
        if (e < .06) b.st = 'walk'
      } else if (b.st === 'walk') {
        const F = b.feet || []
        const over = F.length ? 1 - len(mean(F.map(f => f.n))) : 0
        const wait = b.due && F.some((f, i) => f.k >= 1 && len(sub(f.p, b.C)) > .43)
        b.hold = wait ? (b.hold || 0) + dt : 0
        if (!wait || b.hold > 1.2) b.s0 += dt * .27 * (over > .04 ? .5 : 1)
        if (b.s0 >= b.total) {
          const A = this.along(b, b.total)
          b.P = A.p
          b.e = A.e
          b.o = A.o
          b.n = A.n
          b.h = this.flat(b, b.total)
          b.st = 'burn'
          b.t = b.in ? 3 + b.luck.f() * 3 : 1.5 + b.luck.f() * 2.5
          b.look = b.in ? .9 : 99
        }
      } else if (b.t < 0) this.plan(b)
      if (this.w.visible.has(d.id)) {
        this.walk(b, dt)
      } else {
        this.blind(b)
      }
      this.b.say(b, near)
      const at = (f, o) => add(add(b.p, b.fwd, f), b.up, o)
      const on = b.st === 'burn' && (b.look -= dt) < 0 && near > .9 && Math.sin(T * 2.3 + d.room.seed) > -.72
      if (!on) {
        off()
        continue
      }
      const z = this.w.rooms.get(d.id)?.lampsW[0]
      b.L ||= { p: at(.24, .3), c: [0, 0, 0], s: 1, r: 8, lo: z?.lo || d.lo, hi: z?.hi || d.hi, i: 0 }
      if (!lit) d.lampsW.push(b.L)
      const f = .35 + luck.f() * .65
      b.L.p = at(.24, .22)
      b.L.c = [.5 * f, 1.02 * f, 1.7 * f]
      const tip = at(.21, .04)
      const S = this.b.spark
      const side = cross(b.up, b.fwd)
      if (this.w.visible.has(d.id)) {
        for (let i = 0; i < 3; i++) {
          if (S.list.length < S.max && luck.chance(dt * 28)) {
            const v = .3 + luck.f() * 1.1
            const k = luck.f() * 2 - 1
            S.list.push({ p: [...tip],
              w: [b.up[0] * v + side[0] * k, b.up[1] * v * .3 + side[1] * k * .4 + luck.f() * 1.6 - .2,
                b.up[2] * v + side[2] * k], y0: d.org[1] + .01, life: .4 + luck.f() * .7, s: 1, yaw: 0, ph: 0, v: 0,
              id: 0, hop: 0 })
          }
        }
      }
      if ((b.snd = (b.snd || 0) - dt) < 0) {
        b.snd = .05 + luck.f() * .1
        this.audio.noise(tip, .05 + luck.f() * .06, .09, 2600 + luck.f() * 2600, 1.4, 'bandpass', .5, .002)
        if (luck.chance(.2)) this.audio.tone(tip, .03, .3, 100, 98, 'sawtooth', .4, .01)
      }
    }
    this.draw()
  }

  draw() {
    const put = (H, p, n, h, o, y = 1) => {
      const [w, yaw] = facing(n, h)
      H.list.push({ p: add(p, o), yaw, ph: 0, v: 0, s: w, y })
    }
    const all = [this.body, this.thigh, this.shin, this.foot]
    for (const H of all) H.list = []
    if (!this.R.ride) {
      for (const b of this.seen) {
        if (!b.feet) continue
        const o = b.d.org
        const side = cross(b.up, b.fwd)
        put(this.body, b.C, b.up, b.fwd, o)
        // hip, knee, foot: two bones and where they must meet, with the knee up and out
        LEGS.forEach((l, i) => {
          const f = b.feet[i]
          const hip = add(add(add(b.C, side, l.s * .105), b.up, .085), b.fwd, l.z * .55)
          const foot = add(f.p, f.n, .024)
          const v = sub(foot, hip)
          const D = Math.max(.06, len(v))
          const e = v.map(q => q / D)
          const reach = Math.min(D, FEMUR + TIBIA - .012)
          const x = (FEMUR * FEMUR - TIBIA * TIBIA + reach * reach) / (2 * reach)
          const y = Math.sqrt(Math.max(0, FEMUR * FEMUR - x * x))
          const out = add(b.up, side, l.s * .5)
          const q = unit(add(out, e, -dot(out, e)))
          const knee = add(add(hip, e, x), q, y)
          const a = unit(sub(knee, hip))
          const c = sub(foot, knee)
          const m = len(c)
          const cu = c.map(v => v / m)
          const perp = u => unit(add(q, u, -dot(q, u)))
          put(this.thigh, hip, perp(a), a, o)
          put(this.shin, knee, perp(cu), cu, o, 1 + (m - TIBIA))
          put(this.foot, f.p, f.n, unit(add(b.fwd, f.n, -dot(b.fwd, f.n))), o)
        })
      }
    }
    const O = this.R.O
    for (const H of all) {
      H.crowd = H.fresh = true
      crowd(H, H.list, (a, P, A, i) => {
        four(P, i, a.p[0] - O[0], a.p[1], a.p[2] - O[2], a.yaw)
        four(A, i, 0, a.y, 1, a.s)
      })
    }
  }
}
