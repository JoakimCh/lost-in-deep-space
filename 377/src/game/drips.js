// Drops that gather on whatever hangs lowest above a leak, let go, and land with a ring in the water and a sound from
// that very place. Where they are: src/ship/leak.js
import { pose } from '../render/poses.js'

import { MATERIAL } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('drips')
// a: width, height
const POSE = pose(
  'fn posedrop(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { return mix(p * a.xyx + ip.xyz, p, isN); }'
)
const inst = geo => toGeometry(geo.finish(), new Float32Array(geo.vertexCount * 4))

export class Bits extends Herd {
  constructor(renderer, max, draw) {
    const geo = start(318)
    draw(geo)
    super(renderer, 'd', max, inst(geo), POSE)
  }

  sync(origin) {
    crowd(this, this.list, (one, places, poses, i) => {
      four(places, i, one[0] - origin[0], one[1], one[2] - origin[2], 0)
      four(poses, i, one[3], one[4], 0, 0)
    })
  }
}

const WET = [.34, .37, .38]
const CLEAN = { rust: 0, grow: 0, variant: 2 }
const FAR = 13

export class Drips {
  constructor(game) {
    this.game = game
    this.drops = new Bits(game.renderer, 60, geo => geo.set(MATERIAL.CERAMIC, WET, CLEAN).blob(0, 0, 0, 1, 1, 1, 8, 0))
    this.rings = new Bits(game.renderer, 12, geo =>
      geo.set(MATERIAL.CERAMIC, WET, CLEAN).tube(
        Array.from({ length: 33 }, (_, i) => [Math.sin(i / 32 * 6.2832), 0, Math.cos(i / 32 * 6.2832)]),
        .035,
        4
      ))
    this.fly = []
    this.waves = []
  }

  top(loaded, drop) { // what hangs lowest above it
    const above = touch(loaded, [drop.pos[0], drop.pos[1] + .3, drop.pos[2]], [0, 1, 0], loaded.size[1])
    return above ? drop.pos[1] + .3 + above[0] : loaded.size[1] - .02
  }

  land(drop, pos) {
    const audio = this.game.audio
    const kind = drop.kind
    this.waves.push({ worldPos: [pos[0], pos[1], pos[2]], round: drop.radius, time: 0 })
    const count = 2 + (luck.random() * 3 | 0)
    for (let i = 0; i < count && this.fly.length < 30; i++) {
      const angle = luck.random() * 6.3
      const v = .15 + luck.random() * .3
      this.fly.push([pos[0], pos[1] + .004, pos[2], Math.cos(angle) * v, .7 + luck.random() * .7, Math.sin(angle) * v,
        pos[1]])
    }
    const pitch = { pail: 760, pot: 980, bowl: 620, floor: 1250 }[kind] * (.92 + luck.random() * .2)
    audio.tone(pos, kind === 'floor' ? .05 : .1, .09, pitch, pitch * 1.85, 'sine', 1.1, .002)
    if (kind === 'floor') {
      audio.noise(pos, .07, .05, 2600, .8, 'bandpass', .7, .002)
    } else if (kind !== 'bowl') audio.tone(pos, .025, .3, pitch * 2.7, pitch * 2.68, 'sine', .9, .002)
  }

  update(dt) {
    const game = this.game
    const pos = game.player.pos
    const drops = this.drops.list
    const origin = game.renderer.origin
    drops.length = 0
    let looked = 0
    for (const room of game.world.rooms.values()) {
      if (!room.drips?.length || Math.abs(room.origin[1] - pos[1]) > 3) continue
      for (const drip of room.drips) {
        const worldPos = drip.worldPos ||= drip.pos.map((v, i) => v + room.origin[i])
        if (Math.hypot(worldPos[0] - pos[0], worldPos[2] - pos[2]) > FAR) continue
        if (drip.top === undefined) {
          if (looked++ || !room.mesh) continue
          drip.top = this.top(room, drip) + room.origin[1]
        }
        if (drip.velocity === undefined) {
          drip.time += dt / (drip.now ||= drip.every)
          if (drip.time >= 1) {
            drip.velocity = 0
            drip.y = drip.top - .007
          }
        } else {
          drip.velocity += 9.8 * dt
          drip.y -= drip.velocity * dt
          if (drip.y <= worldPos[1]) {
            this.land(drip, worldPos)
            drip.velocity = undefined
            drip.time = 0
            drip.now = drip.every * (.85 + luck.random() * .3)
          }
        }
        if (!game.world.visible.has(room.id) || drops.length > 24) continue
        const time = Math.min(1, drip.time)
        if (drip.velocity === undefined) {
          drops.push([worldPos[0], drip.top - .001 - .005 * time * time, worldPos[2], .0018 + .003 * time,
            .001 + .0055 * time * time])
        } else {
          drops.push([worldPos[0], drip.y, worldPos[2], .0042, .0045 + Math.min(.02, drip.velocity * .004)])
        }
      }
    }
    this.fly = this.fly.filter(drop => {
      drop[4] -= 9.8 * dt
      for (let i = 0; i < 3; i++) drop[i] += drop[3 + i] * dt
      if (drop[1] < drop[6]) return false
      drops.push([drop[0], drop[1], drop[2], .0018, .0018])
      return true
    })
    const list = this.rings.list
    list.length = 0
    this.waves = this.waves.filter(wave => {
      wave.time += dt
      const age = wave.time / .75
      const radius = .012 + wave.time * .3
      if (age >= 1 || radius > wave.round * .85) return false
      list.push([wave.worldPos[0], wave.worldPos[1] + .0012 - age * .0012, wave.worldPos[2], radius, .06 * (1 - age)])
      return list.length < 12
    })
    for (const herd of [this.drops, this.rings]) {
      if (herd.list.length || herd.geometry.instanceCount) herd.sync(origin)
    }
  }
}
