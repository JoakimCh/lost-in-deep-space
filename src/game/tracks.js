// Wet footprints. His own, for a while after he has been in water. And once in the whole game, by a lit pool, somebody
// else's: bare, smaller, and still wet.
import { pose } from '../render/poses.js'
import { MATERIAL } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'

const LAST = 34 // steps before his boots are dry
const POSE = pose(
  `
    fn poset(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) {
        q.x *= a.z * select(1., -1., a.w > .5);
        q.z *= mix(1., a.z, .4);
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);
      return select(q + ip.xyz, q, isN > .5);
    }
  `
)
const FINISH = { rust: 0, grow: 0, variant: 0 }

const flat = (geo, x, z, wide, long, count = 12) => {
  for (let i = 0; i < count; i++) {
    const time = i / count * 6.2832
    const u = (i + 1) / count * 6.2832
    const wobble = v => 1 + .1 * Math.sin(v * 3 + x * 90)
    geo.quad([x, .004, z], [x + Math.sin(time) * wide * wobble(time), .004, z + Math.cos(time) * long * wobble(time)], [
      x + Math.sin(u) * wide * wobble(u),
      .004,
      z + Math.cos(u) * long * wobble(u)
    ], [x, .004, z], [0, 1, 0])
  }
}

function boot() {
  const geo = start(361)
  geo.set(MATERIAL.SCREEN, [1, 1, 1], FINISH)
  for (let i = 0; i < 6; i++) {
    flat(geo, i & 1 ? .006 : -.004, .115 - i * .03, .047 - Math.abs(i - 1.6) * .005, .0115)
  }
  flat(geo, 0, -.105, .034, .014)
  flat(geo, .002, -.135, .03, .01)
  for (let i = 0; i < 4; i++) flat(geo, -.05 + i * .037, .16 + (i % 2) * .03, .005, .006, 7)
  return inst(geo, [])
}

function bare() {
  const geo = start(362)
  geo.set(MATERIAL.SCREEN, [1, 1, 1], FINISH)
  flat(geo, 0, .045, .036, .034, 16)
  flat(geo, .012, -.005, .017, .04, 14)
  flat(geo, 0, -.075, .025, .03, 16)
  for (let i = 0; i < 5; i++) {
    flat(geo, -.026 + i * .0145, .1 - i * i * .0022, i ? .0065 : .0105, i ? .008 : .012, 9)
  }
  return inst(geo, [])
}

export class Tracks {
  constructor(game) {
    this.game = game
    this.mine = new Herd(game.renderer, 'x', LAST + 8, boot(), POSE)
    this.other = new Herd(game.renderer, 'x', 40, bare(), POSE)
    this.wet = 0
    this.side = 0
    game.world.listeners.push((event, loaded) => {
      if (event === 'load') this.visitor(loaded)
    })
  }

  // From the foot of the pool steps to a door he could have used, and a little way out of it
  visitor(loaded) {
    const save = this.game.save
    const world = this.game.world
    if (!loaded.pool?.lit || save.felt.tracks || this.other.list.length || save.hours < 1.5) return
    const inShip = point => [point[0] + loaded.origin[0], loaded.origin[1], point[2] + loaded.origin[2]]
    const buf = []
    let best = null
    for (const step of loaded.pool.feet) {
      for (const hole of loaded.holesW) {
        const start = inShip(step)
        const distance = Math.hypot(hole[0] - start[0], hole[2] - start[2])
        const dir = [(hole[0] - start[0]) / distance, (hole[2] - start[2]) / distance]
        if (hole[1] > loaded.origin[1] + 1.6 || best && distance > best.far) continue
        let ok = true
        for (let index = 0; index < distance - .5 && ok; index += .25) {
          ok = !world.solid([start[0] + dir[0] * index, loaded.origin[1], start[2] + dir[1] * index], .2,
            loaded.origin[1] + .1, loaded.origin[1] + 1.4, buf).length
        }
        if (ok) best = { start, dir, far: distance }
      }
    }
    if (!best) return
    const { start, dir, far } = best
    const yaw = Math.atan2(dir[0], dir[1])
    for (let index = .1, i = 0; index < far + 1.7 && i < 40; index += .5, i++) {
      const offset = i & 1 ? .075 : -.075
      this.other.list.push({
        pos: [start[0] + dir[0] * index - dir[1] * offset, loaded.origin[1],
          start[2] + dir[1] * index + dir[0] * offset],
        yaw: yaw + (Math.sin(i * 7.3) * .1),
        phase: 0,
        speed: 0,
        size: 1,
        fullSize: 1 - .35 * Math.max(0, index - far * .6) / far,
        id: i & 1
      })
    }
    this.home = loaded
    this.time = 0
  }

  see(see) {
    const list = this.other.list
    const pos = this.game.player.pos
    if (!list.length || list[0].size < .45) return
    for (const mark of list) {
      if (Math.hypot(mark.pos[0] - pos[0], mark.pos[2] - pos[2]) < 2.2) {
        see([mark.pos[0], mark.pos[1] + .02, mark.pos[2]], 2.6, .3, () => ({ label: 'Wet footprints', act: () => {
          const save = this.game.save
          if (!save.felt.tracks2) {
            save.felt.tracks2 = 1
            save.hints++
          }
          this.game.ui.say(
            'Bare feet, smaller than yours. They come out of the water and go to the door.\nThe nearest one is getting smaller while you look at it.',
            9
          )
        } }))
      }
    }
  }

  update(dt, deep, stepped) {
    const game = this.game
    const pos = game.player.pos
    const mine = this.mine
    const other = this.other
    if (deep > .04) {
      this.wet = 1
    } else if (stepped === 'walk' && this.wet > 0) {
      this.wet = Math.max(0, this.wet - 1 / LAST)
      if (Math.abs(game.player.velocity[1]) < .1 && !game.sit) {
        const yaw = game.player.yaw
        const side = this.side ^= 1
        const offset = side ? .1 : -.1
        if (mine.list.length >= mine.max) mine.list.shift()
        const velocity = game.player.velocity
        const angle = Math.atan2(velocity[0], velocity[2])
        mine.list.push({ pos: [pos[0] + Math.cos(angle) * offset, pos[1], pos[2] - Math.sin(angle) * offset],
          yaw: angle, phase: 0, speed: 0, size: 1, fullSize: .55 + .45 * this.wet, age: 0, id: side })
      }
    }
    for (const mark of mine.list) {
      mark.age += dt
      mark.size = mark.fullSize * Math.max(0, 1 - Math.max(0, mark.age - 12) / 45)
    }
    if (mine.list.length && mine.list[0].size < .3) mine.list.shift()
    mine.sync(game.renderer.origin)
    if (other.list.length) {
      const near = this.home && game.world.current?.id === this.home.id
      if (near) {
        this.time += dt
        game.save.felt.tracks = 1
      }
      const fade = Math.max(0, 1 - Math.max(0, this.time - 14) / 80)
      for (const mark of other.list) mark.size = mark.fullSize * fade
      if (fade < .3 || Math.abs(other.list[0].pos[0] - pos[0]) + Math.abs(other.list[0].pos[2] - pos[2]) > 70) {
        other.list = []
      }
      other.sync(game.renderer.origin)
    } else if (other.mesh.visible) other.sync(game.renderer.origin)
  }
}
