// Rain under a roof: the pipes over the great garden still open on their own timer. Drops are recycled in a box around
// him.
import { M } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('rain')
const DRY = 170
const WET = 75
const R0 = 5

export class Rain {
  constructor(R, w, pl, audio) {
    Object.assign(this, { R, w, pl, audio, k: 0, snd: 0, t: DRY - 25 })
    const g = start(61)
    g.set(M.GLOW, [.34, .38, .4], { rust: 0, grow: 0, ex: 1 }).box(0, 0, 0, .005, .36, .005, 0)
    this.h = new Herd(R, 'i', [140, 260, 420, 600][R.t.life], inst(g, []))
  }

  update(dt, room) {
    const d = room?.type === 'arbor' && this.w.rooms.get(room.id)
    const P = this.pl.p
    const L = this.h.list
    if (!d) {
      this.k = 0
      if (L.length) {
        L.length = 0
        this.h.sync(this.R.O)
      }
      return
    }
    this.t = (this.t + dt) % (DRY + WET)
    const on = this.t > DRY
    this.k += Math.sign(on - this.k) * Math.min(Math.abs(on - this.k), dt / 6)
    if (on && !this.was) this.audio.creak([P[0], d.org[1] + 16, P[2]])
    this.was = on
    const O = d.org
    const S = d.size
    const top = P[1] + 7
    const put = (a, y) => {
      a.p = [P[0] + (luck.f() * 2 - 1) * R0, y, P[2] + (luck.f() * 2 - 1) * R0]
      a.v = 0
      a.s = .6 + luck.f() * .7
      a.id = 0
      a.ph = 0
      a.yaw = 0
      return a
    }
    const want = Math.round(this.h.max * this.k)
    while (L.length < want) L.push(put({}, O[1] + luck.f() * 8))
    if (L.length > want) L.length = want
    for (const a of L) {
      a.p[1] -= dt * 8.5
      if (a.p[1] < O[1] + .1 || Math.abs(a.p[0] - P[0]) > R0 || Math.abs(a.p[2] - P[2]) > R0) {
        put(a, top - luck.f())
      }
      if (a.p[0] < O[0] + .5 || a.p[2] < O[2] + .5 || a.p[0] > O[0] + S[0] - .5 || a.p[2] > O[2] + S[2] - .5) {
        a.s = 0
      } else if (Math.hypot(a.p[0] - P[0], a.p[2] - P[2]) < 1.1) a.p[0] += 2.4
    }
    this.h.sync(this.R.O)
    if (this.k > .05 && (this.snd -= dt) < 0) {
      this.snd = 1.2
      this.audio.noise(null, .13 * this.k, 2.8, 2300, .35, 'bandpass', .3, .9)
      this.audio.noise(null, .06 * this.k, 2.8, 420, .5, 'lowpass', .3, .9)
    }
  }
}
