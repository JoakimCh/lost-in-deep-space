import { luckOf } from '../lib/chance.js'

const luck = luckOf('dive')
// Deep water: breath, what one sees and hears down there, and the sounds of getting in and out. How he moves is
// Player.swims.
const HOLD = 32 // seconds from full lungs to empty, swimming calmly

export class Dive {
  constructor(game) {
    this.g = game
    this.k = 0
    this.was = 0
    this.out = 0
    this.warn = 0
  }

  update(dt, surf, clear) {
    const g = this.g
    const s = g.save
    const P = g.pl
    const A = g.audio
    const eye = P.p[1] + P.h
    const on = surf !== undefined && eye < surf - .03 && !g.dead
    s.breath ??= 100
    if (P.dip) {
      P.dip = 0
      A.slosh(1.6)
      A.noise(null, .16, .5, 900, .6, 'lowpass', .4, .02, 240)
    }
    if (P.pull) {
      if (P.pull === 1) {
        A.slosh(.55)
      } else {
        A.noise(null, .05, .7, 210, .7, 'lowpass', .2, .2, 120)
      }
      P.pull = 0
    }
    if (on !== !!this.was) {
      this.was = on
      A.under(on)
      if (on) {
        A.noise(null, .14, .6, 700, .6, 'lowpass', .3, .02, 160)
      } else {
        A.slosh(1)
        if (s.breath < 65) {
          A.noise(null, .1 + (65 - s.breath) * .002, .75, 1250, .9, 'bandpass', .15, .16, 700)
        }
        this.warn = 0
      }
    }
    if (!g.paused) {
      s.breath = on
        ? Math.max(0, s.breath - dt * 100 / HOLD * (P.moving > 1.4 ? 1.35 : 1))
        : Math.min(100, s.breath + dt * 32)
      if (on && s.breath < 34 && !this.warn) {
        this.warn = 1
        g.ui.say('Your chest wants to breathe. Up.', 4)
      }
      if (on && s.breath <= 0 && this.warn < 2) {
        this.warn = 2
        g.ui.say('Air. Now.', 4)
        this.t = 0
      }
      if (on && (this.bub = (this.bub || 0) - dt) < 0) {
        this.bub = 1.6 + luck.f() * 2.4
        for (let i = 0; i < 3; i++) {
          A.tone(null, .02, .07, 340 + luck.f() * 300, 620 + luck.f() * 500, 'sine', .3, .01, i * .07)
        }
      }
      if (P.swim && !s.felt.swim) {
        s.felt.swim = 1
        g.ui.say(
          clear
            ? 'Your feet leave the bottom. So you can swim. Good to know.'
            : 'The floor is gone. You can swim, it turns out. The cold does not care.',
          6
        )
      }
    }
    this.k += ((on ? 1 : 0) - this.k) * Math.min(1, dt * 14)
    const E = g.R.env
    E.under = this.k * (clear ? .7 : 1)
    if (on) E.fog = clear ? .05 : .34
  }

  get choking() {
    return this.was && this.g.save.breath <= 0
  }
}
