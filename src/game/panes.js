// The glass in the windows between a corridor and a room. A window has two panes, left and right of the post, and each
// is whole (0), cracked (1), broken with teeth left in the frame (2) or knocked
// clean (3). How it was found follows from its place and from the state of the two rooms; what he did to it is in
// save.glass[key][half] = [state, x, y, wiped, wiped ...]. Everything here is
// measured in the frame of the window: x along the wall, y up from the deck, z through it.
import { Mesh } from '../lib/things.js'
import { glassMat } from '../render/glass.js'
import { conditionOf, wetRoom } from '../ship/plan.js'
import { panesOf } from '../ship/layout.js'
import { toGeometry } from '../render/shape.js'
import { diceFor, chanceOf, numberOf } from '../lib/chance.js'

const Y0 = .95
const Y1 = 2.25
const X0 = .018
const X1 = 1.21
const WALL = { kept: 0, worn: 1, green: 2, foul: 3 }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
// by condition: how dirty, how often cracked, how often gone
const FILM = [[.02, .1], [.15, .45], [.35, .7], [.55, .95]]
const CRACK = [0, .07, .12, .2]
const GONE = [0, .06, .12, .26]
const deep = r => r?.type === 'corridor' ? r.main ? .42 : .6 : .2

class Sheet {
  constructor() {
    this.p = []
    this.n = []
    this.u = []
    this.i = []
  }

  poly(P, n, U) {
    const k = this.p.length / 3
    P.forEach((p, j) => {
      this.p.push(...p)
      this.n.push(n[0] * 127, n[1] * 127, n[2] * 127, 0)
      this.u.push(...U[j])
    })
    for (let j = 2; j < P.length; j++) this.i.push(k, k + j - 1, k + j)
  }

  // a broken edge, or a crack: light catches in it
  line(a, b, w, k, f, n) {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const l = Math.hypot(dx, dy) || 1
    const x = -dy / l * w / 2
    const y = dx / l * w / 2
    this.poly([f([a[0] - x, a[1] - y]), f([b[0] - x, b[1] - y]), f([b[0] + x, b[1] + y]), f([a[0] + x, a[1] + y])], n,
      Array(4).fill([0, 2 + k]))
  }

  done() {
    const n = this.p.length / 3
    return toGeometry({ pos: new Float32Array(this.p), nor: new Int8Array(this.n), uv: new Float32Array(this.u),
      col: new Uint8Array(n * 4).fill(255), mat: new Uint8Array(n * 4), idx: new Uint32Array(this.i), rare: [] })
  }
}

export class Panes {
  constructor(game) {
    this.g = game
    this.w = game.w
    this.R = game.R
    this.t = 0
    this.due = []
    this.w.gaps = new Map()
    this.w.listeners.push((e, d) => {
      if (e === 'load') this.load(d)
    })
  }

  // ---- how it stands
  worst(o) {
    return Math.max(...[o.ra, o.rb].map(r => r ? WALL[conditionOf(r)] ?? 1 : 0))
  }

  // before anybody touched it. A room that was sealed has all its glass, or it would not have been sealed
  first(o, h) {
    const s = numberOf('pane', ...o.key.match(/-?\d+/g).map(Number), o.ax === 'x' ? 1 : 2)
    const c = this.worst(o)
    const f = chanceOf('hole', s, h)
    const x = (X0 + .2 + chanceOf('hole across', s, h) * .8) * (h ? 1 : -1)
    const y = Y0 + .25 + chanceOf('hole up', s, h) * .8
    return [
      o.ra?.sealed || o.rb?.sealed
        ? 0
        : f < GONE[c]
        ? chanceOf('hole kind', s, h) < .25 ? 3 : 2
        : f < GONE[c] + CRACK[c]
        ? 1
        : 0,
      x,
      y
    ]
  }

  of(o, h) {
    return this.g.save.glass?.[o.key]?.[h] || (o.was ||= [0, 1].map(k => this.first(o, k)))[h]
  }

  set(o, h, v) {
    const S = this.g.save.glass ||= {}
    ;(S[o.key] ||= [0, 0])[h] = v
    const k = Object.keys(S)
    if (k.length > 200) delete S[k[0]]
    this.apply(o)
    this.draw(o)
  }

  load(d) {
    for (const k of panesOf(d.room)) {
      const o = this.w.doors.get(k.key)
      if (!o) continue
      this.apply(o)
      if (!o.mesh) {
        this.w.soon(d, () => {
          if (this.w.doors.get(o.key) === o && !o.mesh) this.draw(o)
        })
      }
    }
  }

  apply(o) { // what is gone stops nothing: not a shot, not a sound
    for (const h of [0, 1]) this.solid(o, h, this.of(o, h)[0] < 2)
    o.out = this.of(o, 0)[0] > 1 || this.of(o, 1)[0] > 1
    if (o.out) {
      for (const r of [o.ra, o.rb]) {
        const d = r && this.w.rooms.get(r.id)
        for (const q of d?.panes || []) {
          if (q.key === o.key && q.blind) {
            const ix = d.mesh.geometry.index
            ix.array.fill(0, ...q.blind)
            ix.touch()
            q.blind = null
          }
        }
      }
    } /* the blind came down with it */
    if (!o.ra || !o.rb) return
    for (const [a, b] of [[o.ra, o.rb], [o.rb, o.ra]]) {
      const L = this.w.gaps.get(a.id) || []
      if (o.out && !L.includes(b)) this.w.gaps.set(a.id, [...L, b])
    }
  }

  solid(o, h, on) { // the boxes that stand for the glass, one in each of the two rooms
    for (const r of [o.ra, o.rb]) {
      const d = r && this.w.rooms.get(r.id)
      if (!d?.panes) continue
      for (const q of d.panes) {
        if (q.key === o.key) {
          for (const i of q.at) {
            const C = d.colliders
            const K = q.keep ||= {}
            const b = K[i] ||= C.slice(i, i + 6)
            const c = this.into(o, [(b[0] + b[3]) / 2 + d.org[0], d.org[1], (b[2] + b[5]) / 2 + d.org[2]])
            if (c[0] > 0 === !!h) on ? C.set(b, i) : C.fill(-99, i, i + 6)
          }
        }
      }
      if (d.around) d.around.of = null
    }
  }

  into(o, p) {
    const x = p[0] - o.p[0]
    const z = p[2] - o.p[2]
    return o.ax === 'x' ? [-z, p[1] - o.p[1], x] : [x, p[1] - o.p[1], z]
  }

  from(o, q) {
    return o.ax === 'x' ? [o.p[0] + q[2], o.p[1] + q[1], o.p[2] - q[0]] : [o.p[0] + q[0], o.p[1] + q[1], o.p[2] + q[2]]
  }

  // ---- its shape
  draw(o) {
    const G = new Sheet()
    const c = this.worst(o)
    const s = numberOf('film much', ...o.key.match(/-?\d+/g).map(Number), 388)
    const film = FILM[c][0] + chanceOf('film', s) * (FILM[c][1] - FILM[c][0])
    const low = this.R.t.low
    for (const h of [0, 1]) {
      this.half(G, o, h, film, c === 2 || c === 3 && chanceOf('film full height', s) < .4 ? 4 : 2, low,
        diceFor('film edge', s, h))
    }
    if (o.mesh && !G.i.length) {
      o.mesh.geometry.dispose()
      o.mesh.removeFromParent()
      o.mesh = undefined
    } /* both halves knocked clean: nothing left to draw. A shape without corners stopped every picture (builds 266 to 291) */
    if (!G.i.length) return
    if (o.mesh) {
      o.mesh.geometry.dispose()
      o.mesh.geometry = G.done()
      return
    }
    const m = o.mesh = new Mesh(G.done(), glassMat(this.R))
    m.shadowless = true
    m.renderOrder = 6
    m.visible = false
    if (o.ax === 'x') m.rotation.y = Math.PI / 2
    this.w.group.add(m)
    this.w.place(o)
  }

  half(G, o, h, film, tint, low, r) {
    const [st, cx, cy, ...W] = this.of(o, h)
    const a = h ? X0 : -X1
    const b = h ? X1 : -X0
    const N = [0, 0, 1]
    const F = p => [p[0], p[1], 0]
    const w = low > 1 ? .007 : low ? .0036 : .0022
    // whole: a net of squares, each corner as dirty as its place, thickest at the rim. Where a sleeve went over it, one
    // can see through
    if (st < 2) {
      // most of all in the corners, where no cloth gets
      const nx = 10
      const ny = 11
      const xs = Array.from({ length: nx + 1 }, (_, i) => a + (b - a) * (i / nx))
      const ys = Array.from({ length: ny + 1 }, (_, i) => Y0 + (Y1 - Y0) * (i / ny))
      const at = (i, j) => {
        const x = xs[i]
        const y = ys[j]
        const e = Math.min(x - a, b - x, y - Y0, Y1 - y)
        const c = clamp(1 - Math.hypot(Math.min(x - a, b - x), Math.min(y - Y0, Y1 - y) * .8) / .42, 0, 1)
        let k = film * (.7 + .3 * chanceOf('film on the pane', i, j, h)) * (1.15 - .3 * (y - Y0)) * (.82 + .6 * c * c)
        for (let q = 0; q < W.length; q += 2) {
          k *= clamp((Math.hypot((x - W[q]) * .8, y - W[q + 1]) - .1) / .17, .06, 1)
        }
        return [tint + clamp(k, 0, .98), Math.min(1, e / .3)]
      }
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          G.poly([F([xs[i], ys[j]]), F([xs[i + 1], ys[j]]), F([xs[i + 1], ys[j + 1]]), F([xs[i], ys[j + 1]])], N, [
            at(i, j),
            at(i + 1, j),
            at(i + 1, j + 1),
            at(i, j + 1)
          ])
        }
      }
    }
    if (st === 3 || !st) return
    const n = 11
    const A = Array.from({ length: n }, (_, i) => (i + r.r(.1, .9)) / n * 2 * Math.PI)
    const rim = t => {
      const x = Math.cos(t)
      const y = Math.sin(t)
      return Math.min(x > 0 ? (b - cx) / x : (a - cx) / x, y > 0 ? (Y1 - cy) / y : (Y0 - cy) / y)
    }
    const P = (t, k) => [cx + Math.cos(t) * k, cy + Math.sin(t) * k]
    // cracks run out from the blow, bend a little on the way, and a few cross over from one to the next
    if (st === 1) {
      const bend = A.map(t => t + r.r(-.12, .12))
      const C = Array.from({ length: 9 }, (_, i) => P(i / 9 * 2 * Math.PI, r.r(.012, .03)))
      if (Math.round(Math.abs(cx) * 1000) % 10 !== 1) {
        C.forEach((c, i) => G.line(c, C[(i + 1) % 9], w * 1.6, .95, F, N))
      }
      A.forEach((t, i) => {
        const R = rim(t)
        const m = P(bend[i], rim(bend[i]) * .5)
        G.line(P(t, .01), m, w * 1.3, .85, F, N)
        if (r.chance(.8)) G.line(m, P(t, R), w, .6, F, N)
        for (const k of [.16, .42]) {
          if (r.chance(.7)) {
            const u = A[(i + 1) % n]
            const q = (t, j) => {
              const L = rim(t) * k
              return k < .3 ? P(t * .7 + bend[j] * .3, L) : P(t * .16 + bend[j] * .84, L)
            }
            G.line(q(t, i), q(u, (i + 1) % n), w * .9, .6, F, N)
          }
        }
      })
      return
    }
    // teeth in the frame: their foot on the rim, corners filled, their points towards where the blow fell
    const e = k => [tint + film * .7, k]
    const M = [[a, Y0], [b, Y0], [b, Y1], [a, Y1]].map(p => [Math.atan2(p[1] - cy, p[0] - cx), p])
    A.sort((x, y) => x - y)
    for (let i = 0; i < n; i++) {
      const t = A[i]
      const u = A[(i + 1) % n] + (i === n - 1 ? 2 * Math.PI : 0)
      if (r.chance(.12)) continue
      const m = t + (u - t) * r.r(.25, .75)
      const tip = P(m, Math.max(.05, rim(m) - r.r(.06, .13) - r.f() ** 2 * .42))
      const K = M.map(([x, p]) => [x < t ? x + 2 * Math.PI : x, p]).filter(([x]) => x > t && x < u).sort((x, y) =>
        x[0] - y[0]
      ).map(q => q[1])
      const L = [P(t, rim(t)), ...K, P(u, rim(u))]
      G.poly([tip, ...L].map(F), N, [e(.9), ...L.map(() => e(.2))])
      G.line(L[0], tip, w * 1.4, .9, F, N)
      G.line(tip, L[L.length - 1], w * 1.4, .9, F, N)
    }
    if (o.fall) return // still on its way down
    for (const sg of [1, -1]) {
      const R = this.side(o, sg)
      const T = deep(R)
      const wet = wetRoom(R)
      for (let i = low ? 12 : 20; i--;) {
        const sill = i % 5 === 0
        const x = r.r(a - .05, b + .05)
        const z = sg * (sill ? r.r(.03, T) : T + .06 + r.f() ** 1.7 * 1.1)
        const y = sill ? Y0 + .012 : .024
        const k = r.r(.018, .06) * (sill ? .7 : 1)
        const t = r.r(0, 6.3)
        const Q = [0, 2.1 + r.r(-.5, .5), 4.2 + r.r(-.5, .5)].map(v => {
          const l = k * r.r(.5, 1.2)
          return [x + Math.cos(t + v) * l, z + Math.sin(t + v) * l]
        })
        const f = p => [p[0], y, p[1]]
        if (wet && !sill) continue
        G.poly(Q.map(f), [0, 1, 0], Q.map(() => [0, 2.22]))
        if (low < 2) {
          for (let j = 0; j < 3; j++) G.line(Q[j], Q[(j + 1) % 3], .0035, .7, f, [0, 1, 0])
        }
      }
    }
  }

  // the room on the +z side of the window, or on the other
  side(o, s) {
    const x = o.ax === 'x' ? 0 : 2
    const mid = r => (x ? r.cz + r.d / 2 : r.cx + r.w / 2) * 4
    return mid(o.ra) - o.p[x] > 0 === s > 0 ? o.ra : o.rb
  }

  // ---- what he does to it
  meets(e, d, max, wall) { // the first whole pane on a line, if it is the glass that stopped it
    let best = null
    for (const o of this.w.doors.values()) {
      if (o.kind !== 'pane' || !o.ra || !o.rb) continue
      const a = this.into(o, e)
      const b = this.into(o, [e[0] + d[0], e[1] + d[1], e[2] + d[2]])
      const v = b.map((q, i) => q - a[i])
      const t = -a[2] / (v[2] || 1e-9)
      if (t < 0 || t > max || best && t > best.t || wall !== undefined && Math.abs(t - wall) * Math.abs(v[2]) > .68) {
        continue
      }
      const x = a[0] + v[0] * t
      const y = a[1] + v[1] * t
      const h = x > 0 ? 1 : 0
      if (Math.abs(x) < X0 + .01 || Math.abs(x) > X1 || y < Y0 || y > Y1 || this.of(o, h)[0] > 2) {
        continue
      }
      best = { o, h, t, x, y }
    }
    return best
  }

  // a blow with the bar: the first cracks it, the next one takes it out, and one more clears the teeth out of the frame
  blow(k, v) {
    const { o, h } = k
    const q = this.of(o, h)
    const g = this.g
    const A = g.audio
    const p = this.from(o, [k.x, k.y, 0])
    if (q[0] === 0) {
      this.set(o, h, [1, +(+k.x.toFixed(2) + (k.x < 0 ? -.001 : .001)).toFixed(3), +k.y.toFixed(2),
        ...q.slice(3)]) /* the odd thousandth says: a blow, not a bullet */
      A.clang(p, 3.1, .6)
      A.noise(p, .4, .09, 4200, .7, 'highpass', .5, .001)
      this.flakes(p, v, 4)
      return { loud: 14 }
    }
    if (q[0] === 2) {
      this.clean(o, h, v, p)
      return { loud: 9 }
    }
    this.shatter(o, h, v)
    return { loud: 20 }
  }

  // the teeth out of the frame
  clean(o, h, v, p) {
    const q = this.of(o, h)
    this.set(o, h, [3, q[1], q[2]])
    this.g.audio.smash(p, false)
    this.flakes(this.from(o, [h ? .6 : -.6, Y0 + .1, 0]), v, 14, 1)
  }

  shatter(o, h, v) {
    const g = this.g
    const q = this.of(o, h)
    const p = this.from(o, [q[1], q[2], 0])
    o.fall = 1
    this.set(o, h, [2, q[1], q[2]])
    this.due.push([this.t + .55, () => {
      o.fall = 0
      if (this.w.doors.get(o.key) === o) this.draw(o)
    }])
    g.audio.shatter(p)
    for (const y of [1.2, 1.6, 2]) {
      for (const x of [.35, .85]) this.flakes(this.from(o, [h ? x : -x, y, 0]), v, 7, .5)
    }
    g.uproar = Math.max(g.uproar || 0, .8)
    g.shake = Math.max(g.shake, .12)
    g.tally('panes')
    if (!g.save.felt.pane) {
      g.save.felt.pane = 1
      g.ui.say('It holds, and holds, and then it is all over the floor. Everything on this deck knows where you are.',
        7)
    }
  }

  flakes(p, v, n, s = .1) {
    const d = this.w.rooms.get(this.w.cur?.id)
    if (d) this.g.parts.burst('glass', d, p, v, n, s)
  }

  // a bullet goes through: the first leaves a hole and cracks, the second takes the pane out, and one more the teeth
  // that are left (owner). Hands back how to put up again what still stands
  shot(e, d) {
    const lids = this.g.shards.aside()
    const up = []
    {
      const k = this.meets(e, d, this.w.ray(e, d, 40)[0])
      if (k && this.of(k.o, k.h)[0] === 2 && !k.o.fall) {
        this.clean(k.o, k.h, d, this.from(k.o, [k.x, k.y, 0]))
      }
    }
    for (let i = 0; i < 4; i++) {
      const [wall] = this.w.ray(e, d, 40)
      const k = this.meets(e, d, 40, wall)
      if (!k) break
      const q = this.of(k.o, k.h)
      if (q[0] > 1) break
      if (q[0]) {
        this.shatter(k.o, k.h, d)
      } else {
        this.set(k.o, k.h, [1, +k.x.toFixed(2), +k.y.toFixed(2), ...q.slice(3)])
        const p = this.from(k.o, [k.x, k.y, 0])
        this.g.audio.smash(p, false)
        this.flakes(p, d, 5)
        this.solid(k.o, k.h, false)
        up.push(k)
      }
    }
    return () => {
      lids()
      for (const k of up) this.solid(k.o, k.h, true)
    }
  }

  strike(e, d, max, wall) {
    const k = this.meets(e, d, max, wall)
    return k && this.blow(k, d)
  }

  // ---- climbing through, and wiping it with a sleeve
  see(see, e, d) {
    const P = this.g.pl.p
    for (const o of this.w.doors.values()) {
      if (o.kind !== 'pane' || !o.ra || !o.rb || Math.abs(o.p[1] - P[1]) > 1.5 ||
        Math.hypot(o.p[0] - P[0], o.p[2] - P[2]) > 3)
      {
        continue
      }
      for (const h of [0, 1]) {
        const q = this.of(o, h)
        const a = this.into(o, P)
        if (q[0] > 1) {
          see(this.from(o, [h ? .6 : -.6, 1.4, 0]), 1.9, .55, () => this.way(o, h))
        } else {
          const c = this.into(o, e)
          const b = this.into(o, e.map((v, i) => v + d[i]))
          const t = -c[2] / (b[2] - c[2] || 1e-9)
          const x = c[0] + (b[0] - c[0]) * t
          const y = c[1] + (b[1] - c[1]) * t
          if (t < 0 || t > 1.35 || y < Y0 + .1 || y > Y1 - .1 || Math.abs(x) > X1 - .1 || x > 0 !== !!h ||
            q.length > 12 || q.slice(3).some((v, i, L) => i % 2 === 0 && Math.hypot(v - x, L[i + 1] - y) < .22) ||
            !this.dull(o))
          {
            continue
          }
          see(this.from(o, [x, y, 0]), 1.5, .3, () => ({ label: 'Wipe the glass', f: () => this.wipe(o, h, x, y) }))
        }
      }
    }
  }

  dull(o) {
    const c = this.worst(o)
    const s = numberOf('film much', ...o.key.match(/-?\d+/g).map(Number), 388)
    return FILM[c][0] + chanceOf('film', s) * (FILM[c][1] - FILM[c][0]) > .4
  }

  wipe(o, h, x, y) {
    const g = this.g
    const q = this.of(o, h)
    this.set(o, h, [...q, +x.toFixed(2), +y.toFixed(2)])
    g.audio.noise(this.from(o, [x, y, 0]), .1, .45, 1500, 2.2, 'bandpass', .1, .1, 900)
    if (!g.save.felt.wipe) {
      g.save.felt.wipe = 1
      g.ui.say('Your sleeve comes away black. There is a room behind it.', 5)
    }
  }

  way(o, h) {
    const g = this.g
    const teeth = this.of(o, h)[0] === 2
    return { label: 'Climb through', sub: teeth ? 'Glass in the frame. It will cut' : '', f: () => {
      const pl = g.pl
      const a = this.into(o, pl.p)
      const s = a[2] > 0 ? -1 : 1
      const R = this.side(o, s)
      const T = deep(R)
      if (pl.climb || pl.swim || !this.w.rooms.has(R.id)) return
      for (const far of [.36, .6]) {
        for (const x of [.6, .4, .85]) {
          const b = this.from(o, [h ? x : -x, 0, s * (T + far)])
          b[1] += .02
          if (this.w.solid(b, .25, b[1] + .1, b[1] + 1.6, [], R).length) continue
          pl.climb = { t: 0, a: [...pl.p], b, m: this.from(o, [h ? .6 : -.6, 0, 0]), sill: o.p[1] + Y0 + .04,
            e: pl.p[1] + pl.h }
          g.audio.noise(b, .12, .5, 500, .7, 'lowpass', .1, .1)
          if (teeth) {
            this.due.push([this.t + .6, () => {
              g.hurt(5, pl.p)
              g.audio.smash(this.from(o, [a[0], Y0, 0]), false)
            }])
          }
          g.tally('climbed')
          return
        }
      }
      g.ui.say('Something stands right behind it. No way through here.', 4)
    } }
  }

  // glass under his feet
  near(p) {
    let n = 0
    for (const o of this.w.doors.values()) {
      if (o.kind === 'pane' && o.out && Math.abs(o.p[1] - p[1]) < 1) {
        const a = this.into(o, p)
        for (const h of [0, 1]) {
          if (this.of(o, h)[0] > 1 && Math.abs(a[0] - (h ? .6 : -.6)) < .75 && Math.abs(a[2]) < 1.6) {
            n = 1
          }
        }
      }
    }
    return n
  }

  update(dt) {
    this.t += dt
    if (this.due.length) {
      const L = this.due.filter(q => q[0] <= this.t)
      if (L.length) {
        this.due = this.due.filter(q => q[0] > this.t)
        for (const q of L) q[1]()
      }
    }
  }
}
