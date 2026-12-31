// Rats up high. They cannot climb, so nobody sees how they got there: now and then one is already on top of a shelf, a
// cupboard or an air duct when he comes in. It trots to and fro
// along the edge, and when something frightens it, it jumps down and runs for a hole. A ledge is found by feeling
// downwards for what is really drawn, so it can be anything level
import { touch } from './crawl.js'
import { MATERIAL } from '../ship/geo.js'
import { luckOf } from '../lib/chance.js'
import { levelDistance } from '../lib/vectors.js'
import { wrap } from '../lib/numbers.js'
import { neverIn } from '../rooms/index.js'

const luck = luckOf('perch')
// of them up there at a time
const STEP = .08
const GRAVITY = 9.8
const NOT = new Set([MATERIAL.LAMP, MATERIAL.SCREEN, MATERIAL.LEAF, MATERIAL.WATER, MATERIAL.GLOW, MATERIAL.EYE,
  MATERIAL.MOSS, MATERIAL.DIRT, MATERIAL.FLESH])
const MOST = 2
const NEVER_UP = neverIn('rats up')

export class Perch {
  constructor(game) {
    this.game = game
    this.world = game.world
  }

  // ---- a place to walk, in the room's own metres: [one end, the other]
  under(loaded, x, z) {
    const size = loaded.size
    const thick = loaded.room.thick || .2
    if (x < thick || z < thick || x > size[0] - thick || z > size[2] - thick) return null
    const hit = touch(loaded, [x, size[1] - .03, z], [0, -1, 0], size[1])
    return hit && hit[1][1] > .95 && !NOT.has(hit[2]) ? size[1] - .03 - hit[0] : null
  }

  find(loaded) {
    // mostly on top of something that stands there
    let at = null
    if (luck.chance(.7)) {
      const colliders = loaded.colliders
      const count = colliders.length / 6 | 0
      for (let i = 0; i < 12 && !at; i++) {
        const along = (luck.random() * count | 0) * 6
        const collider = colliders[along + 4]
        if (collider > 1 && collider < 3.4 && colliders[along + 3] - colliders[along] > .16 &&
          colliders[along + 5] - colliders[along + 2] > .16 &&
          Math.max(colliders[along + 3] - colliders[along], colliders[along + 5] - colliders[along + 2]) > .55)
        {
          at = [colliders[along] + (colliders[along + 3] - colliders[along]) * (.3 + luck.random() * .4),
            colliders[along + 2] + (colliders[along + 5] - colliders[along + 2]) * (.3 + luck.random() * .4)]
        }
      }
    }
    const size = loaded.size
    const innerIn = .24 + luck.random() * .4
    const width = luck.random()
    const x0 = at ? at[0] : width < .4 ? width < .2 ? innerIn : size[0] - innerIn : .3 + luck.random() * (size[0] - .6)
    const z0 = at
      ? at[1]
      : width >= .4 && width < .8
      ? width < .6 ? innerIn : size[2] - innerIn
      : .3 + luck.random() * (size[2] - .6)
    const y = this.under(loaded, x0, z0)
    if (y === null || y < 1.05 || y > 3.4 || y > size[1] - .2) return null
    const level = (x, z) => {
      const cost = this.under(loaded, x, z)
      return cost !== null && Math.abs(cost - y) < .018
    }
    let best = null
    let nearest = 7
    for (const [dirX, dirZ] of [[1, 0], [0, 1]]) {
      const steps = [0, 0]
      for (const end of [0, 1]) {
        for (let i = 1; i < 24; i++) {
          const along = (end ? 1 : -1) * i * STEP
          const x = x0 + dirX * along
          const z = z0 + dirZ * along
          if (!level(x, z) ||
            i % 3 === 1 && !(level(x + dirZ * .05, z + dirX * .05) && level(x - dirZ * .05, z - dirX * .05)))
          {
            break
          }
          steps[end] = i
        }
      }
      if (steps[0] + steps[1] > nearest) {
        nearest = steps[0] + steps[1]
        const stepAt = along => [x0 + dirX * along * STEP, y, z0 + dirZ * along * STEP]
        best = [stepAt(-steps[0] + 1.5), stepAt(steps[1] - 1.5)]
      }
    }
    return best
  }

  spawn() { // one look at one place in one room he cannot see
    const game = this.game
    const fauna = game.fauna
    const pos = game.player.pos
    const list = fauna.rats.list
    if (list.length >= fauna.rats.max || list.filter(rat => rat.up).length >= MOST) return
    const rooms = [...this.world.rooms.values()].filter(loaded =>
      !this.world.visible.has(loaded.id) && Math.abs(loaded.origin[1] - pos[1]) < 1 && loaded.holesW.length &&
      !loaded.wet && !loaded.brood && loaded.mesh &&
      !(loaded.high > 40) && !NEVER_UP.has(loaded.room.type) &&
      !(loaded.room.web > .5) && !list.some(rat => rat.up && rat.room === loaded)
    )
    if (!rooms.length) return
    const loaded = luck.pick(rooms)
    if (!loaded.high && luck.chance(.5)) {
      loaded.high = 99
      return
    } /* not in every room */
    loaded.high = (loaded.high || 0) + 1
    if (luck.random() > { kept: .15, worn: .8, green: .8, foul: 1 }[loaded.cond]) return
    const ledge = this.find(loaded)
    if (!ledge) return
    const origin = loaded.origin
    const ends = ledge.map(row => row.map((v, i) => v + origin[i]))
    const along = luck.random()
    const rat = fauna.make(loaded, ends[0].map((v, i) => v + (ends[1][i] - v) * along), .8 + luck.random() * .6)
    rat.state = 'up'
    rat.up = ends
    rat.end = luck.random() * 2 | 0
    rat.time = luck.random() * 3
    rat.yaw = Math.atan2(ends[rat.end][0] - rat.pos[0], ends[rat.end][2] - rat.pos[2])
    if (!this.down(rat)) return
    loaded.high = 99
    list.push(rat)
  }

  down(rat, v) { // where it would land: free floor beside the ledge. v: rather that way
    const room = rat.room
    const y0 = room.origin[1]
    const angle = rat.luck.random() * 6.3
    let best = null
    let nearest = 1e9
    for (let i = 0; i < 24; i++) {
      const width = angle + i * .785
      const length = .4 + (i / 8 | 0) * .3
      const u = [Math.sin(width), 0, Math.cos(width)]
      const landing = [rat.pos[0] + u[0] * length, y0, rat.pos[2] + u[2] * length]
      if (this.world.roomAtPos(landing[0], y0 + .5, landing[2])?.id !== room.id) continue
      const cost = length - (v ? (v[0] * u[0] + v[2] * u[2]) * .7 : 0)
      if (cost >= nearest) continue
      if (this.world.ray([rat.pos[0], rat.pos[1] + .12, rat.pos[2]], u, length + .1)[0] < length + .08 ||
        this.world.solid(landing, .15, y0 + .03, rat.pos[1] - .05, [], room.room).length ||
        Math.abs(this.under(room, landing[0] - room.origin[0], landing[2] - room.origin[2]) ?? 9) > .03)
      {
        continue
      }
      nearest = cost
      best = landing
    }
    return best
  }

  leap(rat, landing, up) {
    const height = rat.pos[1] - landing[1]
    const lasts = (up + Math.sqrt(up * up + 2 * GRAVITY * height)) / GRAVITY
    return { from: [...rat.pos], to: landing, up, lasts, time: 0 }
  }

  along(j, dt) {
    j.time = Math.min(j.lasts, j.time + dt)
    const leap = j.time / j.lasts
    return [j.from[0] + (j.to[0] - j.from[0]) * leap,
      Math.max(j.to[1], j.from[1] + j.up * j.time - GRAVITY / 2 * j.time * j.time),
      j.from[2] + (j.to[2] - j.from[2]) * leap]
  }

  // ---- animal.up is set for as long as it has not landed. Called by Fauna.update instead of everything else a rat
  // does
  step(rat, dt, noise, beam) {
    const game = this.game
    const pos = game.player.pos
    const distance = levelDistance(rat.pos, pos)
    if (rat.jump) {
      rat.pos = this.along(rat.jump, dt)
      rat.speed = .5
      if (rat.jump.time < rat.jump.lasts) return true
      game.audio.noise(rat.pos, .12, .07, 420, .8, 'bandpass', .3, .002)
      rat.up = rat.jump = null
      rat.pos[1] = rat.room.origin[1]
      rat.state = 'flee'
      rat.time = 0
      let bestCost = 1e9
      for (const hole of rat.room.holesW) {
        const cost = Math.hypot(hole[0] - rat.pos[0], hole[2] - rat.pos[2]) -
          .7 * Math.hypot(hole[0] - pos[0], hole[2] - pos[2])
        if (cost < bestCost) {
          bestCost = cost
          rat.target = hole
        }
      }
      rat.target ||= game.fauna.some(rat)
      return true
    }
    if (rat.fear === undefined && this.world.visible.has(rat.room.id) &&
      (rat.state === 'flee' || distance < 1.5 || distance < noise * 2.4 ||
        distance < 4 && beam && beam(rat.pos) && rat.luck.chance(dt * .35)))
    {
      rat.fear = .1 + rat.luck.random() * .35
      if (rat.luck.chance(.7)) game.audio.squeak(rat.pos)
    }
    rat.state = 'up'
    if (rat.fear !== undefined) {
      rat.speed = 0
      if ((rat.fear -= dt) > 0) return true
      const cost = this.down(rat, [rat.pos[0] - pos[0], 0, rat.pos[2] - pos[2]])
      if (!cost) {
        rat.fear = undefined
        rat.time = 0
        return true
      }
      rat.yaw = Math.atan2(cost[0] - rat.pos[0], cost[2] - rat.pos[2])
      rat.jump = this.leap(rat, cost, 1.3 + rat.luck.random() * .5)
      return true
    }
    if ((rat.time -= dt) > 0) {
      rat.speed *= Math.exp(-dt * 9)
      return true
    }
    const to = rat.up[rat.end]
    const length = levelDistance(to, rat.pos)
    const yaw = Math.atan2(to[0] - rat.pos[0], to[2] - rat.pos[2])
    const angle = wrap(yaw - rat.yaw)
    rat.yaw += angle * Math.min(1, dt * 7)
    if (Math.abs(angle) > .5) {
      rat.speed = .15
      return true
    }
    rat.speed += (.5 + rat.id % 5 * .08 - rat.speed) * Math.min(1, dt * 6)
    const stride = Math.min(length, rat.speed * dt)
    rat.pos[0] += (to[0] - rat.pos[0]) / (length || 1) * stride
    rat.pos[2] += (to[2] - rat.pos[2]) / (length || 1) * stride
    rat.phase += stride * 42 / rat.size
    // stops, sniffs, goes on
    if (length < .02) {
      rat.end ^= 1
      rat.time = .6 + rat.luck.random() * 3
    } else if (rat.luck.chance(dt * .25)) rat.time = .4 + rat.luck.random() * 1.8
    return true
  }
}
