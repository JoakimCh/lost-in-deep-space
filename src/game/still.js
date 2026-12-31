// The water recycler (shape: src/ship/still.js). He pees into it, and in forty seconds it is water. Nothing is stored
// but when he started and how much: save.still[room|n] = [hour, amount 0-1, whose]
import { M } from '../ship/geo.js'
import { GLASS } from '../ship/still.js'
import { Bits } from './drips.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('still')
const FILL = 6
const BOIL = 20
const DONE = 40
const FULL = .82
const C = { rust: 0, grow: 0, ex: 2 }
const G = { rust: 0, grow: 0 }
const cl = v => Math.max(0, Math.min(1, v))
const pick = a => luck.pick(a)
const cyl = (m, t, o) => g => g.set(m, t, o).lathe(0, 0, 0, [[0, 0], [1, 0], [1, 1], [0, 1]], 26)
const ball = (m, t, o) => g => g.set(m, t, o).blob(0, 0, 0, 1, 1, 1, 8, 0)

export class Still {
  constructor(game) {
    this.g = game
    const R = game.R
    this.H = {
      pee: new Bits(R, 6, cyl(M.GLOW, [.72, .5, .05], G)),
      mid: new Bits(R, 6, cyl(M.GLOW, [.6, .56, .36], G)),
      clean: new Bits(R, 6, cyl(M.GLOW, [.3, .46, .52], G)),
      drop: new Bits(R, 24, ball(M.CERAMIC, [.95, .62, .05], C)),
      wet: new Bits(R, 24, ball(M.CERAMIC, [.6, .8, .88], C)),
      air: new Bits(R, 60, ball(M.CERAMIC, [1.25, 1.1, .6], C)),
      heat: new Bits(R, 6, cyl(M.GLOW, [.8, .3, .06], G)),
      lamp: new Bits(R, 9, ball(M.GLOW, [.2, .75, .35], G))
    }
    this.blip = 0
  }

  key(u) {
    return `${u.room.id}|${u.n}`
  }

  state(u) { // seconds since he started, and how much. One in four was left ready by somebody
    const S = this.g.save.still ||= {}
    const q = S[this.key(u)]
    const o = this.g.stream.on
    if (o?.aim?.u === u) {
      return { t: 0, v: o.in / 100, own: 1, live: this.g.t - o.seen < .25 ? 2 : 1 }
    }
    if (q) return q[1] ? { t: (this.g.save.hours - q[0]) * 150, v: q[1], own: 1 } : null
    return chanceOf('somebody at the still', u.room.room.seed) < .25 ? { t: 1e9, v: .7, own: 0 } : null
  }

  target(u) {
    const g = this.g
    const s = g.save
    const st = this.state(u)
    const say = (t, n = 6) => g.ui.say(t, n)
    if (st && this.pour?.u === u) {
      return { label: 'Water recovery', sub: 'Filling the cup', f: () => {} }
    }
    if (st && st.t >= DONE) {
      return { label: 'Drink', sub: st.own ? 'It was yours to begin with' : 'Somebody left this ready', f: () =>
        this.drink(u, st) }
    }
    if (st) {
      return {
        label: 'Water recovery',
        sub: st.t < FILL
          ? 'Filling'
          : st.t < BOIL
          ? `Boiling, ${Math.round((st.t - FILL) / (BOIL - FILL) * 100)}%`
          : `Filtering, ${Math.round((st.t - BOIL) / (DONE - BOIL) * 100)}%`,
        f: () =>
          say(
            pick(['It is not ready. You are in no position to hurry it.',
              'You watch the yellow go up and come out as something else. You have known people like that.',
              'It bubbles. You try to think of it as chemistry.'])
          )
      }
    }
    return { label: 'Pee', sub: 'Only what hits the funnel', f: () => {
      const v = (s.pee || 0) / 100
      if (v < .15) {
        return say(
          pick(['You stand there. Nothing. You have never felt so watched by a machine.',
            'Not a drop. Drink something, and come back.'])
        )
      }
      g.audio.clunk(u.w)
      s.still[this.key(u)] = [s.hours, 0, 1]
      g.stream.start({ k: 'funnel', u, r: .084, at: u.fun.map((v, i) => v + u.room.org[i]) })
    } }
  }

  caught(u, v, acc) { // what hit the funnel is what there is to drink
    const g = this.g
    const s = g.save
    const say = t => g.ui.say(t, 7)
    if (v < .05) {
      return say(
        v > .003
          ? 'A few drops in the bottom of the glass. The machine does not find it worth its while.'
          : 'None of it went in. The machine waits. It has all the time in the world.'
      )
    }
    s.still[this.key(u)] = [s.hours - FILL / 150, Math.min(1, v), 1]
    say(
      acc > .9
        ? pick(['Almost every drop. The glass is a good colour. You think it is a good colour.',
          'It is warm, it is yellow, and it is on display.'])
        : acc > .4
        ? 'Some of it went in. The rest of your drinking water is on the floor.'
        : 'A finger’s breadth in the glass, and wet boots. You were aiming for the other way round.'
    )
    g.store()
  }

  drink(u, st) {
    const g = this.g
    const s = g.save
    if (this.pour) return
    this.pour = { u, v: st.v, own: st.own, t: 0 }
    g.audio.noise(u.w, .1, 1.6, 900, 1.2, 'bandpass', .3, .1, 1700)
  }

  drunk({ u, v, own }) {
    const g = this.g
    const s = g.save
    s.still[this.key(u)] = [s.hours, 0, 1]
    s.water = Math.min(100, s.water + 2 + v * 34)
    g.tally('drunk')
    for (let i = 0; i < 3; i++) {
      after(() => g.audio.noise(null, .1, .12, 420 - i * 30, 1.4, 'lowpass', .05, .02), i * 260)
    }
    if (!own) {
      return g.ui.say('It is cold and clean. You wonder whose it was, and then you stop wondering.', 7)
    }
    const n = g.tally('recycled')
    g.ui.say(
      n === 1
        ? 'It tastes of nothing at all. It is the cleanest water you have had on this ship.\nYou will tell nobody.'
        : pick(['A good year.', 'Round and round it goes.',
          'You raise the cup to the machine. It has seen you at your worst.',
          'You and the ship have this in common now: nothing is thrown away.']),
      8
    )
    g.store()
  }

  update(dt) {
    const g = this.g
    const H = this.H
    const P = g.pl.p
    const O = g.R.O
    const A = g.audio
    for (const k in H) H[k].list.length = 0
    if (this.pour) {
      const p = this.pour
      p.t += dt
      if (g.w.rooms.get(p.u.room.id) !== p.u.room) {
        this.pour = null
      } else if (p.t > 2) {
        this.pour = null
        this.drunk(p)
      }
    }
    for (const d of g.w.rooms.values()) {
      if (g.w.visible.has(d.id)) {
        for (const u of d.uses) {
          if (u.t !== 'recycler') continue
          const far = Math.hypot(u.w[0] - P[0], u.w[1] - P[1], u.w[2] - P[2])
          if (far > 16) continue
          const st = this.state(u)
          const W = q => q.map((v, i) => v + d.org[i])
          const lamp = i => {
            const p = W(u.lamps[i])
            H.lamp.list.push([...p, .009, .009])
          }
          if (!st) continue
          const { t, v } = st
          const k0 = FULL * v
          const boil = cl((t - FILL) / (BOIL - FILL))
          const filt = cl((t - BOIL) / (DONE - BOIL))
          const a = k0 * (st.live ? 1 : cl(t / FILL)) * (1 - boil)
          const b = k0 * .9 * cl((t - FILL - 3) / (BOIL - FILL - 3)) * (1 - filt)
          const pour = this.pour?.u === u ? cl(this.pour.t / 1.8) : 0
          const c = k0 * .84 * cl((t - BOIL - 2) / (DONE - BOIL - 2)) * (1 - pour)
          const at = u.at.map(W)
          const T = g.t
          const lev = [a, b, c]
          const set = (i, L) => {
            if (lev[i] > .004) L.list.push([...at[i], GLASS[i][1] - .0025, lev[i] * GLASS[i][2]])
          }
          set(0, H.pee)
          set(1, H.mid)
          set(2, H.clean)
          if (t < FILL + .4) {
            lamp(0)
          } else if (t < BOIL) {
            lamp(1)
          } else {
            lamp(2)
          }
          if (t > DONE && Math.sin(T * 2.5) < -.6) H.lamp.list.pop()
          const top = i => at[i][1] + GLASS[i][2]
          const sur = i => at[i][1] + lev[i] * GLASS[i][2]
          const fall = (i, L, n, s) => {
            for (let j = 0; j < n; j++) {
              const q = (T * 1.7 + j / n) % 1
              const y = top(i) - q * q * (top(i) - sur(i))
              L.list.push([at[i][0], y, at[i][2], s, s * 1.5])
            }
          }
          if (st.live ? st.live > 1 : t < FILL) {
            const y = sur(0)
            const h = top(0) - y
            H.pee.list.push([at[0][0], y, at[0][2], .0045 + Math.sin(T * 23) * .0006, h])
            fall(0, H.drop, 2, .006)
          }
          const froth = (i, n, sp) => {
            const [, R, h] = GLASS[i]
            for (let j = 0; j < n; j++) {
              const s1 = Math.sin(j * 12.9) * .5 + .5
              const q = (T * sp * (.6 + s1 * .7) + j * .37) % 1
              const w = j * 2.4 + Math.sin(T * 3 + j) * .15
              const r = R - .0015
              const s = .0018 + .0028 * s1 * (.5 + q)
              H.air.list.push([at[i][0] + Math.sin(w) * r, at[i][1] + q * lev[i] * h, at[i][2] + Math.cos(w) * r, s, s])
            }
          }
          if (t > FILL && t < BOIL) {
            H.heat.list.push([at[0][0], at[0][1] - .034, at[0][2], GLASS[0][1] + .0175, .006])
            if (a > .03) froth(0, 26, 1.5)
            fall(1, H.drop, 3, .004)
          }
          if (t > FILL + 4 && b > .03) froth(1, 14, .8)
          if (t > BOIL && t < DONE) fall(2, H.wet, 3, .004)
          if (pour > 0 && pour < 1) {
            const p = W(u.tap)
            H.clean.list.push([p[0], p[1] - .185, p[2], .004, .185])
          }
          if (far < 9 && t < DONE + .5 && (this.blip -= dt) < 0) {
            this.blip = t < BOIL ? .09 + luck.f() * .16 : .5 + luck.f() * .3
            if (t > FILL && t < BOIL) {
              A.tone(u.w, .02 + luck.f() * .025, .06, 240 + luck.f() * 260, 520 + luck.f() * 300, 'sine', .3, .004)
            } else if (t > BOIL && t < DONE) {
              A.tone(u.w, .035, .06, 900 + luck.f() * 200, 1700, 'sine', .4, .002)
            } else if (t >= DONE) A.noise(u.w, .14, .05, 1700, 2, 'bandpass', .3, .002)
          }
        }
      }
    }
    for (const k in H) {
      if (H[k].list.length || H[k].g.instanceCount) H[k].sync(O)
    }
  }
}
