// The tram ride. The car stands still in the ship and everything outside goes past it: he is moved to the stop he is
// going to as soon as the door has closed, and
// from then on only the tunnel (src/ship/tram.js) and two passing lamps follow the line. It is one straight line with
// all stops on it (line() in sections.js).
import { Vec3 } from '../lib/maths.js'
import { Mesh, Group } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { Geo } from '../ship/geo.js'
import { CELL, secX, secZ } from '../ship/core.js'
import { doorsOf } from '../ship/layout.js'
import { sectionName } from '../ship/plan.js'
import { line } from '../ship/sections.js'
import { tube, rail, hatch, stopGate, lampsAlong, PANES } from '../ship/tram.js'
import { toGeometry } from '../render/shape.js'
import { cap } from './dev.js'
import { Dice, numberOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('tram')

const GLASS = `
  fn pane(p: vec3f, cam: vec3f, n: vec3f, u: vec2f, on: f32) -> vec4f {
    let V = normalize(p - cam);
    let c = abs(dot(V, n));
    let fr = .04 + .96 * pow(1. - c, 5.);
    let R = reflect(V, n);
    var l = 0.;
    if (R.y > .02) {
      let h = p + R * ((2.54 - p.y) / R.y);
      l = smoothstep(.07, .025, abs(abs(h.z - 2.54) - .57)) * step(2.62, h.x) * step(h.x, 17.38);
    }
    let q = p.xy + p.zy;
    let s = fract(sin(dot(floor(q * vec2f(260., 90.)), vec2f(12.99, 78.2))) * 43758.5);
    let e = min(min(u.x, 1. - u.x) * 6., min(u.y * 3., (1. - u.y) * 9.));
    let grime = smoothstep(1., 0., e) * (.42 + .05 * s) + .01 * s;
    let run = smoothstep(.93, 1., fract(sin(floor(q.x * 34.) * 12.99) * 43758.5)) * .1 * u.y;
    let a = clamp(fr * .55 + grime * .4 + run, 0., .9);
    return vec4f(vec3f(.92, 1., .97) * l * fr * 1.6 * on + vec3f(.05, .05, .042) * (grime + run) * (.15 + on), a);
  }
`

const LINES = ['A voice, warm and slightly worn: "Please hold on. The car leans here. It always has."',
  '"This tram stops at every station. If it does not stop, it is not a station."',
  '"This seat may be needed by somebody more tired than you."',
  '"The line is one hundred and eleven years older than its conductor. Both are in good health."',
  '"Passengers are reminded that waving is free."',
  'The voice begins to say something, and only breathes. Then: "Thank you."',
  '"If you have left something on a tram, it is still there."', '"We are running on time." It does not say whose.',
  '"There is no smoking, and no hurry."']

export class Trams {
  constructor(game) {
    this.g = game
    this.on = null
    this.items = []
    this.live = 0
    this.lit = 1
  }

  make(f) {
    const g = new Geo(new Dice(f.length + 71))
    g.solid = false
    g.low = this.g.R.t.low
    g.place({ rust: 1, grow: .8, grime: .75 })
    f(g, g.rng)
    return toGeometry(g.finish())
  }

  // once, the first time a car comes near: the whole tunnel, a piece round every stop and a plain one between two
  build() {
    this.group = new Group()
    this.g.R.scene.add(this.group)
    this.geo = {}
    this.items = []
    this.lamps = []
    const S = line()
    const at = q => q.car.cx * CELL
    const put = (key, x, f, more) => {
      const m = this.mesh(key, f)
      this.items.push({ m, x, ...more })
    }
    S.forEach((q, i) => {
      const x = at(q)
      const next = S[i + 1] && at(S[i + 1])
      const name = nameOf(q.station)
      put('dock', x, (g, r) => {
        tube(g, r)
        rail(g, -10, 30)
      })
      put('gate' + i, x, g => stopGate(g, name), { gate: 1 })
      this.lamps.push(...lampsAlong(-10, 30).map(l => [l[0] + x, l[1], l[2]]))
      if (next) {
        const L = next - x - 40
        if (L > 0) {
          put('link' + L, x + 30, (g, r) => {
            tube(g, r, 0, L, false)
            rail(g, 0, L)
          })
          this.lamps.push(...lampsAlong(0, L).map(l => [l[0] + x + 30, l[1], l[2]]))
        }
      }
    })
    put('hatch', at(S[0]) - 10, hatch)
    put('hatch', at(S.at(-1)) + 30, hatch)
    const m = this.g.R.material({
      name: 'tram window',
      attributes: { position: 'float32x3', normal: 'float32x3', uv: 'float32x2' },
      sees: 'back first',
      blend: 'over',
      code: [GLASS],
      gives: { at: 'vec3f', nrm: 'vec3f', uv: 'vec2f' },
      corner: 'o.at = v.position; o.nrm = v.normal; o.uv = v.uv;',
      dot: 'return pane(o.at, eye.at.xyz - me.world[3].xyz, o.nrm, o.uv, me.number.x);'
    })
    const P = []
    const N = []
    const U = []
    const I = []
    for (const [c, w, h, x] of PANES) {
      const b = P.length / 3
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        P.push(c[0] + (x ? 0 : s * w / 2), c[1] + t * h / 2, c[2] + (x ? s * w / 2 : 0))
        N.push(x, 0, 1 - x)
        U.push((s + 1) / 2, (t + 1) / 2)
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3)
    }
    const list = (a, k) => new Attribute(new Float32Array(a), k)
    this.glass = new Mesh(new Geometry({ position: list(P, 3), normal: list(N, 3), uv: list(U, 2) }, I), m)
    this.glass.renderOrder = 9
    this.group.add(this.glass)
  }

  mesh(k, f) {
    const m = new Mesh(this.geo[k] ||= this.make(f), this.g.R.mat)
    m.rest = [numberOf('carriage', this.group.children.length) % 97, 60, 100]
    this.group.add(m)
    return m
  }

  start(from, to, name) { // from, to: the rooms the car stands in
    const w = this.g.w
    const dx = (to.cx - from.cx) * CELL
    const L = Math.abs(dx)
    const key = r => doorsOf(r)[0].key
    this.on = { from, to, name, L, dir: Math.sign(dx), s: 0, v: 0, t: 0, V: 14.5, said: 0, clack: 0, hum: 0,
      lines: new Dice(luck.f() * 1e9).shuffle([...LINES]) }
    const o = w.doors.get(key(from))
    if (o && o.target > .5) {
      w.toggle(o)
      this.g.audio.door(o.p)
    }
    delete this.g.save.doors[key(from)]
    this.g.save.doors[key(to)] = 0
    w.hold = to.id
  }

  hurry() {
    const o = this.on
    if (o && !o.skip && o.go) {
      o.skip = 1
      this.g.fadeTo = 1
      this.g.ui.say('You close your eyes. The rails sing.', 3)
    }
  }

  get busy() {
    return !!this.on
  }

  // before the picture is drawn: the shift between where the car stands and where it is on the line
  update(dt) {
    const g = this.g
    const w = g.w
    const R = g.R
    const A = g.audio
    let o = this.on
    let here = o ? w.rooms.get((o.moved ? o.to : o.from).id) : null
    if (!here) {
      let b = 60
      for (const d of w.rooms.values()) {
        if (d.room.type === 'tram') {
          const k = Math.hypot(d.org[0] + 10 - g.pl.p[0], d.org[2] + 2 - g.pl.p[2]) + Math.abs(d.org[1] - g.pl.p[1]) * 4
          if (k < b) {
            b = k
            here = d
          }
        }
      }
    }
    if (!here) {
      if (this.group) this.group.visible = false
      return
    }
    if (!this.group) this.build()
    if (o) o = this.ride(o, dt, here) || (this.on = null)
    const O = R.O
    const G = this.group
    const t = o?.go ? o : null
    const X = t ? t.from.cx * CELL + t.dir * t.s : here.room.cx * CELL /* where on the line the car is */
    G.visible = here.mesh.visible
    G.position.set(here.org[0] - O[0], here.org[1] - O[1], here.org[2] - O[2])
    const dim = o?.dark ?? 1
    this.glass.number = dim * R.env.power
    for (const { m, x, gate } of this.items) {
      const q = x - X
      m.visible = q > -190 && q < 210 && !(gate && !t)
      if (m.visible) m.position.set(q, 0, 0)
    }
    if (!here.tramlit) {
      here.tramlit = here.lampsW.map(l => [...l.c])
      const y = here.org[1]
      for (const l of here.lampsW) {
        l.lo = [l.p[0] - 7, y - 1.5, here.org[2] - 1.2]
        l.hi = [l.p[0] + 7, y + 4, here.org[2] + 5.2]
      }
      here.mover = [0, 1].map(() => ({ p: [0, -99, 0], c: [2.1, 1.35, .7], s: 1, r: 9, lo: [0, 0, 0], hi: [0, 0, 0],
        i: 0, moving: 1 })
      )
      here.lampsW.push(...here.mover)
    }
    here.tramlit.forEach((k, i) => {
      for (let j = 0; j < 3; j++) here.lampsW[i].c[j] = k[j] * dim
    })
    const L = this.lamps.map(q => [q[0] - X, q[1], q[2]]).sort((a, b) => Math.abs(a[0] - 10) - Math.abs(b[0] - 10))
    here.mover.forEach((l, i) => {
      const q = L[i]
      const y = here.org[1]
      if (!q || Math.abs(q[0] - 10) > 26) {
        l.p[1] = -99
        return
      }
      l.p = [here.org[0] + q[0], y + q[1], here.org[2] + q[2]]
      l.lo = [l.p[0] - 9, y - 3, l.p[2] - 7]
      l.hi = [l.p[0] + 9, y + 6, l.p[2] + 7]
    })
    R.ride = !!t // nothing of the ship outside the car is there now
  }

  ride(o, dt, here) { // returns the ride, or nothing when it is over
    const g = this.g
    const w = g.w
    const A = g.audio
    const P = g.pl.p
    o.t += dt
    if (!o.go) { // the door closes, the lamps drop out for a moment, and in the dark he is moved
      const d = w.doors.get(doorsOf(o.moved ? o.to : o.from)[0].key)
      if (!o.moved) {
        if (d && d.t > .01) return o
        if (w.cur?.id !== o.from.id) {
          w.hold = null
          delete g.save.doors[doorsOf(o.to)[0].key]
          return
        }
        if (!w.rooms.has(o.to.id)) {
          if (o.t > 40) {
            w.hold = null
            g.ui.say('The motors hum, and think better of it.')
            return
          }
          return o
        }
        const dx = (o.to.cx - o.from.cx) * CELL
        P[0] += dx
        if (g.sit) { g.sit.back[0] += dx }
        o.moved = 1
        o.wait = 0
        o.dark = .02
        w.cur = o.to
        w.hold = null
        A.clunk(null)
        return o
      }
      o.wait += dt
      o.dark = o.wait < 1.1 ? .02 : o.wait < 1.6 ? Math.sin(o.wait * 60) > 0 ? .7 : .1 : 1
      if (o.wait > 1.8) {
        o.go = 1
        g.R.light.solo(here, w.rooms.values())
        A.clunk(null)
        A.tone(null, .06, 5, 48, 120, 'sawtooth', .4, 1.4)
        g.ui.say(`"Next stop: ${o.name}."`, 5)
      }
      return o
    }
    if (o.skip === 1 && g.fade > .97) {
      o.skip = 2
      o.s = Math.max(o.s, o.L - 9)
      o.v = 3
      g.fadeTo = 0
    }
    const a = 1.25
    const left = o.L - o.s
    o.v = Math.min(o.v + a * .85 * dt, o.V, Math.sqrt(2 * a * Math.max(0, left)) + .12)
    o.s = Math.min(o.L, o.s + o.v * dt)
    const f = o.v / 21
    if ((o.hum -= dt) < 0) {
      o.hum = .45
      A.noise(null, .035 + .11 * f, 1.1, 120 + 260 * f, .6, 'lowpass', .3, .35)
      A.tone(null, .012 + .018 * f, .9, 62 + 190 * f, 62 + 190 * f, 'sawtooth', .3, .3)
    }
    if ((o.clack += o.v * dt) > 8) {
      o.clack -= 8
      A.noise(null, .05 + .06 * f, .05, 480, 1, 'lowpass', .4)
      after(() => A.noise(null, .04 + .05 * f, .05, 400, 1, 'lowpass', .4), 130)
    }
    const say = (o.s / o.L > .3 && !o.said) || (o.said === 1 && o.L > 200 && o.s / o.L > .62)
    if (say && !o.skip) {
      g.ui.say(o.lines[o.said++], 7)
      A.tone(null, .02, .3, 520, 500, 'sine', .5, .05)
    }
    g.shake = Math.max(g.shake, .05 + .1 * f)
    g.lean = this.lean = Math.sin(o.s / 23) * .008 * f + Math.sin(g.t * 2.1) * .0025 * f
    if (left < 9 && g.R.light.alone) {
      g.R.light.solo(null, w.rooms.values())
      for (const d of w.doors.values()) w.stamp(d)
    }
    if (left > .02) return o
    g.lean = 0
    const d = w.doors.get(doorsOf(o.to)[0].key)
    g.save.doors[doorsOf(o.to)[0].key] = 0
    if (d && d.target < .5) {
      w.toggle(d)
      A.door(d.p)
    }
    A.clunk(null)
    const q = o.to.id.split(',').map(Number)
    g.ui.say(`${cap(o.name)}. Deck ${o.to.cy}.`, 5)
    g.store()
  }
}

const nameOf = r => sectionName(secX(r.cx), r.cy, secZ(r.cz))
