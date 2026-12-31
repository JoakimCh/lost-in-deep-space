// What a gun leaves on the floor: the empty cases it throws out, and the magazine he lets fall. They bounce, roll over
// and lie there until newer ones need the room.
import { pose } from '../render/poses.js'
import { Vec3, Quat, Euler } from '../lib/maths.js'
import { MATERIAL } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('cartridges')
// the second list (`ia` in the shader) is a quaternion here, and ip.w the size
const TURN = pose(
  'fn poseiq(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { let q = p * mix(ip.w, 1., isN); let t = 2. * cross(a.xyz, q); return q + a.w * t + cross(a.xyz, t) + ip.xyz * (1. - isN); }'
)
const instanced = game => toGeometry(game.finish(), new Float32Array(game.vertexCount * 4))

class Cases extends Herd {
  constructor(renderer, max) {
    const game = start(381)
    const worn = { rust: .05, grow: 0 }
    const count = 10
    game.set(MATERIAL.STEEL, [2, 1.35, .55], worn).cyl([-.0095, 0, 0], [.0088, 0, 0], .0049, .0047, count).cyl([-.0102,
      0, 0], [-.0092, 0, 0], .005, .005, count)
    game.set(MATERIAL.RUBBER, [.12, .1, .08], worn).cyl([.0088, 0, 0], [.0095, 0, 0], .0036, .0036, count)
    game.set(MATERIAL.STEEL, [1.3, .8, .5], worn).cyl([-.0106, 0, 0], [-.01, 0, 0], .0022, .0022, 7)
    super(renderer, 'q', max, instanced(game), TURN)
  }

  sync(origin) {
    crowd(this, this.list, (one, places, poses, i) => {
      four(places, i, one.pos[0] - origin[0], one.pos[1], one.pos[2] - origin[2], one.size)
      four(poses, i, one.turned.x, one.turned.y, one.turned.z, one.turned.w)
    })
  }
}

const anyTurn = () => new Quat().setFromEuler(new Euler(luck.random() * 6.3, luck.random() * 6.3, luck.random() * 6.3))
const up = new Vec3(0, 1, 0)

export class Brass {
  constructor(game) {
    this.game = game
    this.cases = new Cases(game.renderer, 48)
    this.mags = []
    this.live = []
    this.buffer = []
    this.turn = new Quat()
    this.axis = new Vec3()
  }

  add(pos, velocity, radius, size, flat, mesh) {
    const piece = { pos, velocity, radius, size, turned: anyTurn(),
      spin: [luck.random() * 40 - 20, luck.random() * 40 - 20, luck.random() * 40 - 20], bounces: 0, time: 0,
      end: new Quat().setFromAxisAngle(up, luck.random() * 6.3).multiply(flat), mesh }
    this.live.push(piece)
    return piece
  }

  shell(pos, v, size) {
    const list = this.cases.list
    if (list.length >= this.cases.max) {
      const old = list.shift()
      old.dead = 1
    }
    list.push(this.add(pos, v, .005 * size, size, new Quat()))
  }

  magazine(pos, v, mesh, turn) {
    if (this.mags.length >= 6) {
      const mag = this.mags.shift()
      mag.dead = 1
      this.game.renderer.scene.remove(mag.mesh)
    }
    const piece = this.add(pos, v, .014, 1, new Quat().setFromAxisAngle(new Vec3(0, 0, 1), Math.PI / 2), mesh)
    piece.turned.copy(turn)
    piece.spin = [2 + luck.random() * 3, luck.random() * 2 - 1, luck.random() * 3 - 1.5]
    this.mags.push(piece)
    this.game.renderer.scene.add(mesh)
  }

  ring(piece, hard) { // brass tinkles, a magazine clatters, and moss swallows both
    const audio = this.game.audio
    const soft = ['arbor', 'garden'].includes(this.game.world.current?.type) ? .2 : 1
    const v = Math.min(1, hard / 3) * soft
    if (v < .06) return
    if (piece.mesh) {
      audio.noise(piece.pos, .3 * v, .06, 1500, 1.4, 'bandpass', .4, .001)
      audio.tone(piece.pos, .16 * v, .09, 620 + luck.random() * 160, 380, 'triangle', .5, .001)
    } else {
      const pitch = 4300 + luck.random() * 1900
      audio.tone(piece.pos, .09 * v, .16, pitch, pitch * .98, 'sine', .7, .001)
      audio.tone(piece.pos, .05 * v, .08, pitch * 1.62, pitch * 1.6, 'sine', .5, .001)
    }
  }

  step(piece, dt) {
    const world = this.game.world
    const pos = piece.pos
    const velocity = piece.velocity
    piece.time += dt
    velocity[1] -= 9.8 * dt
    const hit = y =>
      world.solid(pos, piece.radius, y - piece.radius, y + piece.radius, this.buffer).filter(box =>
        box[4] - box[1] > .001
      )
    for (const index of [0, 2]) {
      const was = pos[index]
      pos[index] += velocity[index] * dt
      if (hit(pos[1] + .006).length) {
        pos[index] = was
        velocity[index] *= -.4
      }
    }
    // through the surface, and slowly on down
    const was = pos[1]
    pos[1] += velocity[1] * dt
    if (piece.surf === undefined) piece.surf = world.surfAt(pos) ?? null
    if (piece.surf !== null && !piece.wet && pos[1] < piece.surf) {
      piece.wet = 1
      this.game.impacts.splash([pos[0], piece.surf, pos[2]], piece.mesh ? .4 : .08)
    }
    if (piece.wet) {
      for (let i = 0; i < 3; i++) velocity[i] *= Math.exp(-dt * 7)
    }
    const holes = hit(pos[1])
    if (holes.length) {
      if (velocity[1] > 0) {
        pos[1] = was
        velocity[1] = 0
      } else {
        const top = Math.max(...holes.map(box => box[4]))
        pos[1] = top < was + .03 ? top + piece.radius + .0005 : was
        if (piece.bounces++ < 3 && !piece.wet) this.ring(piece, -velocity[1])
        velocity[1] *= piece.mesh ? -.22 : -.38
        velocity[0] *= .62
        velocity[2] *= .62
        piece.spin = piece.spin.map(v => (v + luck.random() * 12 - 6) * .5)
        if (Math.abs(velocity[1]) < .28) piece.down = 1
      }
    }
    if (piece.down) {
      piece.turned.slerp(piece.end, Math.min(1, dt * 16))
      velocity[0] *= Math.exp(-dt * 6)
      velocity[2] *= Math.exp(-dt * 6)
      if ((piece.lie = (piece.lie || 0) + dt) > .5) {
        piece.turned.copy(piece.end)
        return true
      }
    } else {
      const distance = Math.hypot(...piece.spin) || 1
      this.axis.set(piece.spin[0] / distance, piece.spin[1] / distance, piece.spin[2] / distance)
      piece.turned.premultiply(this.turn.setFromAxisAngle(this.axis, distance * dt))
    }
    return piece.time > 6
  }

  update(dt) {
    const origin = this.game.renderer.origin
    const count = dt > .02 ? 2 : 1
    this.live = this.live.filter(piece => {
      if (piece.dead) return false
      for (let i = 0; i < count; i++) {
        if (this.step(piece, dt / count)) return false
      }
      return true
    })
    for (const mag of this.mags) {
      mag.mesh.position.set(mag.pos[0] - origin[0], mag.pos[1], mag.pos[2] - origin[2])
      mag.mesh.quaternion.copy(mag.turned)
    }
    if (this.cases.list.length) this.cases.sync(origin)
  }
}
