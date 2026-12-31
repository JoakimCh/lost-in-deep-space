// Rain under a roof: the pipes over the great garden still open on their own timer. Drops are recycled in a box around
// him.
import { MATERIAL } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('rain')
const DRY = 170
const WET = 75
const RADIUS = 5

export class Rain {
  constructor(renderer, world, player, audio) {
    Object.assign(this, { renderer, world, player, audio, strength: 0, soundWait: 0, time: DRY - 25 })
    const geo = start(61)
    geo.set(MATERIAL.GLOW, [.34, .38, .4], { rust: 0, grow: 0, variant: 1 }).box(0, 0, 0, .005, .36, .005, 0)
    this.herd = new Herd(renderer, 'i', [140, 260, 420, 600][renderer.tier.life], inst(geo, []))
  }

  update(dt, room) {
    const loaded = room?.type === 'arbor' && this.world.rooms.get(room.id)
    const pos = this.player.pos
    const list = this.herd.list
    if (!loaded) {
      this.strength = 0
      if (list.length) {
        list.length = 0
        this.herd.sync(this.renderer.origin)
      }
      return
    }
    this.time = (this.time + dt) % (DRY + WET)
    const was = this.time > DRY
    this.strength += Math.sign(was - this.strength) * Math.min(Math.abs(was - this.strength), dt / 6)
    if (was && !this.was) this.audio.creak([pos[0], loaded.origin[1] + 16, pos[2]])
    this.was = was
    const origin = loaded.origin
    const size = loaded.size
    const top = pos[1] + 7
    const put = (drop, y) => {
      drop.pos = [pos[0] + (luck.random() * 2 - 1) * RADIUS, y, pos[2] + (luck.random() * 2 - 1) * RADIUS]
      drop.speed = 0
      drop.size = .6 + luck.random() * .7
      drop.id = 0
      drop.phase = 0
      drop.yaw = 0
      return drop
    }
    const want = Math.round(this.herd.max * this.strength)
    while (list.length < want) list.push(put({}, origin[1] + luck.random() * 8))
    if (list.length > want) list.length = want
    for (const drop of list) {
      drop.pos[1] -= dt * 8.5
      if (drop.pos[1] < origin[1] + .1 || Math.abs(drop.pos[0] - pos[0]) > RADIUS ||
        Math.abs(drop.pos[2] - pos[2]) > RADIUS)
      {
        put(drop, top - luck.random())
      }
      if (drop.pos[0] < origin[0] + .5 || drop.pos[2] < origin[2] + .5 || drop.pos[0] > origin[0] + size[0] - .5 ||
        drop.pos[2] > origin[2] + size[2] - .5)
      {
        drop.size = 0
      } else if (Math.hypot(drop.pos[0] - pos[0], drop.pos[2] - pos[2]) < 1.1) drop.pos[0] += 2.4
    }
    this.herd.sync(this.renderer.origin)
    if (this.strength > .05 && (this.soundWait -= dt) < 0) {
      this.soundWait = 1.2
      this.audio.noise(null, .13 * this.strength, 2.8, 2300, .35, 'bandpass', .3, .9)
      this.audio.noise(null, .06 * this.strength, 2.8, 420, .5, 'lowpass', .3, .9)
    }
  }
}
