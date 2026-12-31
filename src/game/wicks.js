// The stand of candles in a chapel. He lights one at a time, each for somebody; they burn for some hours of ship time.
// save.wicks[room] = [how many, the hour the last one was lit]
import { Mesh } from '../lib/things.js'
import { Geo, M } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('wicks')
const LASTS = 9

const FOR = ['For whoever folded the blankets.', 'For the one who painted fish on a wall with no water behind it.',
  'For everybody who wrote “back soon”.', 'For the cat on the poster. And for whoever put the poster up.',
  'For the cook. It smells of onions still.', 'For the ones who were born in here and never minded.',
  'For the hands that mended the screen, the chair, the shoe.',
  'For the one who counted the days on the wall, and stopped.', 'For whoever comes by after you.',
  'For somebody whose name you had a moment ago.', 'For the ship. Nobody ever does.',
  'The last one you light for yourself. It takes three tries.']

export class Wicks {
  constructor(game) {
    this.g = game
    this.on = new Map()
  }

  load(d) {
    const luck = luckOf('candles', d.room.seed)
    const u = d.uses.find(u => u.t === 'wick')
    const s = this.g.save
    if (!u) return
    this.geo ||= (() => {
      const g = new Geo(new Dice(3))
      g.solid = false
      g.dirt = 0
      g.set(M.LAMP, [1, .52, .17], { rust: 0, grow: 0, ex: 1 }).blob(0, .02, 0, .0105, .03, .0105, 7, 0)
      return toGeometry(g.finish())
    })()
    const q = s.wicks?.[d.id]
    const t = { d, u, n: 0, other: 0 }
    if (q) {
      t.n = s.hours - q[1] < LASTS ? q[0] : 0
      if (!t.n && q[0]) {
        if (!q[2] && luck.chance(.35)) {
          t.other = q[0]
          t.n = 1
          q[2] = 1
        } else { q[0] = 0 }
      }
    }
    t.at = u.cups.map(c => c.map((v, i) => v + d.org[i]))
    t.m = t.at.map(() => {
      const m = new Mesh(this.geo, this.g.R.mat)
      m.visible = false
      this.g.R.scene.add(m)
      return m
    })
    const n = d.lampsW[0]
    t.L = { p: [u.w[0], u.w[1] + .3, u.w[2]], c: [0, 0, 0], s: 1, r: 5, lo: n?.lo || d.lo, hi: n?.hi || d.hi, i: 0 }
    d.lampsW.push(t.L)
    this.on.set(d.id, t)
  }

  unload(d) {
    const t = this.on.get(d.id)
    if (!t) return
    for (const m of t.m) this.g.R.scene.remove(m)
    this.on.delete(d.id)
  }

  target(u) {
    const t = this.on.get(u.room.id)
    const g = this.g
    const s = g.save
    if (!t) return null
    if (t.other) {
      return { label: 'One is burning', f: () => {
        g.ui.say(
          `You lit ${
            t.other === 1 ? 'one, and it was on the other side of the stand' : t.other
          }, long enough ago that they are all burned out. This one is new.`,
          10
        )
        t.other = 0
        s.hints++
        this.keep(t)
      } }
    }
    if (t.n >= t.at.length) {
      return { label: 'All of them are lit', f: () =>
        g.ui.say('Twelve small lights. You stay until your feet are cold.', 7) }
    }
    return { label: 'Light a candle', f: () => {
      const k = s.lit4 = (s.lit4 || 0) + 1
      t.n++
      this.keep(t)
      s.rest = Math.min(100, s.rest + 1.5)
      g.audio.noise(u.w, .14, .35, 3400, .8, 'bandpass', .2, .01, 1200)
      g.ui.say(FOR[(k - 1) % FOR.length], 7)
    } }
  }

  // the wind of a bullet takes one, a blast all of them
  snuff(p, r, n = 1) {
    for (const t of this.on.values()) {
      if (t.n && t.at.some(a => Math.hypot(...a.map((v, i) => v - p[i])) < r)) {
        t.n = Math.max(0, t.n - n)
        this.keep(t)
        this.g.audio.noise(t.at[0], .06, .3, 2600, .8, 'bandpass', .2, .02, 900)
      }
    }
  }

  keep(t) {
    ;(this.g.save.wicks ||= {})[t.d.id] = [t.n, this.g.save.hours]
  }

  update() {
    const O = this.g.R.O
    const T = this.g.R.time
    for (const t of this.on.values()) {
      const v = t.d.mesh.visible
      t.m.forEach((m, i) => {
        const j = (i * 5 + 2) % 12
        const a = t.at[j]
        if (!(m.visible = v && i < t.n)) return
        const f = Math.sin(T * 9 + i * 2.3) * Math.sin(T * 5.3 + i)
        m.position.set(a[0] - O[0], a[1] - O[1], a[2] - O[2])
        m.scale.set(1, 1 + f * .22, 1)
        m.rotation.z = f * .12
      })
      const k = Math.sqrt(t.n) * .55 * (1 + .07 * Math.sin(T * 7.1) * Math.sin(T * 3.7))
      t.L.c = [k, k * .5, k * .17]
    }
  }
}
