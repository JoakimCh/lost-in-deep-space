// Drink, and what it does when it has become a habit. save.drinking: { habit 0-100: how much his body counts on it,
// time: ship hours since it last had any, times: withdrawals behind him, at: hour of the fit, seds and vits: until
// which hour they work } The hours are the real ones (hands from 6 h, fits 12 to 48, delirium on the second or third
// day, over after about four), and so are the ways out: smaller and rarer drinks, or sedatives, vitamins, water, warmth
// and sleep. Each withdrawal is worse than the one before. Drinking can kill him at one end, stopping at the other, and
// there is always a warning first.
import { poseFor, walkerGeo } from '../ship/walker.js'
import { Herd } from './fauna.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('drink')
const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value))
const pick = list => luck.pick(list)
const ramp = (value, low, high) => clamp((value - low) / (high - low), 0, 1)
const HOOK = 45
const OVER = 100

export class Drink {
  constructor(game) {
    this.game = game
    this.shake = 0
    this.next = 30
    this.ghost = null
    this.drain = 0
    this.wait = 0
  }

  get drinking() {
    return this.game.save.drinking ||= { habit: 0, time: 0, times: 0 }
  }

  // his body is asking for it
  get on() {
    const drinking = this.game.save.drinking
    return !!drinking && drinking.bad > 0 && drinking.time > 4
  }

  has(kind) {
    return (this.drinking[kind] || 0) > this.game.save.hours
  }

  // ---- what he takes. True: not this time
  refuse(kind) {
    const game = this.game
    const save = game.save
    const drunk = save.drunk || 0
    const sure = this.sure === kind && game.elapsed < this.till
    const ask = text => {
      this.sure = kind
      this.till = game.elapsed + 40
      game.ui.say(text, 8)
      return true
    }
    if (kind === 'booze' && !sure && (drunk > 58 || drunk > 25 && this.has('seds'))) {
      return ask(
        this.has('seds')
          ? 'There are sedatives in you. The two together can stop your breathing.\nYou hold the bottle. You can still put it down.'
          : 'One more on top of what is in you could stop your breathing.\nYou hold the bottle. You can still put it down.'
      )
    }
    if (kind === 'seds' && !sure && drunk > 25) {
      return ask(
        'NOT WITH ALCOHOL, it says, twice. The two together can stop your breathing.\nWait until you are sober. Or do not, and find out.'
      )
    }
    return false
  }

  bottle() { // called before the drink has gone to his head
    const game = this.game
    const save = game.save
    const drinking = this.drinking
    const drunk = save.drunk || 0
    const ill = this.on
    this.risk(drunk > 58 ? (drunk - 48) / 60 : 0, 'booze')
    drinking.habit = clamp(drinking.habit + (drinking.habit > HOOK && drinking.time > 4 ? 3 : 11))
    if (ill) {
      this.calm()
      after(
        () =>
          game.ui.say(
            pick(['Your hands stop shaking before the bottle is empty. That is how you know.',
              'It gets quiet. You have bought yourself a few hours.',
              'The shaking stops. You tell yourself it was the cold.']),
            7
          ),
        600
      )
    }
  }

  risk(risk, why) {
    const game = this.game
    if (this.has('seds')) risk += .4
    if (game.save.safe || luck.random() >= risk) return
    after(() => {
      if (!game.dead) game.death.go(why === 'booze' && !this.has('seds') ? 'booze' : 'mix')
    }, 1100)
  }

  seds() {
    const game = this.game
    const save = game.save
    const drinking = this.drinking
    const drunk = save.drunk || 0
    if (drunk > 25) this.risk(drunk / 100 - .1, 'mix')
    const twice = this.has('seds')
    drinking.seds = save.hours + 12
    game.tally('seds')
    if (twice) {
      game.ui.say('That was the second one. Your knees go first.', 6)
      save.rest = Math.min(save.rest, .3)
      return
    }
    save.rest = clamp(save.rest - 12)
    game.ui.say(
      this.on
        ? 'It takes half an hour. Then your hands belong to you again.\nRest now. Drink water. This will hold for twelve hours.'
        : 'The ship moves a little further away. You did not need that, and you liked it.',
      8
    )
    if (this.on) this.calm()
  }

  vits() {
    const game = this.game
    this.drinking.vits = game.save.hours + 30
    game.ui.say(
      this.drinking.habit > HOOK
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
    const game = this.game
    const save = game.save
    const drinking = save.drinking
    const hours = save.hours
    const since = this.lastHour === undefined ? 0 : clamp(hours - this.lastHour, 0, 12)
    this.lastHour = hours
    this.drain = 0
    if (!drinking) return this.shake = 0
    if ((save.drunk || 0) > 10) {
      drinking.time = 0
      drinking.at = drinking.fit = drinking.said = 0
      drinking.bad = 0
    } else {
      drinking.time += since * (this.has('seds') ? 1.5 : 1)
    }
    const was = drinking.habit
    drinking.habit = clamp(drinking.habit - since * (drinking.bad ? .3 : .9))
    if (was < 32 && drinking.habit >= 32 || !drinking.know && drinking.habit > 32) {
      drinking.know = 1
      game.ui.say('You notice that you know how many bottles are left, and where.', 7)
    }
    if (drinking.know < 2 && drinking.habit > HOOK) {
      drinking.know = 2
      after(
        () =>
          game.ui.say(
            'You used to drink to feel good. Now you drink to feel normal.\nStopping all at once could be dangerous. A little less each time is safer.',
            10
          ),
        9000
      )
    }
    if (drinking.habit < 20) drinking.know = 0
    if (!drinking.bad) {
      if (drinking.habit > HOOK && drinking.time > 4) {
        drinking.bad = clamp((drinking.habit - HOOK) / 50 + .15 * drinking.times + .08, 0, 1.4)
        drinking.at = 14 + luck.random() * 22
        drinking.fit = 0
        drinking.said = 0
      } else {
        this.shake = 0
        return
      }
    }
    const time = drinking.time
    const bad = drinking.bad
    const seds = this.has('seds')
    const end = bad > .5 ? OVER : 56
    const worst = bad > .55 ? ramp(time, 48, 58) * (1 - ramp(time, 88, OVER)) : 0
    const strength = ramp(time, 5, 18) * (1 - ramp(time, end - 20, end)) * Math.min(1, .45 + bad * .6) *
      (seds ? .15 : 1)
    this.shake += (strength - this.shake) * Math.min(1, dt * .5)
    save.water = clamp(save.water - since * 2.4 * strength)
    save.rest = clamp(save.rest - since * 1.5 * strength)
    const say = (stage, seconds, text) => {
      if ((drinking.said || 0) < stage) {
        drinking.said = stage
        game.ui.say(text, seconds)
      }
    }
    if (worst > 0) {
      say(3, 11, seds
        ? 'You are burning up. The pills keep the worst of it on the other side of the door.'
        : 'You have a fever. You cannot say what this ship is called.\nThis is the part that kills people. Water. Warmth. Rest. Sedatives, or a drink.')
    } else if (time > 13) {
      say(2, 9,
        'You are soaked with sweat, and everything is too loud.\nDo not trust everything you see. Sedatives would help. So would a drink, and that is the trouble.')
    } else {
      say(1, 9, 'Your hands are shaking. You know what would stop it.')
    }
    if (worst > 0) {
      this.drain = worst * bad *
        (1 + (save.water < 40) + (save.warmth < 40) + (save.rest < 25) + (save.food < 25) * .5) * 1.25 *
        (seds ? .2 : 1) * (this.has('vits') ? .65 : 1)
    }
    if (!drinking.fit && bad > .35 && time > drinking.at && time < 50) {
      if (seds) {
        drinking.at = time + 6
      } else if (!this.wait) {
        this.wait = 22
        game.ui.say(
          'Your jaw is locked. There is a taste of metal, and the light has edges.\nSit down. Take something, now.',
          8
        )
      } else if ((this.wait -= dt) <= 0) {
        drinking.fit = 1
        this.wait = 0
        this.seizure(bad)
      }
    } else {
      this.wait = 0
    }
    if (time > end) {
      drinking.bad = 0
      drinking.habit = Math.min(drinking.habit, 12)
      drinking.times++
      drinking.time = 0
      this.calm()
      game.tally('dry')
      game.ui.say(
        drinking.times === 1
          ? 'You wake up inside your own head, and it is quiet in there.\nYou hold out your hands. They are just hands.'
          : 'It is over. It was worse than the last time. It will be worse the next.',
        10
      )
      return
    }
    if (time > 11 && bad > .2 && !seds && (this.next -= dt) < 0) {
      this.next = (24 + luck.random() * 46) * (worst > .3 ? .55 : 1)
      this.see(worst)
    }
    this.watch(dt)
  }

  seizure(bad) {
    const game = this.game
    const save = game.save
    const pos = game.player.pos
    if (game.dead || game.paused) return
    if (game.player.swim) return game.death.go('drown')
    const near = game.walkers.list.some(walker =>
      walker.state !== 'dead' &&
      Math.hypot(walker.pos[0] - pos[0], walker.pos[1] - pos[1], walker.pos[2] - pos[2]) < 12
    )
    game.paused = true
    game.fadeTo = 1
    game.shake = 1.4
    game.audio.thud(null)
    game.tally('fits')
    for (let i = 0; i < 9; i++) {
      after(() => game.audio.noise(null, .12, .09, 260, .9, 'lowpass', .1, .01), 200 + i * 170 + luck.random() * 60)
    }
    after(() => {
      game.paused = false
      if (!save.safe) save.health = clamp(save.health - 16 - 14 * bad)
      save.soil = Math.max(save.soil || 0, 1)
      save.soilAt = save.hours
      save.pee = 0
      if (save.health < 1 || near && !save.safe && luck.chance(.5)) {
        if (save.health >= 1) {
          game.death.struck('walker')
          return game.death.go('walker')
        }
        return game.death.go('fit')
      }
      save.hours += .4
      save.rest = Math.min(save.rest, 22)
      game.store()
      game.fadeTo = 0
      game.ui.say(
        'You are on the floor. You have bitten your tongue, and your trousers are wet.\nTime is missing. It can happen again. Find sedatives.',
        10
      )
    }, 3000)
  }

  // ---- what is not there. The tracker never shows any of it
  see(bad) {
    const game = this.game
    const audio = game.audio
    const pos = game.player.pos
    const back = game.player.yaw + Math.PI + (luck.random() - .5) * 1.6
    const behind = distance => [pos[0] - Math.sin(back) * distance, pos[1] + .5, pos[2] - Math.cos(back) * distance]
    const roll = luck.random()
    if (roll < .42 && this.appear()) return
    if (roll < .55) return audio.croak(behind(8), 1)
    if (roll < .7) {
      return [0, 560, 1130, 1660].forEach((value, i) => after(() => audio.tread(behind(9 - i * 1.7), .6, .8), value))
    }
    if (roll < .8) return audio.breath(behind(1.2), 1)
    game.ui.say(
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
    const game = this.game
    const player = game.player
    const world = game.world
    const from = [player.pos[0], player.pos[1] + 1.2, player.pos[2]]
    const dir = [-Math.sin(player.yaw), 0, -Math.cos(player.yaw)]
    const length = Math.min(17, world.ray(from, dir, 22)[0] - 1.1)
    if (length < 7.5 || player.swim || game.sit || game.walkers.near(30)) return false
    const pos = [from[0] + dir[0] * length, player.pos[1], from[2] + dir[2] * length]
    if (!world.solid(pos, .2, pos[1] - .3, pos[1] + .05, this.buffer ||= []).length) return false
    this.ghost = { pos, yaw: Math.atan2(player.pos[0] - pos[0], player.pos[2] - pos[2]), time: 0 }
    this.herd ||= new Herd(game.renderer, 'w', 1, walkerGeo('pale', game.renderer.tier.low), poseFor('pale'))
    return true
  }

  watch(dt) {
    const ghost = this.ghost
    const player = this.game.player
    if (!ghost) return
    ghost.time += dt
    const x = ghost.pos[0] - player.pos[0]
    const z = ghost.pos[2] - player.pos[2]
    const distance = Math.hypot(x, z)
    const ahead = (-Math.sin(player.yaw) * x - Math.cos(player.yaw) * z) / distance
    if (ahead < .5 && ghost.time > .5 || distance < 5.5 || ghost.time > 14) {
      this.ghost = null
      if (distance < 5.5 && !this.game.save.felt.unreal) {
        this.game.save.felt.unreal = 1
        this.game.ui.say('You blink. There is a pipe, and a coat, and nobody in it.', 6)
      }
    }
  }

  look(cam) {
    const herd = this.herd
    const ghost = this.ghost
    const game = this.game
    const shake = game.paused ? 0 : this.shake
    if (herd) {
      herd.geometry.instanceCount = ghost ? 1 : 0
      herd.mesh.visible = !!ghost
      if (ghost) {
        const origin = game.renderer.origin
        herd.ip.array.set([ghost.pos[0] - origin[0], ghost.pos[1] + .005, ghost.pos[2] - origin[2], ghost.yaw], 0)
        herd.ia.array.set([1, 0, Math.sin(ghost.time * .7) * .25 + 4 * Math.round(.12 * 16), 0], 0)
        herd.ip.touch()
        herd.ia.touch()
      }
    }
    if (shake > .02) {
      const elapsed = game.elapsed
      cam.rotation.x += (Math.sin(elapsed * 57) * .6 + Math.sin(elapsed * 41 + 1)) * .0014 * shake
      cam.rotation.y += (Math.sin(elapsed * 49 + 2) * .7 + Math.sin(elapsed * 63)) * .0014 * shake
      cam.updateMatrixWorld()
    }
  }

  get state() {
    const drinking = this.game.save.drinking
    if (!drinking) return []
    return this.on
      ? [
        this.has('seds')
          ? 'Sedated. The shaking is held off'
          : drinking.time > 48 && drinking.bad > .55
          ? 'Delirious, and burning'
          : drinking.time > 13
          ? 'In withdrawal, badly'
          : 'Shaking. You need a drink, or sedatives'
      ]
      : drinking.habit > HOOK
      ? ['You need a drink every day. Less each time is the way out']
      : []
  }
}
