// Out of the lock. Two steps, so nobody does it by mistake: the first arms it, the second opens it. Then the picture is
// outside, and there is no sound.
import { Mesh, Group } from '../lib/things.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { man, DRIFT } from '../ship/man.js'
import { hull, FLOODS, loose, LOOSE } from '../ship/hull.js'

const ARMED = 14
const V = .62 // seconds it stays armed; metres a second he drifts away
const LAST = ['INNER DOOR LOCKED. OUTER DOOR READY.\nHAVE YOU CHECKED YOUR SUIT? You are wearing overalls.',
  'INNER DOOR LOCKED. OUTER DOOR READY.\nThere is nothing on the other side. That is what the sign means by “outside”.',
  'INNER DOOR LOCKED. OUTER DOOR READY.\nEvery suit in here is still hanging on the wall.']

export class Lock {
  constructor(game) {
    this.g = game
    this.u = null
    this.t = 0
    this.blow = 0
  }

  use(u) {
    const g = this.g
    const A = g.audio
    const s = g.save
    const on = this.u === u && this.t > 0
    if (on) {
      return { label: 'Open the outer door', sub: 'You are not wearing a suit', f: () => {
        if (s.safe) {
          this.u = null
          return g.ui.say('The lever does not move. Somebody up there likes you.')
        }
        this.go(u)
      } }
    }
    return { label: 'Outer door', sub: 'There is a lever under a cover', f: () => {
      this.u = u
      this.t = ARMED
      this.beat = 0
      const n = g.tally('lock')
      A.clunk(u.w)
      A.noise(u.w, .22, 1.4, 500, .7, 'bandpass', .5, .4)
      g.ui.say(LAST[(n - 1) % LAST.length], 9)
    } }
  }

  go(u) {
    const g = this.g
    this.blow = .001
    this.u = null
    g.ui.say('')
    g.audio.boom(u.w)
    g.audio.noise(null, .7, 1.5, 900, .4, 'bandpass', .02, .5, 200)
    g.shake = 1.8
    g.pl.v = [0, 0, 0]
    this.from = u
  }

  update(dt) {
    const g = this.g
    if (g.dead) return
    if (this.blow) {
      this.blow += dt
      g.shake = 1.6
      const P = g.pl.p
      const w = this.from.w
      for (const i of [0, 2]) P[i] += (w[i] - P[i]) * Math.min(1, dt * 5)
      if (this.blow > .75) {
        this.blow = 0
        this.side = this.from.room.room.lock === 'z0' ? -1 : 1
        this.x = this.from.w[0]
        this.y = this.from.w[1]
        g.death.go('airlock')
      }
      return
    }
    if (this.t > 0 && (this.t -= dt, (this.beat -= dt) < 0)) {
      this.beat = 1.1
      if (this.u) g.audio.noise(this.u.w, .1, .12, 240, 4, 'bandpass', .01)
    }
    if (this.u && this.t <= 0) {
      this.u = null
      g.audio.clunk(null)
      g.ui.say('The lever drops back under its cover. The inner door unlocks itself. Good.', 5)
    }
  }
}

export class Outside { // drawn from here on, instead of the ship
  constructor(game, lock) {
    const g = this.g = game
    const R = g.R
    const low = R.t.low
    const k = this.k = lock.side
    const d = lock.from.room
    const z = k > 0 ? d.org[2] + d.size[2] : d.org[2]
    this.o = [lock.x, lock.y, z]
    this.t = 0
    const G = this.G = new Group()
    const mesh = (geo, rest) => {
      const m = new Mesh(toGeometry(geo.finish()), R.mat)
      m.frustumCulled = false
      m.rest = rest
      G.add(m)
      return m
    }
    const make = n => {
      const q = start(n)
      q.low = low
      q.place?.({ rust: .5, grow: 0, grime: .3 })
      return q
    }
    this.ship = mesh(hull(make(346), d.room.seed, low), [0, 40, 0])
    this.man = mesh(man(make(347), DRIFT, low), [3, 40, 9])
    this.bits = Array.from({ length: LOOSE }, (_, i) => {
      const m = mesh(loose(make(348), i), [i, 40, 3])
      const a = i * 2.4
      m.way = [Math.cos(a) * (.05 + i * .012), Math.sin(a) * (.05 + i * .01), .1 - i * .035]
      m.from = [Math.cos(a) * (.9 + i * .15), .3 + Math.sin(a) * .8, .4 - i * .3]
      return m
    })
    G.rotation.y = k > 0 ? 0 : Math.PI
    R.scene.add(G)
    R.light.solo({}, [])
    this.draw = R.preDraw
    R.preDraw = () => {
      for (const c of R.scene.children) c.visible = c === G
    }
    g.audio.hold(true)
    R.env.fog = 0
  }

  // from the lock's own frame to the ship's
  at(p) {
    return [this.o[0] + p[0] * this.k, this.o[1] + p[1], this.o[2] + p[2] * this.k]
  }

  // he comes out fast, the camera falls in beside him, and from then on only the ship moves
  film(dt) {
    const g = this.g
    const cam = g.R.camera
    const O = g.R.O
    const t = this.t += dt
    const out = 1.2 + V * t + 2.2 * (1 - Math.exp(-t * 1.1))
    const M = this.M = [.35 * (1 - Math.exp(-t * .3)) + t * .02, .1 + t * .035, out]
    this.G.position.set(this.o[0] - O[0], this.o[1], this.o[2] - O[2])
    this.man.position.set(...M)
    this.man.rotation.set(-.9 + t * .13, 2.6 + t * .075, .25 + t * .05)
    this.bits.forEach((m, i) => {
      const { from: p, way: v } = m
      m.position.set(...M.map((q, a) => q + p[a] + v[a] * t))
      m.rotation.set(t * (.3 + i * .07), t * .21 + i, t * .13)
    })
    const a = 1.05 + t * .055
    const r = 3.1 + .5 * Math.sin(t * .09)
    const near = 1 - Math.exp(-t * .8)
    const c = [M[0] + Math.sin(a) * r, M[1] + .7 + .9 * Math.sin(t * .061 + .4),
      Math.max(1.2, 6 * (1 - near) + near * (M[2] + Math.cos(a) * r))]
    const w = this.at(c)
    const l = this.at(M)
    cam.position.set(w[0] - O[0], w[1], w[2] - O[2])
    cam.lookAt(l[0] - O[0], l[1] + .15, l[2] - O[2])
    cam.rotateZ(.12 + Math.sin(t * .07) * .16)
    cam.updateMatrixWorld()
  }

  // his own lamp drifts along with him, still burning. The rest are the lights of the ship
  light(fl) {
    const O = this.g.R.O
    const a = this.t * .06 + .4
    const m = this.at(this.M)
    const p = this.at([this.M[0] + Math.sin(a) * 1.7, this.M[1] + .75, this.M[2] + Math.cos(a) * 1.7])
    fl.pos.set(p[0] - O[0], p[1], p[2] - O[2])
    fl.dir.set(m[0] - p[0], m[1] - p[1], m[2] - p[2]).normalize()
    fl.power = 4.5
    this.g.R.bounce.i = 0
    const L = [...FLOODS.map(q => ({ p: this.at([q[0] * .93, q[1] - .2, q[2] + .35]), c: [.8, .9, 1], i: 48, r: 90 })),
      { p: this.at([0, .2, -.9]), c: [1, .85, .6], i: 9, r: 14 }]
    for (const l of L) {
      l.s = l.w = 1
      l.k = 99
      l.lo = l.p.map(v => v - 95)
      l.hi = l.p.map(v => v + 95)
    }
    L.near = 3
    this.g.R.lamps = L
  }
}
