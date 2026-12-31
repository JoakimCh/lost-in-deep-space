// The showers. Each cubicle has its own tap (use 'shower' in ship/shower.js: rose = where the water comes out, seen
// from the room). Rust first, then clear water, hot as long as the ship has heat.
// It washes him and warms him, and leaves his clothes wet: there are towels on the changing bench. Some are dead.
// Nothing is saved, they stop by themselves.
import { M } from '../ship/geo.js'
import { Bits } from './drips.js'
import { chanceOf, luckOf } from '../lib/chance.js'

const luck = luckOf('showers')
const C = { rust: 0, grow: 0, ex: 2 }
const LAST = 90
const RUST = 2.6
const WARM = 6
const pick = a => luck.pick(a)

export class Showers {
  constructor(game) {
    this.g = game
    this.on = []
    this.fly = []
    this.under = 0
    this.snd = this.far = 0
    const drop = (n, t) => new Bits(game.R, n, g => g.set(M.CERAMIC, t, C).blob(0, 0, 0, 1, 1, 1, 6, 0))
    this.clear = drop(300, [1.5, 1.6, 1.62])
    this.brown = drop(180, [.62, .33, .12])
  }

  dead(u) {
    return chanceOf('cold shower', u.room.room.seed, u.n) < (u.room.cond === 'foul' ? .5 : .2)
  }

  target(u) {
    const g = this.g
    const s = g.save
    const A = g.audio
    const r = this.on.find(o => o.u === u)
    if (r) {
      return { label: 'Turn it off', sub: r.hot ? 'Hot' : 'Cold', f: () => {
        A.clunk(u.w)
        this.stop(r)
      } }
    }
    return {
      label: 'Turn on the shower',
      sub: s.ship.water < 4 ? 'The pumps have no pressure' : '',
      f: () => {
        A.clunk(u.w)
        if (s.ship.water < 4 || this.dead(u)) {
          A.noise(u.w, .1, .8, 300, 1)
          return g.ui.say(
            s.ship.water < 4
              ? 'It coughs up air and one brown drop.'
              : pick(['The tap goes round and round. Nothing is holding on to it any more.',
                'A long sigh out of the rose. No water.']),
            5
          )
        }
        this.on.push({ u, d: u.room, t: 0, n: 0, hot: s.ship.heat >= 25, p: u.rose.map((v, i) => v + u.room.org[i]) })
      }
    }
  }

  towel(u) {
    const g = this.g
    const s = g.save
    return { label: 'Take a towel', sub: s.soak > .25 ? 'You are dripping' : '', f: () => {
      g.audio.noise(u.w, .12, .5, 1400, .6, 'bandpass', .1, .1)
      if (!(s.soak > .25)) {
        return g.ui.say('Stiff as a board, and clean. It has waited a long time to be useful. You put it back.', 5)
      }
      s.soak = .2
      s.warmth = Math.min(100, s.warmth + 4)
      g.ui.say(
        pick(['Rough as a floor, and dry. Your clothes will manage the rest by themselves.',
          'You rub until the skin burns. Better.']),
        5
      )
    } }
  }

  stop(r) {
    this.on = this.on.filter(o => o !== r)
  }

  // the haze round a hot one, drawn by the fog like a burst pipe (steam.js asks for it)
  get plume() {
    const r = this.on.find(o => o.hot && o.t > WARM && this.g.w.visible.has(o.d.id))
    return r ? { p: [r.p[0], r.p[1] - .5, r.p[2]], n: [0, -1, 0], k: .09 * Math.min(1, (r.t - WARM) / 8) } : null
  }

  update(dt) {
    const g = this.g
    const s = g.save
    const P = g.pl.p
    const top = P[1] + g.pl.h
    const A = g.audio
    const O = g.R.O
    let wet = null
    for (const r of [...this.on]) {
      r.t += dt
      s.ship.water = Math.max(0, s.ship.water - dt * .05)
      if (g.w.rooms.get(r.d.id) !== r.d) {
        this.stop(r)
        continue
      }
      if (r.t > LAST || s.ship.water < 4) {
        this.stop(r)
        A.noise(r.p, .12, 1.2, 420, 1, 'lowpass', .5, .1, 180)
        if (r === this.last) g.ui.say('It thins out, spits twice and stops.', 4)
        continue
      }
      if (Math.hypot(P[0] - r.p[0], P[2] - r.p[2]) < .4 && P[1] < r.p[1] && P[1] > r.p[1] - 2.3) {
        wet = r
      }
      const see = g.w.visible.has(r.d.id) && Math.hypot(P[0] - r.p[0], P[2] - r.p[2]) < 14
      r.n += dt * (see ? A.phone ? 110 : 260 : 0)
      for (; r.n > 1; r.n--) {
        if (this.fly.length > 290) continue
        const a = luck.f() * 6.283
        const q = .085 * Math.sqrt(luck.f())
        const x = Math.cos(a) * q
        const z = Math.sin(a) * q
        const l = luck.f() * dt
        this.fly.push({ p: [r.p[0] + x, r.p[1] - 2.4 * l, r.p[2] + z], v: [x * 1.5, -2.4, z * 1.5], y: r.p[1] - 1.97,
          b: r.t < RUST, k: 0 })
      }
    }
    if ((this.snd -= dt) < 0 && this.on.length) {
      this.snd = .5
      for (const r of this.on) {
        A.noise(r.p, .16, 1.1, 2600, .4, 'bandpass', .4, .25)
        A.noise([r.p[0], P[1] + .2, r.p[2]], .1, 1.1, 620, .5, 'lowpass', .4, .25)
      }
    }
    // and it is not only he who hears it
    if ((this.far -= dt) < 0 && this.on.length) {
      this.far = 4
      for (const r of this.on) g.brood.hear(r.p, 6)
    }
    this.last = wet
    this.under = wet ? this.under + dt : 0
    if (wet) this.wash(wet, dt)
    const L = this.clear.list
    const B = this.brown.list
    L.length = B.length = 0
    this.fly = this.fly.filter(f => {
      f.v[1] -= 9.8 * dt
      for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt
      const him = !f.k && Math.hypot(f.p[0] - P[0], f.p[2] - P[2]) < .16 && f.p[1] < top + .06 && f.p[1] > P[1]
      const y = him ? top + .06 : f.y
      if (f.p[1] < y || him) {
        if (f.k || luck.chance(.5)) return false
        const a = luck.f() * 6.283
        const v = .25 + luck.f() * .5
        f.k = 1
        f.y = him ? P[1] + .06 : f.y
        f.p[1] = y + .004
        f.v = [Math.cos(a) * v, .4 + luck.f() * .7, Math.sin(a) * v]
        if (him) {
          for (const i of [0, 2]) f.p[i] = P[i] + (f.v[i] / v) * .19
        }
        return true
      }
      ;(f.b ? B : L).push([f.p[0], f.p[1], f.p[2], f.k ? .0022 : .0014, f.k ? .0024 : Math.min(.085, -f.v[1] * .015)])
      return true
    })
    if (L.length > 300) L.length = 300
    if (B.length > 180) B.length = 180
    for (const h of [this.clear, this.brown]) {
      if (h.list.length || h.g.instanceCount) h.sync(O)
    }
  }

  wash(r, dt) {
    const g = this.g
    const s = g.save
    const say = (t, l = 6) => g.ui.say(t, l)
    const hot = r.hot && r.t > WARM
    const w = s.warmth
    s.soak = 1
    if (hot) {
      s.warmth = Math.max(w, Math.min(94, w + dt * 1.1))
    } else {
      s.warmth = Math.max(8, w - dt * (r.hot ? .15 : .5))
    }
    // face up, mouth open
    if (g.pl.pitch > .6 && r.t > RUST && s.water < 90) {
      s.water = Math.min(100, s.water + dt * 6)
    }
    if (!r.told && this.under > .4) {
      r.told = 1
      if (r.t < RUST) {
        say('Brown. You should have waited a moment.', 4)
      } else if (!r.hot) say('Cold. Every thought you had is gone.', 4)
    }
    if (hot && !r.warm && this.under > 2) {
      r.warm = 1
      if (!s.felt.shower) {
        s.felt.shower = 1
        say('Hot water. For a moment you forget to listen for anything.', 7)
      } else if (luck.chance(.5)) {
        say(
          pick(['Your shoulders come down from your ears.', 'The water at your feet is grey, and then it is not.',
            'You stay longer than you need to.']),
          5
        )
      }
    }
    if (this.under > 5 && !r.clean) {
      r.clean = 1
      g.tally('washed')
      s.rest = Math.min(100, s.rest + (hot ? 4 : 1))
      if (s.soil) {
        s.soil = 0
        say('It runs down the drain, all of it. You start again from the beginning.', 6)
      }
    }
  }
}
