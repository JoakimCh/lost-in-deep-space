// The showers. Each cubicle has its own tap (use 'shower' in ship/shower.js: rose = where the water comes out, seen
// from the room). Rust first, then clear water, hot as long as the ship has heat.
// It washes him and warms him, and leaves his clothes wet: there are towels on the changing bench. Some are dead.
// Nothing is saved, they stop by themselves.
import { MATERIAL } from '../ship/geo.js'
import { Bits } from './drips.js'
import { chanceOf, luckOf } from '../lib/chance.js'

const luck = luckOf('showers')
const SMOOTH = { rust: 0, grow: 0, variant: 2 }
const LAST = 90
const RUST = 2.6
const WARM = 6
const pick = choices => luck.pick(choices)

export class Showers {
  constructor(game) {
    this.game = game
    this.on = []
    this.fly = []
    this.under = 0
    this.soundWait = this.far = 0
    const drop = (count, tint) =>
      new Bits(game.renderer, count, game => game.set(MATERIAL.CERAMIC, tint, SMOOTH).blob(0, 0, 0, 1, 1, 1, 6, 0))
    this.clear = drop(300, [1.5, 1.6, 1.62])
    this.brown = drop(180, [.62, .33, .12])
  }

  dead(u) {
    return chanceOf('cold shower', u.room.room.seed, u.number) < (u.room.cond === 'foul' ? .5 : .2)
  }

  target(use) {
    const game = this.game
    const save = game.save
    const audio = game.audio
    const shower = this.on.find(thing => thing.use === use)
    if (shower) {
      return { label: 'Turn it off', sub: shower.hot ? 'Hot' : 'Cold', act: () => {
        audio.clunk(use.worldPos)
        this.stop(shower)
      } }
    }
    return {
      label: 'Turn on the shower',
      sub: save.ship.water < 4 ? 'The pumps have no pressure' : '',
      act: () => {
        audio.clunk(use.worldPos)
        if (save.ship.water < 4 || this.dead(use)) {
          audio.noise(use.worldPos, .1, .8, 300, 1)
          return game.ui.say(
            save.ship.water < 4
              ? 'It coughs up air and one brown drop.'
              : pick(['The tap goes round and round. Nothing is holding on to it any more.',
                'A long sigh out of the rose. No water.']),
            5
          )
        }
        this.on.push({ use, loaded: use.room, time: 0, drops: 0, hot: save.ship.heat >= 25,
          pos: use.rose.map((v, i) => v + use.room.origin[i]) })
      }
    }
  }

  towel(u) {
    const game = this.game
    const save = game.save
    return { label: 'Take a towel', sub: save.soak > .25 ? 'You are dripping' : '', act: () => {
      game.audio.noise(u.worldPos, .12, .5, 1400, .6, 'bandpass', .1, .1)
      if (!(save.soak > .25)) {
        return game.ui.say('Stiff as a board, and clean. It has waited a long time to be useful. You put it back.', 5)
      }
      save.soak = .2
      save.warmth = Math.min(100, save.warmth + 4)
      game.ui.say(
        pick(['Rough as a floor, and dry. Your clothes will manage the rest by themselves.',
          'You rub until the skin burns. Better.']),
        5
      )
    } }
  }

  stop(shower) {
    this.on = this.on.filter(value => value !== shower)
  }

  // the haze round a hot one, drawn by the fog like a burst pipe (steam.js asks for it)
  get plume() {
    const shower = this.on.find(thing => thing.hot && thing.time > WARM && this.game.world.visible.has(thing.loaded.id))
    return shower
      ? { pos: [shower.pos[0], shower.pos[1] - .5, shower.pos[2]], normal: [0, -1, 0],
        strength: .09 * Math.min(1, (shower.time - WARM) / 8) }
      : null
  }

  update(dt) {
    const game = this.game
    const save = game.save
    const pos = game.player.pos
    const top = pos[1] + game.player.height
    const audio = game.audio
    const origin = game.renderer.origin
    let wet = null
    for (const shower of [...this.on]) {
      shower.time += dt
      save.ship.water = Math.max(0, save.ship.water - dt * .05)
      if (game.world.rooms.get(shower.loaded.id) !== shower.loaded) {
        this.stop(shower)
        continue
      }
      if (shower.time > LAST || save.ship.water < 4) {
        this.stop(shower)
        audio.noise(shower.pos, .12, 1.2, 420, 1, 'lowpass', .5, .1, 180)
        if (shower === this.last) game.ui.say('It thins out, spits twice and stops.', 4)
        continue
      }
      if (Math.hypot(pos[0] - shower.pos[0], pos[2] - shower.pos[2]) < .4 && pos[1] < shower.pos[1] &&
        pos[1] > shower.pos[1] - 2.3)
      {
        wet = shower
      }
      const see = game.world.visible.has(shower.loaded.id) &&
        Math.hypot(pos[0] - shower.pos[0], pos[2] - shower.pos[2]) < 14
      shower.drops += dt * (see ? audio.phone ? 110 : 260 : 0)
      for (; shower.drops > 1; shower.drops--) {
        if (this.fly.length > 290) continue
        const angle = luck.random() * 6.283
        const ring = .085 * Math.sqrt(luck.random())
        const x = Math.cos(angle) * ring
        const z = Math.sin(angle) * ring
        const length = luck.random() * dt
        this.fly.push({ pos: [shower.pos[0] + x, shower.pos[1] - 2.4 * length, shower.pos[2] + z],
          velocity: [x * 1.5, -2.4, z * 1.5], y: shower.pos[1] - 1.97, b: shower.time < RUST, life: 0 })
      }
    }
    if ((this.soundWait -= dt) < 0 && this.on.length) {
      this.soundWait = .5
      for (const shower of this.on) {
        audio.noise(shower.pos, .16, 1.1, 2600, .4, 'bandpass', .4, .25)
        audio.noise([shower.pos[0], pos[1] + .2, shower.pos[2]], .1, 1.1, 620, .5, 'lowpass', .4, .25)
      }
    }
    // and it is not only he who hears it
    if ((this.far -= dt) < 0 && this.on.length) {
      this.far = 4
      for (const shower of this.on) game.brood.hear(shower.pos, 6)
    }
    this.last = wet
    this.under = wet ? this.under + dt : 0
    if (wet) this.wash(wet, dt)
    const drops = this.clear.list
    const list = this.brown.list
    drops.length = list.length = 0
    this.fly = this.fly.filter(drop => {
      drop.velocity[1] -= 9.8 * dt
      for (let i = 0; i < 3; i++) drop.pos[i] += drop.velocity[i] * dt
      const him = !drop.life && Math.hypot(drop.pos[0] - pos[0], drop.pos[2] - pos[2]) < .16 &&
        drop.pos[1] < top + .06 && drop.pos[1] > pos[1]
      const y = him ? top + .06 : drop.y
      if (drop.pos[1] < y || him) {
        if (drop.life || luck.chance(.5)) return false
        const angle = luck.random() * 6.283
        const v = .25 + luck.random() * .5
        drop.life = 1
        drop.y = him ? pos[1] + .06 : drop.y
        drop.pos[1] = y + .004
        drop.velocity = [Math.cos(angle) * v, .4 + luck.random() * .7, Math.sin(angle) * v]
        if (him) {
          for (const i of [0, 2]) drop.pos[i] = pos[i] + (drop.velocity[i] / v) * .19
        }
        return true
      }
      ;(drop.b ? list : drops).push([drop.pos[0], drop.pos[1], drop.pos[2], drop.life ? .0022 : .0014,
        drop.life ? .0024 : Math.min(.085, -drop.velocity[1] * .015)])
      return true
    })
    if (drops.length > 300) drops.length = 300
    if (list.length > 180) list.length = 180
    for (const herd of [this.clear, this.brown]) {
      if (herd.list.length || herd.geometry.instanceCount) herd.sync(origin)
    }
  }

  wash(shower, dt) {
    const game = this.game
    const save = game.save
    const say = (text, seconds = 6) => game.ui.say(text, seconds)
    const hot = shower.hot && shower.time > WARM
    const warmth = save.warmth
    save.soak = 1
    if (hot) {
      save.warmth = Math.max(warmth, Math.min(94, warmth + dt * 1.1))
    } else {
      save.warmth = Math.max(8, warmth - dt * (shower.hot ? .15 : .5))
    }
    // face up, mouth open
    if (game.player.pitch > .6 && shower.time > RUST && save.water < 90) {
      save.water = Math.min(100, save.water + dt * 6)
    }
    if (!shower.told && this.under > .4) {
      shower.told = 1
      if (shower.time < RUST) {
        say('Brown. You should have waited a moment.', 4)
      } else if (!shower.hot) say('Cold. Every thought you had is gone.', 4)
    }
    if (hot && !shower.warm && this.under > 2) {
      shower.warm = 1
      if (!save.felt.shower) {
        save.felt.shower = 1
        say('Hot water. For a moment you forget to listen for anything.', 7)
      } else if (luck.chance(.5)) {
        say(
          pick(['Your shoulders come down from your ears.', 'The water at your feet is grey, and then it is not.',
            'You stay longer than you need to.']),
          5
        )
      }
    }
    if (this.under > 5 && !shower.clean) {
      shower.clean = 1
      game.tally('washed')
      save.rest = Math.min(100, save.rest + (hot ? 4 : 1))
      if (save.soil) {
        save.soil = 0
        say('It runs down the drain, all of it. You start again from the beginning.', 6)
      }
    }
  }
}
