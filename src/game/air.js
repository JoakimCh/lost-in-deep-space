// Moves the ribbons at the outlets, breathes with the fans and pulses the light behind the slow ones.
import { pose } from '../render/poses.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { MATERIAL } from '../ship/geo.js'

const TINTS = [[.9, .2, .14], [.95, .72, .2], [.2, .5, .62], [.92, .9, .8]]
// rig.x: how far down the ribbon, rig.y: which strip. ia.x: time, ia.y: wind 0-1
const POSE = pose(
  `
    fn posea(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) {
        let k = r.x;
        let w = a.y;
        let f = sin(a.x * (7. + r.y) - k * 5. + r.y * 2.1);
        q.y = -k * .52 * (1. - w * .45) + f * .02 * k * w;
        q.z += k * .4 * w + f * .07 * k * w;
        q.x += sin(a.x * 3.1 + r.y * 1.7 - k * 3.) * .02 * k * w;
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)

export class Air {
  constructor(renderer, world, player, audio) {
    Object.assign(this, { renderer, world, player, audio, time: 0, herds: TINTS.map((tint, index) => {
      const geo = start(30 + index)
      const rig = []
      geo.set(MATERIAL.CERAMIC, tint, { rust: 0, grow: 0, variant: 2 })
      for (let index = 0; index < 3; index++) {
        for (let i = 0; i < 6; i++) {
          for (const back of [0, 1]) {
            const x = -.07 + index * .07
            const vertexStart = geo.vertexCount
            const points = [[x - .02, 0, 0], [x + .02, 0, 0], [x + .02, 0, 0], [x - .02, 0, 0]]
            geo.quad(...(back ? [points[1], points[0], points[3], points[2]] : points), [0, 0, back ? -1 : 1], [[0, 0],
              [1, 0], [1, 1], [0, 1]])
            for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
              rig[firstVertex * 4] = (i + (firstVertex - vertexStart < 2 ? 1 : 0)) / 6
              rig[firstVertex * 4 + 1] = index
            }
          }
        }
      }
      return new Herd(renderer, 'i', 8, inst(geo, rig), POSE)
    }) })
  }

  update(dt) {
    const pos = this.player.pos
    const near = this.world.visible
    const time = this.renderer.time
    for (const herd of this.herds) herd.list = []
    let hum = null
    let draft = null
    let best = 9
    for (const id of near) {
      const room = this.world.rooms.get(id)
      if (!room?.airs) continue
      for (const air of room.airs) {
        const worldPos = air.worldPos ||= air.pos.map((v, i) => v + room.origin[i])
        const distance = Math.hypot(worldPos[0] - pos[0], worldPos[2] - pos[2])
        if (distance > 22) continue
        if (air.kind === 'steam') continue
        if (air.kind === 'draft') { if (id === this.world.current?.id) draft = worldPos }
        else if (air.kind === 'ribbon') {
          const herd = this.herds[air.tint]
          if (herd.list.length < 8) {
            herd.list.push({ pos: worldPos, yaw: air.y ??= Math.atan2(air.normal[0], air.normal[2]),
              phase: time + worldPos[0],
              speed: room.live || room.cond === 'kept' ? .36 + .12 * Math.sin(time * .7 + worldPos[2]) : .03, size: 1,
              id: 0 })
          }
        } else if (air.on || room.live) {
          if (distance < best) {
            best = distance
            hum = air
          }
          if (air.radius === 1) {
            air.lamp ??= room.lampsW.find(lamp =>
              Math.hypot(lamp.pos[0] - worldPos[0], lamp.pos[2] - worldPos[2]) < .5
            ) || 0
            if (air.lamp) {
              air.fullColor ??= [...air.lamp.color]
              const pulse = .62 + .38 * Math.sin(time * 1.21 * 6)
              air.lamp.color = air.fullColor.map(v => v * pulse)
            }
          }
        }
      }
    }
    let fan = null
    let nearestFan = 14
    for (const door of this.world.doors.values()) {
      if (door.kind === 'fan' && door.opening < .6 && !door.dead) {
        const distance = Math.hypot(door.pos[0] - pos[0], door.pos[2] - pos[2])
        if (distance < nearestFan && Math.abs(door.pos[1] - pos[1]) < 3) {
          nearestFan = distance
          fan = door
        }
      }
    }
    if (fan) {
      const beat = Math.floor(fan.angle / 2.0944)
      if (beat !== this.beat) {
        this.beat = beat
        this.audio.noise([fan.pos[0], fan.pos[1] + 1.5, fan.pos[2]], .16, .9, 150, .8, 'lowpass', .25, .5)
      }
    }
    if (draft && (this.gustWait = (this.gustWait || 0) - dt) < 0) {
      this.gustWait = 1.6
      this.audio.noise(null, .035 + .02 * Math.sin(time * .4), 2.6, 260 + 120 * Math.sin(time * .23), 1.6, 'bandpass',
        .8, 1)
    }
    if (hum && (this.time -= dt) < 0) {
      this.time = 1.1
      const large = hum.radius === 1
      this.audio.noise(hum.worldPos, large ? .11 : .08, 1.9, large ? 130 : 420, .7, 'lowpass', .5, .6)
      this.audio.tone(hum.worldPos, .018, 1.9, large ? 41 : 96, large ? 42 : 97, 'triangle', .4, .6)
    }
    for (const herd of this.herds) herd.sync(this.renderer.origin)
  }
}
