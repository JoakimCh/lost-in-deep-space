// All the glass that is not in a window frame (that is panes.js). Three sorts. Lids of the pods: a crack first, then
// gone, with teeth left in the rim. The fish tanks: a crack,
// then a jet from every bullet hole until the water is down to the lowest one, and with one hole too many everything in
// them is on the floor. And glass that only takes a star: mirrors, columns, what is set in the hull, which is thicker
// than anything he can carry.
// Small glassware is in parts.js. What he broke is in save.glass under the room and the number of the piece (a leaking
// tank: 'w:' and the room); stars last as long as the game runs.
import { Vec3 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { glassMat } from '../render/glass.js'
import { M } from '../ship/geo.js'
import { Y0, Y1 } from '../ship/aqua.js'
import { toGeometry } from '../render/shape.js'
import { touch } from './crawl.js'
import { Dice, diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('glass')
const at = (p, v, t) => p.map((q, i) => q + v[i] * t)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

const unit = a => {
  const l = Math.hypot(...a) || 1
  return a.map(v => v / l)
}

// triangles of clear glass. uv.y over 2: a broken edge or a crack, which catches the light
class Sheet {
  constructor() {
    this.p = []
    this.n = []
    this.u = []
    this.i = []
  }

  poly(P, N, U) {
    const k = this.p.length / 3
    P.forEach((p, j) => {
      this.p.push(...p)
      this.n.push(...N[j].map(v => v * 127), 0)
      this.u.push(...U[j])
    })
    for (let j = 2; j < P.length; j++) this.i.push(k, k + j - 1, k + j)
  }

  line(a, b, n, w, k) {
    const s = unit(cross(n, at(b, a, -1))).map(v => v * w / 2)
    this.poly([at(a, s, -1), at(b, s, -1), at(b, s, 1), at(a, s, 1)], Array(4).fill(n), Array(4).fill([0, 2 + k]))
  }

  mesh(R) {
    const n = this.p.length / 3
    const m = new Mesh(
      toGeometry({ pos: new Float32Array(this.p), nor: new Int8Array(this.n), uv: new Float32Array(this.u),
        col: new Uint8Array(n * 4).fill(255), mat: new Uint8Array(n * 4), idx: new Uint32Array(this.i), rare: [] }),
      glassMat(R)
    )
    m.shadowless = true
    m.renderOrder = 6
    return m
  }
}

// Cracks run out from a point over whatever shape is there. on(p, n): the surface near a point, [point, normal] or null
// where the glass ends
// bar: a blow and no bullet, so there is no hole in the middle
function star(S, p, n, r, R, w, on, bar) {
  const u = unit(Math.abs(n[1]) > .8 ? cross(n, [1, 0, 0]) : cross([0, 1, 0], n))
  const v = cross(n, u)
  const k = r.i(9, 13)
  const ends = []
  for (let i = 0; i < k; i++) {
    let a = (i + r.r(.1, .9)) / k * 6.2832
    let q = p
    let m = n
    const L = R * (.35 + .65 * r.f())
    const row = [p]
    for (let s = 0; s < L;) {
      const d = Math.min(.055, L - s + .004)
      s += d
      a += r.r(-.13, .13)
      let f = u.map((x, j) => x * Math.cos(a) + v[j] * Math.sin(a))
      f = unit(at(f, m, -dot(f, m)))
      const h = on(at(q, f, d), m)
      if (!h) break
      S.line(at(q, m, .0012), at(h[0], h[1], .0012), h[1], w * (1.4 - s / R), .92 - .45 * s / R)
      ;[q, m] = h
      row.push(q)
    }
    ends.push([row, m])
  }
  for (const j of [1, 2]) {
    for (let i = 0; i < k; i++) {
      const [a, m] = ends[i]
      const [b] = ends[(i + 1) % k]
      if (a[j] && b[j] && r.chance(j > 1 ? .5 : .75) && Math.hypot(...at(a[j], b[j], -1)) < .09) {
        S.line(at(a[j], m, .0012), at(b[j], m, .0012), m, w * .8, .6)
      }
    }
  }
  if (bar) return
  const c = Array.from({ length: 9 }, (_, i) => {
    const a = i / 9 * 6.2832
    const l = r.r(.006, .013)
    return at(p.map((x, j) => x + (u[j] * Math.cos(a) + v[j] * Math.sin(a)) * l), n, .0014)
  })
  S.poly(c, Array(9).fill(n), Array(9).fill([0, 2.97]))
}

// A bullet hole in thick glass: a ragged ring where it chipped, dark in the middle, and a few hair cracks that do not
// get far
function hole(S, p, n, r, w) {
  const u = unit(Math.abs(n[1]) > .8 ? cross(n, [1, 0, 0]) : cross([0, 1, 0], n))
  const v = cross(n, u)
  const N = 11
  const P = (a, l, h = .0014) => at(p.map((x, j) => x + (u[j] * Math.cos(a) + v[j] * Math.sin(a)) * l), n, h)
  const wide = Math.max(1, w / .003)
  const A = []
  const B = []
  for (let i = 0; i < N; i++) {
    const a = (i + r.r(-.3, .3)) / N * 6.2832
    A.push(P(a, r.r(.0045, .0065) * wide))
    B.push(P(a, r.r(.009, .019) * wide))
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N
    const k = r.r(.45, .95)
    S.poly([A[i], B[i], B[j], A[j]], Array(4).fill(n), [[0, 2.95], [0, 2 + k * .5], [0, 2 + k * .5], [0, 2.95]])
  }
  for (let i = r.i(2, 4); i--;) {
    const a = r.r(0, 6.2832)
    const l = r.r(.025, .06)
    const b = a + r.r(-.2, .2)
    S.line(P(a, .01), P(b, l), n, w * .8, .7)
  }
}

export class Shards {
  constructor(game) {
    this.g = game
    this.w = game.w
    this.R = game.R
    this.stars = []
    this.w.listeners.push((e, d) => e === 'load' ? this.load(d) : this.unload(d))
  }

  get S() {
    return this.g.save.glass ||= {}
  }
  get thin() {
    return this.R.t.low > 1 ? .007 : this.R.t.low ? .0034 : .002
  }
  lids(d) {
    return d.lids ||= d.turns.filter(t => t.v === 'glass').map((t, i) => ({ t, d, i, key: d.id + ':c' + i }))
  }

  load(d) {
    for (const k in this.S) {
      if (k.startsWith('c:' + d.id + ':')) {
        for (const q of this.S[k]) {
          this.w.soon(d, () => this.w.rooms.get(d.id) === d && this.scratch(d, q))
        }
      }
    }
    this.tap(d)
    for (const q of this.lids(d)) {
      if (this.S[q.key]) this.w.soon(d, () => this.shape(q))
    }
    for (const s of this.stars) {
      if (s.id === d.id) this.w.group.add(s.m)
    }
  }

  unload(d) {
    d.leak = null
    for (const m of d.scratches || []) {
      this.w.group.remove(m)
      m.geometry.dispose()
    }
    for (const q of d.lids || []) {
      if (q.m) {
        this.w.group.remove(q.m)
        q.m.geometry.dispose()
      }
    }
    for (const s of this.stars) {
      if (s.id === d.id) this.w.group.remove(s.m)
    }
  }

  // the lid as it was made, in the room's own coordinates
  whole(q) {
    if (q.g) return q.g
    const G = q.t.mesh.geometry
    const A = G.attributes
    const n = A.position.count
    const P = A.position.array.map((v, i) => v + q.t.p[i % 3])
    const N = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      N.set(unit([...A.normal.array.subarray(i * 4, i * 4 + 3)]), i * 3)
    }
    return q.g = { P, N, U: A.uv.array.slice(), I: Uint32Array.from(G.index.array) }
  }

  // never drawn, only asked
  solid(q) {
    const g = this.whole(q)
    return q.s ||= new Mesh(new Geometry({ position: new Attribute(g.P, 3) }, g.I))
  }

  shape(q) { // draws it the way it now is
    const v = this.S[q.key]
    const d = q.d
    if (!v || !this.w.rooms.has(d.id)) return
    const g = this.whole(q)
    const S = new Sheet()
    const r = diceFor('shards', d.room.seed, q.i)
    const P = i => [g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]]
    const N = i => unit([g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]])
    if (v[0] === 1) {
      star(S, v.slice(1, 4), v.slice(4, 7), r, .62, this.thin * 1.3, (p, n) => {
        const s = this.solid(q)
        const h = new Ray(new Vec3(...at(p, n, .12)), new Vec3(...n.map(x => -x)), .24).hit(s, true)
        if (!h) return null
        let m = h.normal.toArray()
        if (dot(m, n) < 0) m = m.map(x => -x)
        return [h.point.toArray(), unit(at(m, n, .5))]
      }, v[7])
    } else { // teeth along the rim: everything above a ragged line is cut away
      const T = 26
      const tooth = Array.from({ length: T }, (_, i) => i & 1 ? r.r(.05, .12) : r.r(.12, .26) + r.f() ** 2 * .42)
      const th = u => {
        const x = ((u / 1.98) % 1 + 1) % 1 * T
        const i = Math.floor(x) % T
        return tooth[i] + (tooth[(i + 1) % T] - tooth[i]) * (x - Math.floor(x))
      }
      for (let i = 0; i < g.I.length; i += 3) {
        const id = [g.I[i], g.I[i + 1], g.I[i + 2]]
        const V = id.map(j => ({ p: P(j), n: N(j), u: g.U[j * 2], f: g.U[j * 2 + 1] }))
        if (Math.min(...V.map(a => a.f)) > .7) continue
        const K = 6
        const mix = (a, b, c, x, y) => ({ p: a.p.map((o, k) => o * (1 - x - y) + b.p[k] * x + c.p[k] * y),
          n: a.n.map((o, k) => o * (1 - x - y) + b.n[k] * x + c.n[k] * y), u: a.u * (1 - x - y) + b.u * x + c.u * y,
          f: a.f * (1 - x - y) + b.f * x + c.f * y })
        const tri = L => {
          const s = L.map(a => a.f - th(a.u))
          if (s.every(x => x > 0)) return
          const out = []
          const cut = []
          for (let j = 0; j < 3; j++) {
            const a = L[j]
            const b = L[(j + 1) % 3]
            const x = s[j]
            const y = s[(j + 1) % 3]
            if (x <= 0) out.push(a)
            if (x > 0 !== y > 0) {
              const k = x / (x - y)
              const c = { p: a.p.map((o, z) => o + (b.p[z] - o) * k), n: a.n, u: a.u + (b.u - a.u) * k,
                f: a.f + (b.f - a.f) * k }
              out.push(c)
              cut.push(c)
            }
          }
          if (out.length > 2) {
            S.poly(out.map(a => a.p), out.map(a => a.n), out.map(a => [Math.min(1.9, a.u * .9), a.f]))
          }
          if (cut.length === 2 && Math.hypot(...at(cut[0].p, cut[1].p, -1)) > .0004) {
            S.line(cut[0].p, cut[1].p, cut[0].n, this.thin * 1.6, .95)
          }
        }
        const k = this.R.t.low ? 3 : K
        const [a, b, c] = V
        for (let x = 0; x < k; x++) {
          for (let y = 0; y < k - x; y++) {
            tri([mix(a, b, c, x / k, y / k), mix(a, b, c, (x + 1) / k, y / k), mix(a, b, c, x / k, (y + 1) / k)])
            if (x + y < k - 1) {
              tri([mix(a, b, c, (x + 1) / k, y / k), mix(a, b, c, (x + 1) / k, (y + 1) / k),
                mix(a, b, c, x / k, (y + 1) / k)])
            }
          }
        }
      }
      q.t.mesh.geometry.setDrawRange(0, 0)
    }
    if (q.m) {
      this.w.group.remove(q.m)
      q.m.geometry.dispose()
    }
    q.m = S.i.length ? S.mesh(this.R) : null
    if (!q.m) return
    this.w.group.add(q.m)
    this.set(q.m, d)
  }

  set(m, d) {
    const O = this.R.O
    m.position.set(d.org[0] - O[0], d.org[1], d.org[2] - O[2])
    m.visible = d.mesh.visible
  }

  // The nearest whole lid on a line: { q, t, p, n }, in the room's coordinates
  aim(e, v, max) {
    let best = null
    for (const id of new Set([this.w.cur?.id, ...this.w.visible])) {
      const d = this.w.rooms.get(id)
      if (!d) continue
      for (const q of this.lids(d)) {
        if (this.S[q.key]?.[0] === 2) continue
        const o = [e[0] - d.org[0], e[1] - d.org[1], e[2] - d.org[2]]
        const s = this.solid(q)
        const h = new Ray(new Vec3(...o), new Vec3(...v), best ? best.t : max).hit(s, true)
        if (h) {
          let n = h.normal.toArray()
          if (dot(n, v) > 0) n = n.map(x => -x)
          best = { q, t: h.distance, p: h.point.toArray(), n }
        }
      }
    }
    return best
  }

  lid(h, v, all) { // cracks it, or takes it out
    const { q, p, n } = h
    const d = q.d
    const g = this.g
    const A = g.audio
    const w = p.map((x, i) => x + d.org[i])
    const was = this.S[q.key]
    if (!was && !all) {
      this.S[q.key] = [1, ...p.map(x => +x.toFixed(3)), ...n.map(x => +x.toFixed(3)), ...(h.bar ? [1] : [])]
      A.clang(w, 3.1, .6)
      A.noise(w, .4, .09, 4200, .7, 'highpass', .5, .001)
      g.parts.burst('glass', d, w, v, 4, .05)
      this.shape(q)
      return { loud: 13 }
    }
    this.S[q.key] = [2]
    this.trim()
    this.shape(q)
    A.shatter(w)
    for (let i = 0; i < 4; i++) {
      g.parts.burst('glass', d, [w[0] + (luck.f() - .5) * .5, w[1] + (luck.f() - .5) * 1.1,
        w[2] + (luck.f() - .5) * .3], v, 9, .3)
    }
    g.uproar = Math.max(g.uproar || 0, .8)
    g.shake = Math.max(g.shake, .12)
    g.tally('panes')
    if (!g.save.felt.lid) {
      g.save.felt.lid = 1
      g.ui.say('It was made to keep the cold in, and it takes longer to stop falling than you would think.', 7)
    }
    return { loud: 20 }
  }

  trim() {
    const k = Object.keys(this.S)
    if (k.length > 200) delete this.S[k[0]]
  }

  // An open lid has a box round it, or he would walk through it. Bullets take no notice of that box: only of the glass
  // and the rim, which are drawn. Hands back how to put them up again
  aside() {
    const up = []
    for (const id of new Set([this.w.cur?.id, ...this.w.visible])) {
      const d = this.w.rooms.get(id)
      if (!d) continue
      const C = d.colliders
      for (const q of this.lids(d)) {
        // the box is 2 m high and starts .3 above the deck (ship/pods.js)
        if (q.box === undefined) {
          q.box = -1
          const P = this.whole(q).P
          const n = P.length / 3
          let x = 0
          let z = 0
          for (let i = 0; i < n; i++) {
            x += P[i * 3] / n
            z += P[i * 3 + 2] / n
          }
          let near = .6
          for (let i = 0; i < C.length; i += 6) {
            if (Math.abs(C[i + 4] - C[i + 1] - 2) > .02 || Math.abs(C[i + 1] - .3) > .02) continue
            const l = Math.hypot((C[i] + C[i + 3]) / 2 - x, (C[i + 2] + C[i + 5]) / 2 - z)
            if (l < near) {
              near = l
              q.box = i
            }
          }
        }
        if (q.box < 0) continue
        const b = C.slice(q.box, q.box + 6)
        C.fill(-99, q.box, q.box + 6)
        if (d.around) d.around.of = null
        up.push([d, q.box, b])
      }
    }
    return () => {
      for (const [d, i, b] of up.reverse()) {
        d.colliders.set(b, i)
        if (d.around) d.around.of = null
      }
    }
  }

  // the bullet goes on through whatever it met
  shot(e, v, max) {
    for (let i = 0; i < 3; i++) {
      const h = this.aim(e, v, max)
      if (!h) return
      const again = this.S[h.q.key]
      this.lid(h, v)
      if (!again) return
    }
  }

  // Everything else that is glass. h: what Impacts.find found, or nothing at all (then it is a pane in the hull, which
  // has only the dark behind it)
  other(h, v, bar) {
    const g = this.g
    const A = g.audio
    const d = h.d
    if (!d) return null
    if (h.l === M.SCREEN) return this.screen(h, v, bar)
    const ex = h.l === M.WATER ? h.g.attributes.mat.array[h.i * 4 + 3] : 0
    if (ex >= 132 && ex < 252) {
      const k = 'x:' + d.id
      if (this.S[k]) return null
      const w = this.S['w:' + d.id] ||= this.fill(h, ex - 132)
      if ((w.hits += bar ? 2 : 1) < 4) {
        this.pierce(h, w, bar)
        A.clang(h.p, 2.4, .7)
        g.parts.burst('glass', d, h.p, h.n, 3, .04)
        return { loud: 14 }
      }
      const full = w.level > .25
      this.S[k] = [2]
      delete this.S['w:' + d.id]
      delete this.S['c:' + d.id + ':tank']
      if (d.leak) d.leak.gone = 1
      d.leak = null
      for (const m of d.scratches || []) {
        if (m.tank) m.visible = false
      }
      d.scratches = d.scratches?.filter(m => !m.tank || (this.w.group.remove(m), m.geometry.dispose(), false))
      this.trim()
      A.shatter(h.p)
      if (full) {
        A.noise(h.p, .8, 2.6, 420, .6, 'lowpass', .8, .05, 160)
        A.noise(h.p, .4, 1.8, 1900, .5, 'bandpass', .6, .1, 700)
      }
      for (let i = 0; i < 6; i++) {
        if (full) {
          g.parts.burst('drop', d, at(h.p, h.n, .05 + i * .06), at(h.n.map(x => x * 2), [0, 1, 0], .4), 9, .5)
        }
        g.parts.burst('glass', d, h.p, h.n, 5, .5)
      }
      g.uproar = 1
      g.shake = Math.max(g.shake, .25)
      d.stale = true
      g.tally('panes')
      g.ui.say(
        full
          ? 'It comes out all at once, over your boots and away under the furniture. Then the small sounds, and then none.'
          : 'There was only the glass left to break.',
        9
      )
      return { loud: 24 }
    }
    this.mark(h, bar ? .26 : .2, bar)
    A.clang(h.p, 3.6, .9)
    g.parts.burst('glass', d, h.p, h.n, 3, .03)
    return { loud: 13 }
  }

  // A tank as it was before the first hit: where its middle is, how big, how full. The uv of its glass counts metres
  // from the middle, plus ten
  fill(h, k) {
    const U = h.g.attributes.uv.array
    const P = h.g.attributes.position.array
    const i = h.i
    const sw = k >= 60
    const q = k % 60
    const a = .5 + q % 12 * .25
    const b = .3 + (q / 12 | 0) * .2
    return { hits: 0, level: 1, c: [P[i * 3] - U[i * 2] + 10, P[i * 3 + 2] - U[i * 2 + 1] + 10].map(v => +v.toFixed(3)),
      area: +(4 * a * b).toFixed(2), sw, holes: [] }
  }

  pierce(h, w, bar) {
    const d = h.d
    const p = h.p.map((x, i) => +(x - d.org[i]).toFixed(3))
    const n = h.n.map(x => +x.toFixed(3))
    const q = [...p, ...n, luck.f() * 1e6 | 0, bar ? .5 : .16, bar ? 1 : 0, M.WATER]
    ;(this.S['c:' + d.id + ':tank'] ||= []).push(q)
    if (!bar) w.holes.push([p, n])
    this.trim()
    this.scratch(d, q)
    this.tap(d, bar ? 0 : 1)
    d.leak.slosh = Math.min(1, d.leak.slosh + (bar ? .8 : .4))
    d.leak.fear = 1
    if (!bar && p[1] < d.leak.top - d.org[1]) {
      this.g.react.once('leak', 'It will run until it is down to the hole.')
    }
  }

  // opens the holes of a tank: all of them when the room is loaded, or only the last one
  tap(d, last) {
    const w = this.S['w:' + d.id]
    if (!w) return
    const L = d.leak ||= { w, d, c: [w.c[0] + d.org[0], w.c[1] + d.org[2]], low: d.org[1] + Y0, slosh: 0, fear: 0,
      fish: this.R.time, top: 0 }
    L.top = L.low + w.level * (Y1 - Y0)
    if (last === 0) return
    for (const [p, n] of last ? w.holes.slice(-1) : w.holes) {
      const v = p.map((x, i) => x + d.org[i])
      if (v[1] < L.top - .01) {
        this.g.react.runs.push({ d, i: -1, o: { k: 'water' }, of: L, p: at(v, n, .006), n, y: v[1], top: L.top, t: 0,
          c: 0 })
      }
    }
  }

  leaks(dt) { // the water sinks, the fish go down with it and stop
    const T = []
    for (const d of this.w.rooms.values()) {
      const L = d.leak
      if (!L) continue
      const w = L.w
      const H = Y1 - Y0
      let flow = 0
      for (const [p] of w.holes) flow += Math.sqrt(19.6 * Math.max(0, L.top - d.org[1] - p[1]))
      w.level = Math.max(.02, w.level - flow * .0032 * dt / Math.min(1.6, w.area) / H)
      L.top = L.low + w.level * H
      L.slosh = Math.max(flow > .3 ? .1 : 0, L.slosh * Math.exp(-dt * .9))
      L.fear *= Math.exp(-dt * .7)
      L.fish += dt * (1 + 4 * L.fear) * Math.min(1, Math.max(0, (w.level - .06) / .12))
      if (d.mesh.visible) T.push(L)
    }
    this.R.env.tanks = T
  }

  // Computers and wall screens. The first bullet leaves a hole, one time in three it cracks at once; the next one
  // cracks it all over. The bar only ever cracks it.
  // save.glass['c:' + room + place] = the marks on it: [x, y, z, normal, seed, how far the cracks run, 1 = the bar]
  screen(h, v, bar) {
    const g = this.g
    const d = h.d
    const p = h.p.map((x, i) => x - d.org[i])
    const F = d.frag || []
    let c = p.map(x => Math.round(x * 3) / 3)
    for (let k = 0; k < F.length; k += 11) {
      if (F[k] === h.l && [0, 1, 2].every(i => p[i] > F[k + 5 + i] - .03 && p[i] < F[k + 8 + i] + .03)) {
        c = [0, 1, 2].map(i => (F[k + 5 + i] + F[k + 8 + i]) / 2)
        break
      }
    }
    const L = this.S['c:' + d.id + ':' + c.map(x => x.toFixed(2))] ||= []
    const was = L.some(q => q[7])
    const R = was ? bar ? .12 : 0 : bar || L.length || luck.chance(.35) ? .5 : 0
    if (L.length < 8) {
      const q = [...p.map(x => +x.toFixed(3)), ...h.n.map(x => +x.toFixed(3)), luck.f() * 1e6 | 0, R, bar ? 1 : 0]
      L.push(q)
      if (!h.on) this.scratch(d, q, h.l)
    }
    this.trim()
    g.audio.clang(h.p, R ? 3.1 : 3.8, .8)
    if (R > .2) g.audio.noise(h.p, .4, .1, 4200, .7, 'highpass', .5, .001)
    g.parts.burst('glass', d, h.p, h.n, R > .2 ? 6 : 3, .03)
    return { loud: 13 }
  }

  scratch(d, q, l = q[9] ?? M.SCREEN) {
    const S = new Sheet()
    const p = q.slice(0, 3)
    const n = q.slice(3, 6)
    const r = new Dice(q[6])
    if (!q[8]) hole(S, p, n, r, this.thin)
    if (q[7]) {
      star(S, at(p, n, .002), n, r, q[7], this.thin, (o, m) => {
        const t = touch(d, at(o, m, .05), m.map(x => -x), .1, true)
        return t && t[2] === l && dot(t[1], m) > .4 ? [at(at(o, m, .05), m, -t[0] + .002), t[1]] : null
      }, true)
    }
    if (!S.i.length) return
    const m = S.mesh(this.R)
    m.tank = q[9] === M.WATER
    ;(d.scratches ||= []).push(m)
    this.w.group.add(m)
    this.set(m, d)
  }

  hull(p, n, d) {
    const h = { p, n, d, l: 0, flat: 1 }
    this.mark(h, .3)
    this.g.audio.clang(p, 1.4, .8)
    if (!this.g.save.felt.hullpane) {
      this.g.save.felt.hullpane = 1
      this.g.ui.say(
        'A star the size of a hand, in the first of seven layers. Whoever built this had thought about somebody like you.',
        8
      )
    }
    return { loud: 15 }
  }

  mark(h, R, bar) {
    const d = h.d
    const S = new Sheet()
    const p = h.p.map((x, i) => x - d.org[i])
    const r = new Dice(luck.f() * 1e9 | 0)
    star(S, at(p, h.n, .002), h.n, r, R, this.thin, (q, n) => {
      if (h.flat) return [q, n]
      const t = touch(d, at(q, n, .05), n.map(x => -x), .1, true)
      return t && (t[2] === h.l) && dot(t[1], n) > .4 ? [at(at(q, n, .05), n, -t[0] + .002), t[1]] : null
    }, bar)
    const s = { id: d.id, m: S.mesh(this.R) }
    if (this.stars.length > 30) this.w.group.remove(this.stars.shift().m)
    this.stars.push(s)
    this.w.group.add(s.m)
    this.set(s.m, d)
  }

  update(dt) {
    this.leaks(dt)
    for (const d of this.w.rooms.values()) {
      if (d.scratches) {
        for (const m of d.scratches) this.set(m, d)
      }
    }
    for (const s of this.stars) {
      const d = this.w.rooms.get(s.id)
      if (d) this.set(s.m, d)
    }
    for (const id of this.w.visible) {
      for (const q of this.w.rooms.get(id)?.lids || []) {
        if (q.m) this.set(q.m, q.d)
      }
    }
    for (const d of this.w.rooms.values()) {
      if (d.lids && !d.mesh.visible) {
        for (const q of d.lids) {
          if (q.m) q.m.visible = false
        }
      }
    }
  }
}
