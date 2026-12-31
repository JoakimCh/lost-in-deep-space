// The light on the plate beside a door: a ring when it will open, arrows while it moves, a red bar when it will not.
// Housing: doorPlate() in ship/innards.js.
import { pose } from '../render/poses.js'
import { MATERIAL } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'

const POSE = pose(
  `
    fn posed(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let q = p * select(a.z, 1., isN > .5);
      let c = cos(ip.w);
      let s = sin(ip.w);
      return vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x) + ip.xyz * (1. - isN);
    }
  `
)

const icon = (seed, col, draw) => {
  const geo = start(seed)
  geo.set(MATERIAL.LAMP, col, { rust: 0, grow: 0, variant: 1 })
  draw(geo, (x0, y0, x1, y1) => geo.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [0, 0, 1]))
  return inst(geo, [])
}

const ring = (geo, y, radius, width) => {
  for (let i = 0; i < 20; i++) {
    const before = i / 20 * 6.2832
    const angle = (i + 1) / 20 * 6.2832
    const pointAt = (time, amount) => [Math.cos(time) * amount, y + Math.sin(time) * amount, 0]
    geo.quad(pointAt(before, radius), pointAt(before, radius + width), pointAt(angle, radius + width),
      pointAt(angle, radius), [0, 0, 1])
  }
}

const arrow = (geo, side) => {
  for (const place of [0, .022]) {
    const x = side * (.012 + place)
    const width = side * .008
    const points = [[x, .055, 0], [x + width, .055, 0], [x + width + side * .017, .03, 0], [x + side * .017, .03, 0], [
      x,
      .005,
      0
    ], [x + width, .005, 0]]
    const face = (first, second, third, fourth) =>
      geo.quad(...(side > 0 ? [first, fourth, third, second] : [first, second, third, fourth]), [0, 0, 1])
    face(points[0], points[1], points[2], points[3])
    face(points[3], points[2], points[5], points[4])
  }
}

export class DoorLights {
  constructor(game) {
    const { renderer } = Object.assign(this, { game, renderer: game.renderer, world: game.world })
    const herdOf = shape => new Herd(renderer, 'd', 12, shape, POSE)
    this.ready = herdOf(icon(311, [.5, .72, .62], (geo, box) => {
      ring(geo, .03, .021, .006)
      box(-.03, -.066, .03, -.06)
    }))
    this.moving = herdOf(icon(312, [.95, .55, .14], (geo, box) => {
      arrow(geo, 1)
      arrow(geo, -1)
      box(-.03, -.066, .03, -.06)
    }))
    this.shut = herdOf(icon(313, [.95, .13, .06], (geo, box) => {
      ring(geo, .03, .021, .006)
      box(-.014, .0265, .014, .0335)
      box(-.03, -.066, -.012, -.06)
    }))
  }

  update() {
    const all = [this.ready, this.moving, this.shut]
    const pos = this.game.player.pos
    for (const herd of all) herd.list = []
    for (const id of this.world.visible) {
      const room = this.world.rooms.get(id)
      if (room?.keypads) {
        for (const keypad of room.keypads) {
          const door = this.world.doors.get(keypad.key)
          const worldPos = keypad.worldPos ||= keypad.pos.map((v, i) => v + room.origin[i])
          const distance = Math.hypot(worldPos[0] - pos[0], worldPos[2] - pos[2])
          if (!door || distance > 16) continue
          const no = this.world.locked(door)
          if (!no && !(room.live || room.cond === 'kept' || (door.seed >>> 9) % 10 < 5)) continue
          const herd = no ? this.shut : door.opening !== door.target ? this.moving : this.ready
          if (herd.list.length < herd.max) {
            herd.list.push({ pos: worldPos, yaw: keypad.y ??= Math.atan2(keypad.normal[0], keypad.normal[1]), phase: 0,
              speed: 0, size: distance < 1.9 ? 1.22 : 1, id: 0 })
          }
          if (door.told !== door.target) {
            if (door.told !== undefined && distance < 9) {
              this.game.audio.tone(worldPos, .035, .11, door.target ? 720 : 560, door.target ? 960 : 420, 'sine', .3)
            }
            door.told = door.target
          }
        }
      }
    }
    for (const herd of all) herd.sync(this.renderer.origin)
  }
}
