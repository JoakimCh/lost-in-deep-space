// What happens where a bullet or the bar arrives. The first thing really drawn on the way decides: metal throws sparks
// and keeps a hole with a bright lip, tile and plaster burst and
// dust, wood splinters, cloth only gets a hole, soil jumps, water splashes, and glass has its own place (panes.js, and
// shards below). Marks stay as long as the room is loaded.
import { Vec3, Mat4 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { M } from '../ship/geo.js'
import { scarMat, flyMat } from '../render/scar.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('sparks')
const IRON = 0
const STONE = 1
const WOOD = 2
const SOFT = 3
const SOIL = 4
const WET = 5
const GLASS = 6

const stuff = l =>
  l <= M.GRATE || l === M.SIGN
    ? IRON
    : l === M.TILE || l === M.CERAMIC || l === M.EYE || l === M.WALLPAPER
    ? STONE
    : l === M.TIMBER || l === M.BARK
    ? WOOD
    : l === M.MOSS || l === M.DIRT || l === M.LEAF
    ? SOIL
    : l === M.WATER
    ? WET
    : l === M.LAMP || l === M.GLOW || l === M.SCREEN
    ? GLASS
    : SOFT

// their holes are small and clean, nothing bursts out round them
const REAL = { iron: IRON, wood: WOOD, soft: SOFT, card: SOFT, china: STONE, plastic: STONE }
const plain = h => h.of === 'card' || h.of === 'plastic'
const HOLE = [.04, .06, .055, .024, .06]
const BLOW = [.075, .075, .085, 0, .07]
const DUST = [[.42, .4, .38], [.8, .77, .7], [.62, .5, .36], [.5, .48, .45], [.3, .24, .16]]
const r = () => luck.f() * 2 - 1
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

const unit = a => {
  const l = Math.hypot(...a) || 1
  return a.map(v => v / l)
}

const at = (p, v, t) => p.map((q, i) => q + v[i] * t)

class Quads { // a handful of loose squares in one mesh
  constructor(R, mat, max, order) {
    this.max = max
    const N = max * 4
    const I = new Uint16Array(max * 6)
    const list = k => new Attribute(new Float32Array(N * k), k)
    const g = this.g = new Geometry({ position: list(3), normal: list(3), uv: list(2), aux: list(4), tone: list(3) }, I)
    for (let i = 0; i < max; i++) I.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6)
    for (let i = 0; i < N; i++) {
      g.attributes.uv.array.set([[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3], i * 2)
    }
    this.mesh = new Mesh(g, mat)
    this.mesh.shadowless = true
    this.mesh.renderOrder = order
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    R.scene.add(this.mesh)
  }

  put(i, p, u, v, n, a, c) {
    const A = this.g.attributes
    for (let k = 0; k < 4; k++) {
      const s = k === 1 || k === 2 ? 1 : -1
      const t = k > 1 ? 1 : -1
      const j = i * 4 + k
      for (let q = 0; q < 3; q++) {
        A.position.array[j * 3 + q] = p[q] + u[q] * s + v[q] * t
        A.normal.array[j * 3 + q] = n[q]
        A.tone.array[j * 3 + q] = c[q]
      }
      A.aux.array.set(a, j * 4)
    }
  }

  done(n) {
    this.mesh.visible = n > 0
    this.g.setDrawRange(0, n * 6)
    if (n) {
      for (const k of ['position', 'normal', 'aux', 'tone']) {
        const a = this.g.attributes[k]
        a.touch(0, n * 4 * a.size)
      }
    }
  }
}

// seconds a mark stays at least. They cost next to nothing (110 in view: .2 ms), so this is only tidying up
const KEEP = 300

export class Impacts {
  constructor(game) {
    this.g = game
    this.w = game.w
    const R = this.R = game.R
    const low = R.t.low
    this.scars = new Quads(R, scarMat(R), low ? 60 : 110, 4)
    this.air = new Quads(R, flyMat(R), low ? 70 : 150, 8)
    this.L = []
    this.fly = []
    this.base = [0, 0]
    this.w.listeners.push((e, d) => {
      if (e !== 'load') {
        this.L = this.L.filter(q => q.d !== d)
        this.dirty = true
      }
    })
  }

  // What is drawn first along a line: { p, n: which way it faces, l: material, t, c: its tint, on: the door or loose
  // piece it belongs to, d: the room }
  find(e, v, max) {
    let best = null
    let t = max
    const O = this.R.O
    const rooms = new Set([...this.w.collidersNear(e), ...[...this.w.visible].map(id => this.w.rooms.get(id))])
    for (const d of rooms) {
      if (!d?.mesh) continue
      const h = touch(d, [e[0] - d.org[0], e[1] - d.org[1], e[2] - d.org[2]], v, t, true)
      if (h) {
        t = h[0]
        const g = d.mesh.geometry
        best = { t, n: h[1], l: h[2], d, g, i: g.index.array[h[3]], at: h[3] }
      }
    }
    const L = []
    for (const a of this.g.parts.live.values()) {
      if (a.m.visible) L.push([a.m, a.d, undefined, a.d.parts[a.i].r[0]])
    }
    for (const o of this.w.doors.values()) {
      if (o.mesh?.visible && o.kind !== 'pane') {
        L.push([o.mesh, this.w.rooms.get(o.ra?.id) || this.w.rooms.get(o.rb?.id)])
      }
    }
    for (const d of rooms) {
      if (d?.mesh?.visible) {
        for (const m of d.papers || []) L.push([m, d, M.PAPER])
        if (d.water?.visible && d.waterOn) L.push([d.water, d, M.WATER])
        for (const q of d.turns) {
          if (q.v !== 'glass') L.push([q.mesh, d])
        }
      }
    }
    const ray = new Ray(new Vec3(e[0] - O[0], e[1], e[2] - O[2]), new Vec3(...v), t)
    for (const [m, d, l, i0] of L) {
      m.updateMatrixWorld()
      const h = ray.hit(m)
      if (h && h.distance < t) {
        t = h.distance
        const n = h.normal.transformDirection(m.matrixWorld)
        best = { t, n: [n.x, n.y, n.z], l: l ?? Math.round(m.geometry.attributes.mat.array[h.corners[0] * 4]), d,
          g: m.geometry, i: h.corners[0], at: i0 === undefined ? undefined : i0 + h.index, on: l ? null : m,
          sheet: l === M.PAPER ? l : undefined }
      }
    }
    if (!best) return null
    if (dot(best.n, v) > 0) best.n = best.n.map(q => -q)
    best.p = at(e, v, t)
    const C = best.g.attributes.color.array
    best.c = [0, 1, 2].map(k => C[best.i * 4 + k] / 63.75)
    best.k = stuff(best.l)
    if (best.l === M.CERAMIC) best.k = REAL[best.of = this.real(best)]
    return best
  }

  // CERAMIC is only a look: what is it really? What the builder said (ship/made.js), or else moulded plastic
  real(h) {
    const L = h.d?.made
    if (L && h.at !== undefined) {
      for (let i = 0; i < L.length; i += 3) {
        if (h.at >= L[i] && h.at < L[i + 1]) return L[i + 2]
      }
    }
    return 'plastic'
  }

  // The sound of a blow or a bullet on something that has no ring to it
  dull(of, p, bar) {
    const A = this.g.audio
    if (of === 'card') {
      A.card(p, bar ? 1 : .7)
    } else {
      A.plastic(p, bar ? 1 : .8)
    }
  }

  // bar: a blow and no bullet. Hands back the kind of stuff
  arrive(e, v, h, bar) {
    // painted pipes are iron too
    const tube = h.d && !h.on && !h.sheet && h.k < 2 && this.g.steam.tube(h.d, h.p)
    const into = tube && !bar && this.g.steam.pierce(h.d, tube, h.p, h.n, v, this.g.arms.cur)
    if (tube) {
      h.k = IRON
      h.solid = 1
      if (bar) this.g.react.knock(h.d, tube, h.p)
    }
    const { k, p, n } = h
    const A = this.g.audio
    const d = this.w.rooms.get(this.w.cur?.id)
    const out = unit(at(n, at(v, n, -2 * dot(v, n)), .55))
    const q = at(p, n, .02)
    const P = this.g.parts
    const far = h.t > 14
    if (k === IRON) {
      this.sparks(q, out, bar ? 7 : 16, bar ? .6 : 1)
      if (!bar) this.dust(p, n, 1, k, .5)
    } else if (h.of === 'plastic') {
      this.dust(p, n, 1, k, .4)
      if (d) P.burst('pale', d, q, n, bar ? 1 : 3, .02)
    } else if (k === STONE) {
      this.dust(p, n, bar ? 2 : 4, k, bar ? .5 : 1)
      if (d) P.burst('pale', d, q, n, bar ? 2 : 5, .03)
    } else if (k === WOOD) {
      this.dust(p, n, bar ? 1 : 2, k, .6)
      if (d) P.burst('sliver', d, q, n, bar ? 3 : 7, .03)
    } else if (k === SOIL) {
      this.dust(p, n, 2, k, .7)
      if (d) P.burst('clod', d, q, n, bar ? 3 : 7, .04)
    } else if (k === SOFT) this.dust(p, n, 1, k, .5)
    if (!bar) {
      if (plain(h)) {
        this.dull(h.of, p)
      } else if (k === IRON) {
        A.ping(p)
      } else if (k === STONE) {
        A.noise(p, .55, .09, 1500, .6, 'bandpass', .7, .001, 500)
        A.noise(p, .16, .3, 3800, .7, 'highpass', .4, .05)
      } else if (k === WOOD) {
        A.noise(p, .6, .05, 900, .8, 'bandpass', .5, .001, 380)
        A.tone(p, .3, .08, 190, 90, 'triangle', .4, .001)
      } else if (k === GLASS) {
        A.clang(p, 4, .8)
      } else {
        A.thud(p)
      }
    }
    if (k === WET) {
      this.splash(p, bar ? 1.3 : 1)
      return k
    }
    if (k === GLASS || far && this.R.t.low > 1 || h.d?.room.type === 'tram') return k
    const s = plain(h) ? bar ? .06 : .028 : (bar ? BLOW : HOLE)[k]
    if (s) {
      this.mark(h,
        plain(h) && !bar ? SOFT : bar ? k === IRON ? 5 : 10 : h.tank && !h.tank.in || tube && !into && !bar ? 7 : k,
        Math.min(s * (tube && !into && !bar ? .6 : 1) * (.96 + luck.f() * .08), tube ? tube.r * .8 : 9), v)
    }
    return k
  }

  // Where a line that goes in at h comes out again: the nearest drawn face on the far side. null: nothing thin
  exit(h, v) {
    for (const Z of [.03, .07, .15, .3, .5, .72]) {
      const b = this.find(at(h.p, v, Z), v.map(q => -q), Z - .002)
      if (b && b.t < Z - .0015) {
        return { ...b, n: dot(b.n, v) < 0 ? b.n.map(q => -q) : b.n, thick: Z - b.t }
      }
    }
    return null
  }

  // out on the other side: the hole is bigger there and most of the dirt flies on with the bullet
  leave(h, x, v) {
    const { p, n, k } = x
    const P = this.g.parts
    const d = x.d
    if (k === WOOD) {
      this.dust(p, n, 2, k, .7)
      if (d) P.burst('sliver', d, at(p, n, .02), at(v, [0, .2, 0], 1), 7, .03)
    } else if (k === STONE) {
      this.dust(p, n, plain(x) ? 1 : 2, k, plain(x) ? .4 : .8)
      if (d) P.burst('pale', d, at(p, n, .02), v, 3, plain(x) ? .02 : .03)
    } else if (k === IRON) {
      this.sparks(at(p, n, .02), v, 5, .8)
    } else {
      this.dust(p, n, 1, k, .5)
    }
    if (k < 5) this.mark(x, plain(x) ? SOFT : k, (plain(x) ? .028 : HOLE[k] || .03) * 1.35, v)
  }

  // Water struck by something: a crown of drops, a jet out of the middle once the hole closes, rings that run out over
  // it. pow: 1 a bullet, .2 a case, 2 himself
  splash(p, pow = 1, quiet) {
    const F = this.fly
    const room = () => F.length < this.air.max
    const low = this.R.t.low
    const A = this.g.audio
    const C = [.62, .72, .76]
    const s = Math.sqrt(pow)
    const n = Math.round((low ? 9 : 18) * Math.min(1.4, s))
    this.ring(p, s)
    if (pow > .5) this.ring(p, s * .65, .26)
    for (let i = 0; i < n && room(); i++) {
      const a = i / n * 6.283 + luck.f() * .3
      const o = (.35 + luck.f() * .75) * s
      const u = (1.1 + luck.f() * 1.5) * s
      this.run([p[0] + Math.cos(a) * .03 * s, p[1] + .005, p[2] + Math.sin(a) * .03 * s], [Math.cos(a) * o, u,
        Math.sin(a) * o], u / 4.9, C, (.005 + luck.f() * .006) * s, .75)
    }
    if (pow > .5) {
      for (let i = 0; i < (low ? 3 : 6) && room(); i++) {
        const u = (2.6 + i * .28) * s
        this.run([p[0] + r() * .01, p[1], p[2] + r() * .01], [r() * .12, u, r() * .12], u / 4.9, C, .009 * s, .62)
      }
      this.mist(at(p, [0, 1, 0], .07), [0, .5, 0], [.72, .78, .8], .05 * s, .45, .13, .45)
    }
    // and the drops come down again
    if (quiet) return
    const v = Math.min(1, s)
    A.noise(p, .5 * v, .12 + .1 * s, 1100, .7, 'bandpass', .6, .002, 420)
    A.tone(p, .28 * v, .12, 420 / s, 170 / s, 'sine', .5, .002)
    if (pow > .5) {
      after(() => A.noise(p, .16 * v, .45, 2600, .8, 'bandpass', .5, .12, 3400), 330)
    }
  }

  // something ripe has burst: drops in its own colour, no light in them any more
  juice(p, v, c, pow) {
    const m = Math.max(...c, 1)
    const C = c.map(x => .08 + .5 * x / m)
    for (let i = 0, n = (this.R.t.low ? 8 : 16) * pow | 0; i < n && this.fly.length < this.air.max; i++) {
      this.run([p[0] + r() * .02, p[1] + r() * .02, p[2] + r() * .02], [v[0] * .9 + r() * 1.1, .5 + luck.f() * 1.5,
        v[2] * .9 + r() * 1.1], .4 + luck.f() * .4, C, .004 + luck.f() * .006, .8)
    }
    this.mist(p, [v[0] * .2, .15, v[2] * .2], C, .03 * pow, .5, .16, .25)
  }

  ring(p, s, wait = 0) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ k: 5, p: [p[0], p[1] + .004, p[2]], u: [0, 0, 0], t: -wait, T: 1.1 + .5 * s, id: luck.f(),
        s: .03 * s, g: .42 * s, c: [.75, .85, .88], a: .34 * Math.min(1, s) })
    }
  }

  // his own legs in it: rings with every step, spray when he runs, and a proper splash when he drops in
  wade(dt) {
    const P = this.g.pl
    const y = P.surf
    const deep = y === undefined ? 0 : y - P.p[1]
    if (deep > .04) {
      if (this.dry > .25 && (P.v[1] < -2 || this.dive > 2)) {
        this.splash([P.p[0], y, P.p[2]], Math.min(2.6, 1 + deep))
      }
      this.dry = 0
      const v = Math.hypot(P.v[0], P.v[2])
      if (v > .35 && (this.leg = (this.leg || 0) - dt * v) < 0) {
        this.leg = .62
        const f = P.swim ? .5 : .12
        const q = [P.p[0] + P.v[0] / v * f + r() * .12, y, P.p[2] + P.v[2] / v * f + r() * .12]
        v > 2.4 && !P.swim ? this.splash(q, .5, true) : this.ring(q, .8)
      }
    } else {
      this.dry = (this.dry || 0) + dt
    }
    this.dive = Math.max(0, -P.v[1])
  }

  // one thin wisp
  mist(p, u, c, s, T, a, g) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ k: 1, p: [...p], u, t: 0, T: T * (.7 + luck.f() * .6), id: luck.f(), s, g, c, a })
    }
  }

  flame(p, v, s, T) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ k: 4, p: [...p], u: v, t: 0, T, id: luck.f(), s, g: s * 1.6 })
    }
  }

  // a bit of something that runs out of a hole
  run(p, v, T, c, s, a) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ k: 3, p, u: v, t: 0, T, id: luck.f(), s, c, a })
    }
  }

  soot(h, s) {
    if (h && !h.on && h.k < 3) this.mark(h, 6, s, [0, 0, 0])
  }

  puff(p, n, c, m, s) {
    for (let i = 0; i < m && this.fly.length < this.air.max; i++) {
      this.fly.push({ k: 1, p: at(p, n, .04), u: n.map(q => q * (.2 + luck.f() * .5) * s + r() * .2), t: 0,
        T: 1.4 + luck.f() * 1.6, id: luck.f(), s: (.06 + luck.f() * .06) * s, g: .5 * s, c, a: .4 })
    }
  }

  // lies flat on what was hit, a little in front of it. Near an edge it would hang over: a bullet hole keeps its size
  // there and loses what lies round it (`cut`), anything else is drawn smaller
  mark(h, kind, s, v) {
    const { p, n } = h
    let u = Math.abs(n[1]) > .9 ? unit(cross(n, [luck.f() + .1, 0, r()])) : unit(cross([0, 1, 0], n))
    let w = cross(n, u)
    if (kind === 5 || kind === 10 || kind === 1 || kind === 0) {
      const a = kind === 5 || kind === 10 ? .5 + r() * .4 : luck.f() * 6.3
      const c = Math.cos(a)
      const q = Math.sin(a)
      ;[u, w] = [u.map((x, i) => x * c + w[i] * q), w.map((x, i) => x * c - u[i] * q)]
    }
    const flat = kind === 5 || kind === 10 ? .55 : 1
    let cut = 0
    if (h.d && !h.on && !h.sheet) {
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const m = kind === 8 || kind === 9 ? .3 : .7
        const o = at(at(at(p, u, s * a * m), w, s * b * m * flat), n, .03)
        const t = touch(h.d, o.map((x, i) => x - h.d.org[i]), n.map(x => -x), .06, true)
        if (!t || Math.abs(t[0] - .03) > .006) {
          s *= .5
          cut = +(kind < 5 || kind === 7)
          break
        }
      }
    }
    const q = { p, n, u: u.map(x => x * s), w: w.map(x => x * s * flat), kind, cut, id: luck.f(), c: h.c, d: h.d,
      on: h.on }
    if (h.on) {
      const m = h.on.matrixWorld.clone().invert()
      const O = this.R.O
      const V = new Vec3(p[0] - O[0], p[1], p[2] - O[2]).applyMatrix4(m)
      q.lp = V
      for (const k of ['n', 'u', 'w']) {
        q['l' + k] = new Vec3(...q[k]).applyMatrix4(new Mat4().extractRotation(m))
      }
    }
    q.t = this.T || 0
    if (this.L.length >= this.scars.max) {
      const i = this.L.findIndex(o => !this.seen(o))
      this.L.splice(Math.max(0, i), 1)
    }
    this.L.push(q)
    this.dirty = true
  }

  seen(q) { // could he be looking at this mark?
    if (q.d && !q.d.mesh.visible) return false
    const c = this.R.camera
    const O = this.R.O
    const e = c.matrixWorld.elements
    const v = [q.p[0] - O[0] - e[12], q.p[1] - e[13], q.p[2] - O[2] - e[14]]
    const l = Math.hypot(...v)
    return l < 1 || -(v[0] * e[8] + v[1] * e[9] + v[2] * e[10]) > l * .3
  }

  // white hot, thrown off the metal, cooling as they fall, and some of them bounce
  sparks(p, v, n, pow = 1) {
    for (let i = 0; i < n && this.fly.length < this.air.max; i++) {
      const s = (1.2 + luck.f() ** 2 * 7) * pow
      const d = unit([v[0] + r() * .75, v[1] + r() * .75 + .15, v[2] + r() * .75])
      this.fly.push({ k: 0, p: [...p], u: d.map(q => q * s), t: 0, T: .12 + luck.f() ** 2 * .75, id: luck.f(),
        s: .7 + luck.f() * .8, floor: undefined })
    }
  }

  dust(p, n, c, k, s) {
    for (let i = 0; i < c && this.fly.length < this.air.max; i++) {
      this.fly.push({ k: 1, p: at(p, n, .03 + i * .03 * s), u: n.map(q => q * (.15 + luck.f() * .7) * s + r() * .16),
        t: 0, T: (.6 + luck.f() * .9) * (.6 + s * .4), id: luck.f(), s: (.05 + luck.f() * .05) * s, g: .3 * s,
        c: DUST[k], a: k === SOFT ? .25 : k === IRON ? .16 : .42 })
    }
  }

  muzzle(p, d, s) {
    this.fly.push({ k: 2, p: at(p, d, .05 * s), u: [0, 0, 0], t: 0, T: .045, id: luck.f(), s: .13 * s }, { k: 2,
      p: at(p, d, .16 * s), u: [0, 0, 0], t: 0, T: .035, id: luck.f(), s: .085 * s })
    if (this.fly.length < this.air.max - 2) {
      this.fly.push({ k: 1, p: at(p, d, .06), u: at(d.map(v => v * .8), [0, .22, 0], 1), t: 0, T: .9 + luck.f() * .5,
        id: luck.f(), s: .02, g: .22, c: [.62, .62, .62], a: .13 })
    }
  }

  update(dt) {
    this.wade(dt)
    const O = this.R.O
    const F = this.fly
    const c = this.R.camera
    for (const a of F) {
      a.t += dt
      if (a.k === 3) {
        a.u[1] -= 9.8 * dt
        a.p = at(a.p, a.u, dt)
      } else if (a.k === 0) {
        a.u[1] -= 9.8 * dt
        const f = Math.exp(-dt * 1.6)
        a.u = a.u.map(v => v * f)
        a.p = at(a.p, a.u, dt)
        if (a.floor === undefined) {
          const [t] = this.w.ray(a.p, [0, -1, 0], 5)
          a.floor = t < 4.9 ? a.p[1] - t : -1e9
        }
        if (a.p[1] < a.floor + .004) {
          a.p[1] = a.floor + .004
          a.u = [a.u[0] * .6, Math.abs(a.u[1]) * .35, a.u[2] * .6]
        }
      } else if (a.k === 1) {
        const f = Math.exp(-dt * 3.2)
        a.u = a.u.map(v => v * f)
        a.u[1] += (a.c === DUST[1] ? -.05 : .06) * dt
        a.p = at(a.p, a.u, dt)
      } else if (a.t > 0) {
        a.p = at(a.p, a.u, dt)
        if (a.g) a.s += a.g * dt
      }
    }
    if (F.length) this.fly = F.filter(a => a.t < a.T)
    const n = this.fly.length
    if (n || this.air.mesh.visible) {
      const X = new Vec3(1, 0, 0).applyQuaternion(c.quaternion).toArray()
      const Y = new Vec3(0, 1, 0).applyQuaternion(c.quaternion).toArray()
      const e = [c.position.x, c.position.y, c.position.z]
      this.fly.slice(0, this.air.max).forEach((a, i) => {
        const p = [a.p[0] - O[0], a.p[1], a.p[2] - O[2]]
        const k = Math.max(0, a.t / a.T)
        if (a.k === 5) {
          this.air.put(i, p, [a.s, 0, 0], [0, 0, a.s], [0, 1, 0], [5, a.id, a.t > 0 ? a.a * (1 - k) ** 1.3 : 0, k], a.c)
        } else if (a.k === 0) {
          const V = unit(a.u)
          const to = at(e, p, -1)
          const D = Math.hypot(...to)
          const L = Math.max(.004, Math.min(.16, Math.hypot(...a.u) * .016))
          const W = unit(cross(V, to))
          const h = (1 - k) ** 1.3
          const w = Math.max(.0013, D * (this.R.t.low > 1 ? .004 : this.R.t.low ? .0024 : .0017)) * a.s
          this.air.put(i, at(p, V, -L), V.map(v => v * L), W.map(v => v * w), Y, [0, a.id, 1, 0], [24 * h + .9,
            15 * h ** 1.6 + .12, 8 * h ** 3])
        } else if (a.k === 3) {
          const V = unit(a.u)
          const to = at(e, p, -1)
          const D = Math.hypot(...to)
          const L = Math.max(.03, Math.hypot(...a.u) * .03)
          const W = unit(cross(V, to))
          const w = Math.max(a.s, D * .0022)
          this.air.put(i, p, V.map(v => v * L), W.map(v => v * w), Y, [1, a.id, a.a, 0], a.c)
        } else {
          const s = a.k === 1 ? a.s + a.g * (1 - Math.exp(-a.t * 2.6)) : a.s * (.8 + .4 * k)
          const t = a.id * 6.3
          const C = Math.cos(t) * s
          const S = Math.sin(t) * s
          this.air.put(i, p, X.map((v, j) => v * C + Y[j] * S), Y.map((v, j) => v * C - X[j] * S), Y, [a.k, a.id,
            a.k === 1 ? a.a * Math.min(1, a.t * 14) * (1 - k) ** 1.4 : a.k === 4 ? (1 - k) ** .7 : 1, k],
            a.c || [1, 1, 1])
        }
      })
      this.air.done(Math.min(n, this.air.max))
    }
    // never before his eyes. Holes in glass are not in here, those stay (owner)
    this.T = (this.T || 0) + dt
    if ((this.old = (this.old || 0) + dt) > 3) {
      this.old = 0
      const n = this.L.length
      this.L = this.L.filter(q => this.T - q.t < KEEP || this.seen(q))
      if (this.L.length < n) this.dirty = true
    }
    let turn = false
    if (!this.L.length && this.scars.mesh.visible) this.dirty = true
    for (const q of this.L) {
      if (q.on) {
        const m = q.on.matrixWorld.elements
        const s = m[12] * 7 + m[13] * 3 + m[14] + m[0] * 5 + m[8] + (q.on.visible ? 50 : 0) + O[0] + O[2]
        if (s !== q.sum) {
          q.sum = s
          turn = true
        }
      }
    }
    if (this.dirty || turn) {
      this.dirty = false
      this.base = [O[0], O[2]]
      let n = 0
      const q3 = (v, m) => v.clone().transformDirection(m).multiplyScalar(v.length()).toArray()
      for (const q of this.L) {
        let { p, n: N, u, w } = q
        p = [p[0] - O[0], p[1], p[2] - O[2]]
        if (q.on) {
          if (!q.on.visible || !q.on.parent) continue
          const m = q.on.matrixWorld
          p = q.lp.clone().applyMatrix4(m).toArray()
          N = q3(q.ln, m)
          u = q3(q.lu, m)
          w = q3(q.lw, m)
        }
        this.scars.put(n++, at(p, N, .0016), u, w, N, [q.kind, q.id, 1, q.cut], q.c)
      }
      this.scars.done(n)
    }
    this.scars.mesh.position.set(this.base[0] - O[0], 0, this.base[1] - O[2])
  }
}
