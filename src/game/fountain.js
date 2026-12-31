// The fountains that still hold water (use 'spring' in ship/town.js: two bowls on a stem, r = the basin). They run
// where the room has power and the pumps have pressure: threads of drops from rim to rim,
// each drop worked out from the clock alone, so nothing is simulated or kept.
import { M } from '../ship/geo.js'
import { Bits } from './drips.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('fountain')
// from which rim, how high, down to where, how many threads, drops in each
const RUNS = [[.35, 2, 1.5, 11, 8], [.73, 1.45, .44, 17, 11]]
const pick = a => luck.pick(a)

export class Fountains {
  constructor(game) {
    this.g = game
    this.snd = 0
    this.bits = new Bits(game.R, 320,
      g => g.set(M.CERAMIC, [1.3, 1.4, 1.42], { rust: 0, grow: 0, ex: 2 }).blob(0, 0, 0, 1, 1, 1, 6, 0))
  }

  runs(d) {
    return this.g.save.ship.water >= 4 && (d.live || d.lampsW.some(l => l.s && l.r >= 4))
  }

  target(u) {
    const g = this.g
    const s = g.save
    const on = this.runs(u.room)
    return {
      label: 'Drink',
      sub: on ? '' : 'It stands still',
      f: () => {
        s.water = Math.min(100, s.water + 35)
        g.tally('drunk')
        g.audio.noise(u.w, .16, .9, 900, .8, 'bandpass', .4, .1)
        g.ui.say(
          on
            ? pick(['Cold, and moving. You drink like an animal, with your face in it.',
              'It has gone round and round in here since before you were asleep. It tastes of coins.',
              'You hold your hands under. For a moment it is a town square, and it is summer.'])
            : 'It has a skin on it. You push that to one side.',
          6
        )
      }
    }
  }

  update(dt) {
    const g = this.g
    const P = g.pl.p
    const L = this.bits.list
    const O = g.R.O
    const T = g.R.time
    L.length = 0
    let u = null
    let best = 26
    for (const d of g.w.rooms.values()) {
      for (const q of d.uses) {
        if (q.t === 'spring' && this.runs(d)) {
          const l = Math.hypot(q.w[0] - P[0], q.w[2] - P[2])
          if (l < best && Math.abs(q.w[1] - P[1]) < 8) {
            best = l
            u = q
          }
        }
      }
    }
    if (u) {
      const [x, , z] = u.w
      const y0 = u.room.org[1]
      const few = g.audio.phone
      if (g.w.visible.has(u.room.id)) {
        for (const [r, top, low, n, m] of RUNS) {
          const fall = Math.sqrt((top - low) / 4.9)
          for (let i = 0; i < n; i++) {
            if (few && i & 1) continue
            const a = i / n * 6.283 + Math.sin(i * 7.3) * .13
            const thin = .75 + .25 * Math.sin(T * (1.1 + i * .13) + i * 4)
            for (let k = 0; k < m; k++) {
              const f = (T / fall + k / m + i * .37) % 1
              const t = f * fall
              const q = r + .16 * t + Math.sin(T * 9 + i * 3 + k) * .004
              L.push([x + Math.cos(a) * q, y0 + top - 4.9 * t * t, z + Math.sin(a) * q, .0042 * thin * (1 - f * .4),
                Math.min(.1, .02 + t * .2)])
            }
            if (low < 1) {
              const f = (T / .24 + i * .61) % 1
              const b = i * 2.4 + Math.floor(T / .24 + i * .61) * 1.9
              const t = f * .24
              const q = r + .16 * fall
              L.push([x + Math.cos(a) * q + Math.cos(b) * t * .4, y0 + low + 1.2 * t - 4.9 * t * t,
                z + Math.sin(a) * q + Math.sin(b) * t * .4, .0035, .0035])
            }
          }
        }
      }
      if ((this.snd -= dt) < 0) {
        this.snd = .7
        const w = [x, y0 + .5, z]
        g.audio.noise(w, .15, 1.6, 1500 + luck.f() * 500, .5, 'bandpass', .5, .4)
        if (luck.chance(.6)) {
          const f = 420 + luck.f() * 420
          g.audio.tone(w, .035, .09, f, f * 1.7, 'sine', .7, .004)
        }
      }
    }
    if (L.length || this.bits.g.instanceCount) this.bits.sync(O)
  }
}
