import { luckOf } from '../lib/chance.js'

const luck = luckOf('dive')
// Deep water: breath, what one sees and hears down there, and the sounds of getting in and out. How he moves is
// Player.swims.
const HOLD = 32 // seconds from full lungs to empty, swimming calmly

export class Dive {
  constructor(game) {
    this.game = game
    this.depth = 0
    this.was = 0
    this.out = 0
    this.warn = 0
  }

  update(dt, surf, clear) {
    const game = this.game
    const save = game.save
    const player = game.player
    const audio = game.audio
    const eye = player.pos[1] + player.height
    const was = surf !== undefined && eye < surf - .03 && !game.dead
    save.breath ??= 100
    if (player.dip) {
      player.dip = 0
      audio.slosh(1.6)
      audio.noise(null, .16, .5, 900, .6, 'lowpass', .4, .02, 240)
    }
    if (player.pull) {
      if (player.pull === 1) {
        audio.slosh(.55)
      } else {
        audio.noise(null, .05, .7, 210, .7, 'lowpass', .2, .2, 120)
      }
      player.pull = 0
    }
    if (was !== !!this.was) {
      this.was = was
      audio.under(was)
      if (was) {
        audio.noise(null, .14, .6, 700, .6, 'lowpass', .3, .02, 160)
      } else {
        audio.slosh(1)
        if (save.breath < 65) {
          audio.noise(null, .1 + (65 - save.breath) * .002, .75, 1250, .9, 'bandpass', .15, .16, 700)
        }
        this.warn = 0
      }
    }
    if (!game.paused) {
      save.breath = was
        ? Math.max(0, save.breath - dt * 100 / HOLD * (player.moving > 1.4 ? 1.35 : 1))
        : Math.min(100, save.breath + dt * 32)
      if (was && save.breath < 34 && !this.warn) {
        this.warn = 1
        game.ui.say('Your chest wants to breathe. Up.', 4)
      }
      if (was && save.breath <= 0 && this.warn < 2) {
        this.warn = 2
        game.ui.say('Air. Now.', 4)
        this.time = 0
      }
      if (was && (this.bub = (this.bub || 0) - dt) < 0) {
        this.bub = 1.6 + luck.random() * 2.4
        for (let i = 0; i < 3; i++) {
          audio.tone(null, .02, .07, 340 + luck.random() * 300, 620 + luck.random() * 500, 'sine', .3, .01, i * .07)
        }
      }
      if (player.swim && !save.felt.swim) {
        save.felt.swim = 1
        game.ui.say(
          clear
            ? 'Your feet leave the bottom. So you can swim. Good to know.'
            : 'The floor is gone. You can swim, it turns out. The cold does not care.',
          6
        )
      }
    }
    this.depth += ((was ? 1 : 0) - this.depth) * Math.min(1, dt * 14)
    const env = game.renderer.env
    env.under = this.depth * (clear ? .7 : 1)
    if (was) env.fog = clear ? .05 : .34
  }

  get choking() {
    return this.was && this.game.save.breath <= 0
  }
}
