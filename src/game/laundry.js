// The washing machines (use 'washer' in ship/washer.js: glass = middle of the door's glass, door = its part, note = out
// of order). They wash and dry what he has on, which means that he stands there without it.
// Needs current and water, makes a noise others can hear, and he cannot leave it. Nothing is saved: walk away, or open
// the door, and he has his clothes back as they are, wet.
import { Mesh } from '../lib/things.js'
import { M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('laundry')
const LONG = 48
const SPIN = 34
const C = { rust: 0, grow: 0, ex: 2 }

export class Laundry {
  constructor(game) {
    this.g = game
    this.on = null
    this.snd = this.far = 0
  }

  wants() {
    const s = this.g.save
    return s.soil || s.soak > .25
  }

  runs(u) {
    return u.lit && !u.note
  } // the small lamp on the panel tells which ones do

  target(u) {
    const g = this.g
    const s = g.save
    const A = g.audio
    const o = this.on
    const say = (t, l = 6) => g.ui.say(t, l)
    if (o?.u === u) {
      return o.t >= LONG
        ? { label: 'Get dressed', sub: 'Dry, and warm', f: () => this.dress() }
        : { label: 'Stop it', sub: `${Math.ceil((LONG - o.t) / 5) * 5} seconds left`, f: () =>
          this.give('Heavy, cold, and full of soap. You put it on anyway.') }
    }
    return { label: 'Wash your clothes', sub: s.soil ? 'They need it' : s.soak > .25 ? 'It dries them too' : '',
      f: () => {
        A.clunk(u.w)
        if (o) return say('Everything you own is in the other one.')
        if (!this.wants()) return say('They have been worse. You keep them on.', 5)
        if (s.ship.water < 4) return say('It hums, and waits for water that does not come.', 5)
        if (!this.runs(u)) {
          return say(u.note ? 'The note was telling the truth.' : 'The dial turns. Nothing else does.', 5)
        }
        if (g.parts.open(u.room, u.door)) g.parts.use(u.room, u.door)
        g.tally('laundry')
        this.on = { u, d: u.room, t: 0, soil: s.soil, at: u.glass.map((v, i) => v + u.room.org[i]) }
        s.soak = 0
        s.ship.water = Math.max(0, s.ship.water - 3)
        say('Everything goes in. You stand there with your lamp and your dignity, and only one of them is lit.', 7)
      } }
  }

  dress() {
    const g = this.g
    const s = g.save
    this.off()
    s.soil = 0
    s.soak = 0
    s.warmth = Math.min(100, s.warmth + 14)
    g.audio.noise(null, .12, .5, 1400, .6, 'bandpass', .1, .1)
    g.ui.say(
      s.felt.washed
        ? 'Warm all the way through. You are somebody again.'
        : 'Warm from the drum. You hold them against your face for longer than you would like to say.',
      7
    )
    s.felt.washed = 1
  }

  give(t) {
    const s = this.g.save
    const o = this.on
    this.off()
    s.soak = o.t < 3 ? .3 : 1
    if (o.t > 20) s.soil = 0
    this.g.audio.noise(null, .12, .5, 900, .6, 'bandpass', .1, .1)
    this.g.ui.say(t, 6)
  }

  off() {
    this.on = null
    if (this.m) this.m.visible = false
  }

  drum() { // what goes round behind the glass
    const g = start(359)
    const T = [[.5, .46, .36], [.16, .2, .3], [.34, .12, .09], [.62, .62, .58]]
    const n0 = g.n
    g.set(M.CERAMIC, [1, 1, 1], C).sheet(40, 10, (u, v) => {
      const a = -u * 6.28318
      const q = Math.max(.001, v) * .156
      return [Math.cos(a) * q, Math.sin(a) * q, .012 * (1 - v * v)]
    })
    g.paint(n0, (u, v) => { // four soft bundles, darker where they meet and towards the edge
      const x = Math.cos(u * 6.28318) * v
      const y = Math.sin(u * 6.28318) * v
      const t = [0, 0, 0]
      let sum = 0
      let top = 0
      T.forEach((q, i) => {
        const a = i * 1.7 + .4
        const r = .42 + .12 * (i & 1)
        const dx = x - Math.cos(a) * r
        const dy = y - Math.sin(a) * r
        const w = Math.exp(-(dx * dx + dy * dy) * 7) *
          (.86 + .14 * Math.sin((dx * Math.cos(i * 2) + dy * Math.sin(i * 2)) * 15))
        sum += w
        top = Math.max(top, w)
        for (let k = 0; k < 3; k++) t[k] += q[k] * w
      })
      const k = (.03 + .3 * top * top) * (1 - .75 * v ** 5)
      return t.map(c => c / sum * k)
    })
    return toGeometry(g.finish())
  }

  update(dt) {
    const o = this.on
    const g = this.g
    const s = g.save
    const A = g.audio
    const P = g.pl.p
    if (!o) return
    const O = g.R.O
    const was = o.t
    o.t += dt
    if (g.w.rooms.get(o.d.id) !== o.d || Math.hypot(P[0] - o.at[0], P[2] - o.at[2]) > 9) {
      return this.give('You turn round. Not without trousers. They are still wet.')
    }
    if (o.t > 1.2 && o.t < LONG && g.parts.open(o.d, o.u.door)) {
      return this.give('It stops, and gives you everything back at once, water included.')
    }
    if (o.t < LONG) {
      const spin = o.t > SPIN
      const up = spin ? Math.min(1, (o.t - SPIN) / 5) * Math.min(1, (LONG - o.t) / 3) : 0
      o.a = (o.a || 0) + dt * (spin ? 2 + up * 22 : Math.sin(o.t * .9) > -.2 ? 3.6 : -3.6)
      s.warmth = Math.max(12, s.warmth - dt * .22)
      if ((this.snd -= dt) < 0) {
        this.snd = spin ? .5 : .85
        if (spin) {
          A.tone(o.at, .1 + .12 * up, .75, 60 + 70 * up, 62 + 72 * up, 'triangle', .4, .15)
          A.noise(o.at, .06 + .08 * up, .8, 500 + 500 * up, .8, 'bandpass', .4, .2)
        } else {
          A.noise(o.at, .13, .5, 420 + luck.f() * 160, 1, 'lowpass', .4, .08, 260)
          A.tone(o.at, .09, .16, 78, 58, 'sine', .4, .01)
        }
      }
      if ((this.far -= dt) < 0) {
        this.far = 4
        g.brood.hear(o.at, spin ? 11 : 7)
      }
    } else if (was < LONG) {
      A.clunk(o.at)
      A.noise(o.at, .1, 1.2, 300, 1, 'lowpass', .4, .1, 140)
      g.ui.say('It winds down and is quiet. So is everything else.', 5)
    }
    this.m ||= (() => {
      const m = new Mesh(this.drum(), g.R.mat)
      g.R.scene.add(m)
      return m
    })()
    const m = this.m
    m.rest = o.at
    m.visible = g.w.visible.has(o.d.id) && o.t > .7 && !g.parts.open(o.d, o.u.door)
    m.position.set(o.at[0] - O[0], o.at[1], o.at[2] - O[2])
    m.rotation.order = 'YXZ'
    m.rotation.set(0, Math.atan2(o.u.ahead[0] - o.u.glass[0], o.u.ahead[2] - o.u.glass[2]), o.a || 0)
  }
}
