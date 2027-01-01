// The fountains that still hold water (use 'spring' in ship/town.js: two bowls on a stem, radius = the basin). They run
// where the room has power and the pumps have pressure: threads of drops from rim to rim,
// each drop worked out from the clock alone, so nothing is simulated or kept.
import { MATERIAL } from '../ship/geo.js'
import { Bits } from './drips.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('fountain')
// from which rim, how high, down to where, how many threads, drops in each
const RUNS = [[.35, 2, 1.5, 11, 8], [.73, 1.45, .44, 17, 11]]
const pick = choices => luck.pick(choices)

export class Fountains {
  constructor(game) {
    this.game = game
    this.soundWait = 0
    this.bits = new Bits(game.renderer, 320,
      game =>
        game.set(MATERIAL.CERAMIC, [1.3, 1.4, 1.42], { rust: 0, grow: 0, variant: 2 }).blob(0, 0, 0, 1, 1, 1, 6, 0))
  }

  runs(loaded) {
    return this.game.save.ship.water >= 4 && (loaded.live || loaded.lampsW.some(lamp => lamp.burns && lamp.reach >= 4))
  }

  target(u) {
    const game = this.game
    const save = game.save
    const on = this.runs(u.room)
    return {
      label: 'Drink',
      sub: on ? '' : 'It stands still',
      act: () => {
        save.water = Math.min(100, save.water + 35)
        game.tally('drunk')
        game.audio.noise(u.worldPos, .16, .9, 900, .8, 'bandpass', .4, .1)
        game.ui.say(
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
    const game = this.game
    const pos = game.player.pos
    const list = this.bits.list
    const origin = game.renderer.origin
    const moment = game.renderer.time
    list.length = 0
    let u = null
    let best = 26
    for (const room of game.world.rooms.values()) {
      for (const use of room.uses) {
        if (use.type === 'spring' && this.runs(room)) {
          const distance = Math.hypot(use.worldPos[0] - pos[0], use.worldPos[2] - pos[2])
          if (distance < best && Math.abs(use.worldPos[1] - pos[1]) < 8) {
            best = distance
            u = use
          }
        }
      }
    }
    if (u) {
      const [x, , z] = u.worldPos
      const y0 = u.room.origin[1]
      const few = game.audio.phone
      if (game.world.visible.has(u.room.id)) {
        for (const [rimRadius, top, low, threads, drops] of RUNS) {
          const fall = Math.sqrt((top - low) / 4.9)
          for (let i = 0; i < threads; i++) {
            if (few && i & 1) continue
            const turn = i / threads * 6.283 + Math.sin(i * 7.3) * .13
            const thin = .75 + .25 * Math.sin(moment * (1.1 + i * .13) + i * 4)
            for (let index = 0; index < drops; index++) {
              const innerFall = (moment / fall + index / drops + i * .37) % 1
              const time = innerFall * fall
              const ring = rimRadius + .16 * time + Math.sin(moment * 9 + i * 3 + index) * .004
              list.push([x + Math.cos(turn) * ring, y0 + top - 4.9 * time * time, z + Math.sin(turn) * ring,
                .0042 * thin * (1 - innerFall * .4), Math.min(.1, .02 + time * .2)])
            }
            if (low < 1) {
              const innerFall = (moment / .24 + i * .61) % 1
              const angle = i * 2.4 + Math.floor(moment / .24 + i * .61) * 1.9
              const time = innerFall * .24
              const ring = rimRadius + .16 * fall
              list.push([x + Math.cos(turn) * ring + Math.cos(angle) * time * .4,
                y0 + low + 1.2 * time - 4.9 * time * time, z + Math.sin(turn) * ring + Math.sin(angle) * time * .4,
                .0035, .0035])
            }
          }
        }
      }
      if ((this.soundWait -= dt) < 0) {
        this.soundWait = .7
        const pos = [x, y0 + .5, z]
        game.audio.noise(pos, .15, 1.6, 1500 + luck.random() * 500, .5, 'bandpass', .5, .4)
        if (luck.chance(.6)) {
          const pitch = 420 + luck.random() * 420
          game.audio.tone(pos, .035, .09, pitch, pitch * 1.7, 'sine', .7, .004)
        }
      }
    }
    if (list.length || this.bits.geometry.instanceCount) this.bits.sync(origin)
  }
}
