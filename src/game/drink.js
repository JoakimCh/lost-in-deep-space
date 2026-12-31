// Drink, and what it does when it has become a habit. save.dr: { d 0-100 how much his body counts on it, t ship hours
// since it last had any, n withdrawals behind him, at hour of the fit, seds and vits: until which hour they work }
// The hours are the real ones (hands from 6 h, fits 12 to 48, delirium on the second or third day, over after about
// four), and so are the ways out: smaller and rarer drinks, or sedatives, vitamins, water, warmth and sleep.
// Each withdrawal is worse than the one before. Drinking can kill him at one end, stopping at the other, and there is
// always a warning first.
import { poseFor, walkerGeo } from '../ship/walker.js'
import { Herd } from './fauna.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('drink')
const cl = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v))
const pick = a => luck.pick(a)
const ramp = (t, a, b) => cl((t - a) / (b - a), 0, 1)
const HOOK = 45
const OVER = 100

export class Drink {
  constructor(game) {
    this.g = game
    this.shake = 0
    this.next = 30
    this.ghost = null
    this.drain = 0
    this.wait = 0
  }

  get st() {
    return this.g.save.dr ||= { d: 0, t: 0, n: 0 }
  }

  // his body is asking for it
  get on() {
    const q = this.g.save.dr
    return !!q && q.bad > 0 && q.t > 4
  }

  has(k) {
    return (this.st[k] || 0) > this.g.save.hours
  }

  // ---- what he takes. True: not this time
  refuse(k) {
    const g = this.g
    const s = g.save
    const v = s.drunk || 0
    const sure = this.sure === k && g.t < this.till
    const ask = t => {
      this.sure = k
      this.till = g.t + 40
      g.ui.say(t, 8)
      return true
    }
    if (k === 'booze' && !sure && (v > 58 || v > 25 && this.has('seds'))) {
      return ask(
        this.has('seds')
          ? 'There are sedatives in you. The two together can stop your breathing.\nYou hold the bottle. You can still put it down.'
          : 'One more on top of what is in you could stop your breathing.\nYou hold the bottle. You can still put it down.'
      )
    }
    if (k === 'seds' && !sure && v > 25) {
      return ask(
        'NOT WITH ALCOHOL, it says, twice. The two together can stop your breathing.\nWait until you are sober. Or do not, and find out.'
      )
    }
    return false
  }

  bottle() { // called before the drink has gone to his head
    const g = this.g
    const s = g.save
    const q = this.st
    const v = s.drunk || 0
    const ill = this.on
    this.risk(v > 58 ? (v - 48) / 60 : 0, 'booze')
    q.d = cl(q.d + (q.d > HOOK && q.t > 4 ? 3 : 11))
    if (ill) {
      this.calm()
      after(
        () =>
          g.ui.say(
            pick(['Your hands stop shaking before the bottle is empty. That is how you know.',
              'It gets quiet. You have bought yourself a few hours.',
              'The shaking stops. You tell yourself it was the cold.']),
            7
          ),
        600
      )
    }
  }

  risk(p, why) {
    const g = this.g
    if (this.has('seds')) p += .4
    if (g.save.safe || luck.f() >= p) return
    after(() => {
      if (!g.dead) g.death.go(why === 'booze' && !this.has('seds') ? 'booze' : 'mix')
    }, 1100)
  }

  seds() {
    const g = this.g
    const s = g.save
    const q = this.st
    const v = s.drunk || 0
    if (v > 25) this.risk(v / 100 - .1, 'mix')
    const twice = this.has('seds')
    q.seds = s.hours + 12
    g.tally('seds')
    if (twice) {
      g.ui.say('That was the second one. Your knees go first.', 6)
      s.rest = Math.min(s.rest, .3)
      return
    }
    s.rest = cl(s.rest - 12)
    g.ui.say(
      this.on
        ? 'It takes half an hour. Then your hands belong to you again.\nRest now. Drink water. This will hold for twelve hours.'
        : 'The ship moves a little further away. You did not need that, and you liked it.',
      8
    )
    if (this.on) this.calm()
  }

  vits() {
    const g = this.g
    this.st.vits = g.save.hours + 30
    g.ui.say(
      this.st.d > HOOK
        ? 'Thiamine, says the label. It keeps a drinker’s brain in one piece while he stops.'
        : 'It tastes of yeast and good intentions.',
      7
    )
  }

  calm() {
    this.shake = 0
    this.ghost = null
    this.wait = 0
  }

  // ---- the hours go by
  update(dt) {
    const g = this.g
    const s = g.save
    const q = s.dr
    const H = s.hours
    const h = this.H === undefined ? 0 : cl(H - this.H, 0, 12)
    this.H = H
    this.drain = 0
    if (!q) return this.shake = 0
    if ((s.drunk || 0) > 10) {
      q.t = 0
      q.at = q.fit = q.said = 0
      q.bad = 0
    } else {
      q.t += h * (this.has('seds') ? 1.5 : 1)
    }
    const was = q.d
    q.d = cl(q.d - h * (q.bad ? .3 : .9))
    if (was < 32 && q.d >= 32 || !q.know && q.d > 32) {
      q.know = 1
      g.ui.say('You notice that you know how many bottles are left, and where.', 7)
    }
    if (q.know < 2 && q.d > HOOK) {
      q.know = 2
      after(
        () =>
          g.ui.say(
            'You used to drink to feel good. Now you drink to feel normal.\nStopping all at once could be dangerous. A little less each time is safer.',
            10
          ),
        9000
      )
    }
    if (q.d < 20) q.know = 0
    if (!q.bad) {
      if (q.d > HOOK && q.t > 4) {
        q.bad = cl((q.d - HOOK) / 50 + .15 * q.n + .08, 0, 1.4)
        q.at = 14 + luck.f() * 22
        q.fit = 0
        q.said = 0
      } else {
        this.shake = 0
        return
      }
    }
    const t = q.t
    const B = q.bad
    const seds = this.has('seds')
    const end = B > .5 ? OVER : 56
    const worst = B > .55 ? ramp(t, 48, 58) * (1 - ramp(t, 88, OVER)) : 0
    const a = ramp(t, 5, 18) * (1 - ramp(t, end - 20, end)) * Math.min(1, .45 + B * .6) * (seds ? .15 : 1)
    this.shake += (a - this.shake) * Math.min(1, dt * .5)
    s.water = cl(s.water - h * 2.4 * a)
    s.rest = cl(s.rest - h * 1.5 * a)
    const say = (n, x, f) => {
      if ((q.said || 0) < n) {
        q.said = n
        g.ui.say(f, x)
      }
    }
    if (worst > 0) {
      say(3, 11, seds
        ? 'You are burning up. The pills keep the worst of it on the other side of the door.'
        : 'You have a fever. You cannot say what this ship is called.\nThis is the part that kills people. Water. Warmth. Rest. Sedatives, or a drink.')
    } else if (t > 13) {
      say(2, 9,
        'You are soaked with sweat, and everything is too loud.\nDo not trust everything you see. Sedatives would help. So would a drink, and that is the trouble.')
    } else {
      say(1, 9, 'Your hands are shaking. You know what would stop it.')
    }
    if (worst > 0) {
      this.drain = worst * B * (1 + (s.water < 40) + (s.warmth < 40) + (s.rest < 25) + (s.food < 25) * .5) * 1.25 *
        (seds ? .2 : 1) * (this.has('vits') ? .65 : 1)
    }
    if (!q.fit && B > .35 && t > q.at && t < 50) {
      if (seds) {
        q.at = t + 6
      } else if (!this.wait) {
        this.wait = 22
        g.ui.say(
          'Your jaw is locked. There is a taste of metal, and the light has edges.\nSit down. Take something, now.',
          8
        )
      } else if ((this.wait -= dt) <= 0) {
        q.fit = 1
        this.wait = 0
        this.seizure(B)
      }
    } else {
      this.wait = 0
    }
    if (t > end) {
      q.bad = 0
      q.d = Math.min(q.d, 12)
      q.n++
      q.t = 0
      this.calm()
      g.tally('dry')
      g.ui.say(
        q.n === 1
          ? 'You wake up inside your own head, and it is quiet in there.\nYou hold out your hands. They are just hands.'
          : 'It is over. It was worse than the last time. It will be worse the next.',
        10
      )
      return
    }
    if (t > 11 && B > .2 && !seds && (this.next -= dt) < 0) {
      this.next = (24 + luck.f() * 46) * (worst > .3 ? .55 : 1)
      this.see(worst)
    }
    this.watch(dt)
  }

  seizure(B) {
    const g = this.g
    const s = g.save
    const P = g.pl.p
    if (g.dead || g.paused) return
    if (g.pl.swim) return g.death.go('drown')
    const near = g.walkers.list.some(a =>
      a.st !== 'dead' && Math.hypot(a.p[0] - P[0], a.p[1] - P[1], a.p[2] - P[2]) < 12
    )
    g.paused = true
    g.fadeTo = 1
    g.shake = 1.4
    g.audio.thud(null)
    g.tally('fits')
    for (let i = 0; i < 9; i++) {
      after(() => g.audio.noise(null, .12, .09, 260, .9, 'lowpass', .1, .01), 200 + i * 170 + luck.f() * 60)
    }
    after(() => {
      g.paused = false
      if (!s.safe) s.health = cl(s.health - 16 - 14 * B)
      s.soil = Math.max(s.soil || 0, 1)
      s.soilAt = s.hours
      s.pee = 0
      if (s.health < 1 || near && !s.safe && luck.chance(.5)) {
        if (s.health >= 1) {
          g.death.struck('walker')
          return g.death.go('walker')
        }
        return g.death.go('fit')
      }
      s.hours += .4
      s.rest = Math.min(s.rest, 22)
      g.store()
      g.fadeTo = 0
      g.ui.say(
        'You are on the floor. You have bitten your tongue, and your trousers are wet.\nTime is missing. It can happen again. Find sedatives.',
        10
      )
    }, 3000)
  }

  // ---- what is not there. The tracker never shows any of it
  see(bad) {
    const g = this.g
    const A = g.audio
    const P = g.pl.p
    const back = g.pl.yaw + Math.PI + (luck.f() - .5) * 1.6
    const at = d => [P[0] - Math.sin(back) * d, P[1] + .5, P[2] - Math.cos(back) * d]
    const k = luck.f()
    if (k < .42 && this.appear()) return
    if (k < .55) return A.croak(at(8), 1)
    if (k < .7) {
      return [0, 560, 1130, 1660].forEach((t, i) => after(() => A.tread(at(9 - i * 1.7), .6, .8), t))
    }
    if (k < .8) return A.breath(at(1.2), 1)
    g.ui.say(
      pick(['There is something walking on your arms. You look. Skin.',
        'Somebody says your name, quite kindly, from inside the wall.',
        'The rivets are moving. They stop when you count them.', 'It smells of bread.', ...bad > .3
        ? ['Your mother is standing by the door with your coat. There is a coat. There is no door.',
          'You explain to a chair that you are very sorry. It takes it well.',
          'The floor is full of small black dogs. You step over them for a while.']
        : []]),
      6
    )
  }

  appear() { // at the far end of what he looks at, for as long as he looks
    const g = this.g
    const P = g.pl
    const w = g.w
    const e = [P.p[0], P.p[1] + 1.2, P.p[2]]
    const d = [-Math.sin(P.yaw), 0, -Math.cos(P.yaw)]
    const l = Math.min(17, w.ray(e, d, 22)[0] - 1.1)
    if (l < 7.5 || P.swim || g.sit || g.walkers.near(30)) return false
    const p = [e[0] + d[0] * l, P.p[1], e[2] + d[2] * l]
    if (!w.solid(p, .2, p[1] - .3, p[1] + .05, this.buf ||= []).length) return false
    this.ghost = { p, yaw: Math.atan2(P.p[0] - p[0], P.p[2] - p[2]), t: 0 }
    this.herd ||= new Herd(g.R, 'w', 1, walkerGeo('pale', g.R.t.low), poseFor('pale'))
    return true
  }

  watch(dt) {
    const q = this.ghost
    const P = this.g.pl
    if (!q) return
    q.t += dt
    const x = q.p[0] - P.p[0]
    const z = q.p[2] - P.p[2]
    const l = Math.hypot(x, z)
    const c = (-Math.sin(P.yaw) * x - Math.cos(P.yaw) * z) / l
    if (c < .5 && q.t > .5 || l < 5.5 || q.t > 14) {
      this.ghost = null
      if (l < 5.5 && !this.g.save.felt.unreal) {
        this.g.save.felt.unreal = 1
        this.g.ui.say('You blink. There is a pipe, and a coat, and nobody in it.', 6)
      }
    }
  }

  look(cam) {
    const H = this.herd
    const q = this.ghost
    const g = this.g
    const a = g.paused ? 0 : this.shake
    if (H) {
      H.g.instanceCount = q ? 1 : 0
      H.mesh.visible = !!q
      if (q) {
        const O = g.R.O
        H.ip.array.set([q.p[0] - O[0], q.p[1] + .005, q.p[2] - O[2], q.yaw], 0)
        H.ia.array.set([1, 0, Math.sin(q.t * .7) * .25 + 4 * Math.round(.12 * 16), 0], 0)
        H.ip.touch()
        H.ia.touch()
      }
    }
    if (a > .02) {
      const t = g.t
      cam.rotation.x += (Math.sin(t * 57) * .6 + Math.sin(t * 41 + 1)) * .0014 * a
      cam.rotation.y += (Math.sin(t * 49 + 2) * .7 + Math.sin(t * 63)) * .0014 * a
      cam.updateMatrixWorld()
    }
  }

  get state() {
    const q = this.g.save.dr
    if (!q) return []
    return this.on
      ? [
        this.has('seds')
          ? 'Sedated. The shaking is held off'
          : q.t > 48 && q.bad > .55
          ? 'Delirious, and burning'
          : q.t > 13
          ? 'In withdrawal, badly'
          : 'Shaking. You need a drink, or sedatives'
      ]
      : q.d > HOOK
      ? ['You need a drink every day. Less each time is the way out']
      : []
  }
}
