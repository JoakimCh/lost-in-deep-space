// The numbers every shader reads: one list of four at a time, gl(i), written once for each picture. Places are measured
// from renderer.origin, the point the world is drawn around, to stay exact far out.
//   0 eye, time             1, 2 flashlight: place and power, way     3, 4 its bounce         5 corner of the light
//     grid        6 fog, glow, exposure, fine
//   7 size of the picture, count, shadow on     8-11 how the flashlight sees      12-14, 23 the two paintings of far
//     away       16-18 the picture's sides and way
//   19 renderer.origin      20 lamps, those near, power       21 washed out, faded, under water, rooms beyond       22
//     sky and how deep he wades
//   24 (LAMP0) lamps, four each: place and strength, colour and reach, corner and slot, corner and share         120 a
//     ghost   121-124, 130-138 a dome   125, 126 a plume of steam
//   256 rooms beyond the light grid, four each              288 fish tanks, two each
import { Mat4 } from '../lib/maths.js'
import { VOX } from '../ship/core.js'
import { G_SIZE, LAMP0, MAX_LAMPS } from './lib.js'
import { reach } from './shade.js'

const viewProjection = new Mat4()

export class Numbers {
  constructor(device) {
    this.device = device
    this.list = new Float32Array(G_SIZE * 4)
    this.buffer = device.createBuffer({ size: G_SIZE * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  }

  set(i, ...v) {
    const list = this.list
    i *= 4
    for (let index = 0; index < v.length; index++) list[i + index] = v[index]
  }

  write(renderer) {
    const { origin, env, tier } = renderer
    const near = point => [point[0] - origin[0], point[1], point[2] - origin[2]]
    this.view(renderer)
    this.torch(renderer)
    this.away(renderer, origin)
    this.set(6, env.fog, env.amb, env.exposure, tier.fine)
    this.set(19, ...origin, 0)
    this.set(22, ...env.sky, env.wade || 0)
    this.set(120, ...(env.ghost || [0, 0, 0, 0]))
    this.sights(env, origin, near)
    const beyond = renderer.beyond || []
    this.set(21, env.desat, env.fade, env.under || 0, beyond.length)
    beyond.forEach((value, i) => {
      const at = 256 + i * 4
      this.set(at, ...value.c0, 0)
      this.set(at + 1, ...near(value.min), value.axis ? 1 : 0)
      this.set(at + 2, ...near(value.max), 0)
      this.set(at + 3, ...value.c1, 0)
    })
    this.lamps(renderer, near)
    this.device.queue.writeBuffer(this.buffer, 0, this.list)
  }

  view({ camera, time, frame, size, flash, tier, light, origin }) {
    camera.updateMatrixWorld()
    const elements = camera.matrixWorld.elements
    const halfHigh = Math.tan(camera.fov * Math.PI / 360)
    const halfWide = halfHigh * camera.aspect
    const min = light.min || [0, 0, 0]
    const position = camera.position
    this.set(0, position.x, position.y, position.z, time % 3600)
    this.set(5, min[0] * VOX - origin[0], min[1] * VOX - origin[1], min[2] * VOX - origin[2], 0)
    this.set(7, size[0], size[1], frame % 1024, tier.shadow && flash.power > 0 ? 1 : 0)
    this.set(16, elements[0] * halfWide, elements[1] * halfWide, elements[2] * halfWide, 0)
    this.set(17, elements[4] * halfHigh, elements[5] * halfHigh, elements[6] * halfHigh, 0)
    this.set(18, -elements[8], -elements[9], -elements[10], 0)
  }

  torch({ flash, bounce, shadowCam }) {
    this.set(1, ...flash.pos, flash.power)
    this.set(2, ...flash.dir, Math.cos(.6))
    this.set(3, ...bounce.pos, flash.power > 0 ? bounce.brightness : 0)
    this.set(4, ...bounce.normal, 0)
    shadowCam.position.copy(flash.pos)
    shadowCam.lookAt(flash.pos.x + flash.dir.x, flash.pos.y + flash.dir.y, flash.pos.z + flash.dir.z)
    shadowCam.updateMatrixWorld()
    this.list.set(viewProjection.multiplyMatrices(shadowCam.projectionMatrix, shadowCam.matrixWorldInverse).elements,
      8 * 4)
  }

  // two paintings, one fading into the other. Painting 0 is always texture 0: what is swapped is where each was painted
  // from
  away({ far }, origin) {
    const shown = far.origin[far.front] || [0, 0, 0]
    const older = far.origin[1 - far.front] || shown
    const first = far.front === 0
    const from = point => [point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]]
    const win = far.win
    this.set(12, ...from(first ? shown : older), far.front)
    this.set(13, ...from(first ? older : shown), far.blend >= 1 ? +first : first ? far.blend : 1 - far.blend)
    this.set(14, far.active ? 1 : 0, far.ready ? 1 : 0, far.hemi, 0)
    if (win?.center) {
      this.set(23, ...win.center, win.tile, win.weight)
    } else {
      this.set(23, 0, 0, 1, 0)
    }
  }

  sights({ plume, dome, tanks }, origin, near) {
    if (plume) {
      const distance = Math.hypot(...plume.normal)
      this.set(125, ...near(plume.pos), plume.strength)
      this.set(126, plume.normal[0] / distance, plume.normal[1] / distance, plume.normal[2] / distance, 0)
    } else {
      this.set(125, 0, 0, 0, 0)
    }
    if (dome) {
      this.set(121, ...dome.a)
      this.set(122, ...dome.b)
      this.set(123, ...dome.c)
      this.set(124, ...dome.size)
      if (this.dome !== dome.data) {
        this.dome = dome.data
        this.list.set(dome.data, 130 * 4)
      }
    } else {
      this.set(124, 0, 0, 0, 0)
    }
    for (let i = 0; i < 4; i++) {
      const tank = tanks?.[i]
      const at = 288 + i * 2
      if (tank) {
        this.set(at, tank.shift[0] - origin[0], tank.top, tank.shift[1] - origin[2], tank.slosh)
        this.set(at + 1, tank.fish, 1)
      } else {
        this.set(at + 1, 0, 0)
      }
    }
  }

  lamps({ lamps, tier, env }, near) {
    const lampCount = Math.min(MAX_LAMPS, lamps.length)
    this.set(20, lampCount, Math.min(lampCount, lamps.near ?? tier.lamps), env.power, 0)
    for (let i = 0; i < lampCount; i++) {
      const lamp = lamps[i]
      const at = LAMP0 + i * 4
      const [lower, upper] = reach(lamp)
      this.set(at, ...near(lamp.pos), lamp.brightness)
      this.set(at + 1, ...lamp.color.slice(0, 3), lamp.reach)
      this.set(at + 2, ...near(lower), lamp.slot || 0)
      this.set(at + 3, ...near(upper), lamp.wait ? 0 : lamp.weight ?? 1)
    }
  }
}
