// Balls: he walks into one, and off it goes. In gyms and schools, and now and then a red one in a long corridor.
// A red one that has rolled away into the dark comes back, once. Never explained.
import { Vec3, Quat, Euler } from '../lib/maths.js'
import { Mesh } from '../lib/things.js'
import { MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'

const CLEAN = { rust: 0, grow: .1 }

const KIND = {
  leather: [.15, geo => {
    geo.set(MATERIAL.CERAMIC, [.5, .25, .11], { ...CLEAN, variant: 2 }).blob(0, 0, 0, .15, .15, .15, 20, 0)
    geo.set(MATERIAL.RUBBER, [.7, .5, .4], CLEAN)
    for (const index of [0, 1.0472, 2.0944]) {
      geo.tube(Array.from({ length: 25 }, (_, i) => {
        const time = i * .2618
        return [Math.cos(time) * Math.cos(index) * .15, Math.sin(time) * .15, Math.cos(time) * Math.sin(index) * .15]
      }), .0022, 4)
    }
  }],
  foot: [.11, geo => {
    geo.set(MATERIAL.CERAMIC, [.95, .93, .86], { ...CLEAN, variant: 2 }).blob(0, 0, 0, .11, .11, .11, 20, 0)
    geo.set(MATERIAL.CERAMIC, [.06, .06, .07], { ...CLEAN, variant: 2 })
    for (let i = 0; i < 12; i++) {
      const y = i === 0 ? 1 : i === 11 ? -1 : i < 6 ? .447 : -.447
      const angle = (i < 6 ? i : i + .5) * 1.2566
      const ring = Math.sqrt(1 - y * y)
      const normal = [Math.cos(angle) * ring, y, Math.sin(angle) * ring]
      geo.cyl(normal.map(v => v * .1), normal.map(v => v * .1105), .032, .03, 5)
    }
  }],
  red: [.12, geo => {
    geo.set(MATERIAL.CERAMIC, [.85, .09, .06], { ...CLEAN, variant: 2 }).blob(0, 0, 0, .12, .12, .12, 22, 0)
    geo.set(MATERIAL.CERAMIC, [.95, .9, .75], { ...CLEAN, variant: 2 }).tube(
      Array.from({ length: 29 }, (_, i) => [Math.cos(i * .2244) * .1185, 0, Math.sin(i * .2244) * .1185]),
      .008,
      6
    )
  }]
}

export class Balls {
  constructor(game) {
    this.game = game
    this.list = []
    this.geo = {}
    this.buffer = []
    game.world.listeners.push((event, loaded) => {
      if (event === 'load') { if (loaded.balls?.length) game.world.soon(loaded, () => this.load(loaded)) }
      else {
        this.list = this.list.filter(ball => ball.loaded !== loaded || (game.renderer.scene.remove(ball.mesh), false))
      }
    })
  }

  load(loaded) {
    for (const ball of loaded.balls || []) {
      if (!KIND[ball.kind]) continue
      const [radius, force] = KIND[ball.kind]
      const shape = this.geo[ball.kind] ||= (() => {
        const kit = start(371)
        force(kit)
        return toGeometry(kit.finish())
      })()
      const pos = ball.pos.map((v, i) => v + loaded.origin[i])
      pos[1] = loaded.origin[1] + (ball.pos[1] < .1 ? .02 : ball.pos[1]) + radius
      if (this.game.world.solid(pos, radius, pos[1] - radius + .05, pos[1] + radius, this.buffer, loaded.room).length)
        continue
      const mesh = new Mesh(shape, this.game.renderer.surface)
      this.game.renderer.scene.add(mesh)
      this.list.push({ loaded, kind: ball.kind, radius, pos, y: pos[1], velocity: [0, 0], mesh, home: [...pos],
        rotation: new Quat().setFromEuler(new Euler(ball.seed % 6, ball.seed % 5, 0)), roll: 0 })
    }
  }

  kick(ball, force = 4.2) {
    const yaw = this.game.player.yaw
    ball.velocity = [-Math.sin(yaw) * force, -Math.cos(yaw) * force]
    ball.his = 1
    ball.wait = 0
    this.game.audio.tone(ball.pos, .16, .13, 170, 80, 'sine', .4, .001)
    this.game.audio.noise(ball.pos, .12, .05, 700, 1, 'bandpass', .3, .001)
  }

  // A bullet: leather is flat afterwards. Not the red one, which has no mark on it. The bar only sends them off
  struck(point, v, max, bar) {
    let thisBall = null
    let nearest = max
    for (const ball of this.list) {
      const toBall = [ball.pos[0] - point[0], ball.y - point[1], ball.pos[2] - point[2]]
      const along = toBall[0] * v[0] + toBall[1] * v[1] + toBall[2] * v[2]
      const length = Math.sqrt(Math.max(0, toBall[0] ** 2 + toBall[1] ** 2 + toBall[2] ** 2 - along * along))
      if (along > 0 && along - ball.radius < nearest && length < ball.radius + (bar ? .12 : .005)) {
        nearest = along - ball.radius
        thisBall = ball
      }
    }
    if (!thisBall) return null
    this.push(thisBall, v, bar ? 5.5 : 6.5)
    const audio = this.game.audio
    audio.tone(thisBall.pos, .3, .12, 190, 75, 'sine', .5, .001)
    if (!bar && thisBall.kind !== 'red' && !thisBall.flat) {
      thisBall.flat = 1
      thisBall.velocity = thisBall.velocity.map(v => v * .55)
      audio.noise(thisBall.pos, .35, 1.6, 3000, .8, 'highpass', .4, .005)
      this.game.impacts.puff(thisBall.pos, [0, 1, 0], [.6, .58, .52], 2, .6)
    } else if (!bar && thisBall.kind === 'red') {
      this.game.react.once('redball', 'You look for the hole. There is no hole.')
    }
    return thisBall
  }

  push(ball, v, force) {
    const distance = Math.hypot(v[0], v[2]) || 1
    ball.velocity = [v[0] / distance * force, v[2] / distance * force]
    ball.his = 1
    ball.wait = 0
  }

  blast(middle, radius) {
    for (const ball of this.list) {
      const v = ball.pos.map((v, i) => v - middle[i])
      const distance = Math.hypot(...v)
      if (distance < radius) this.push(ball, v, 8 * (1 - distance / radius) + 1)
    }
  }

  see(see) {
    const pos = this.game.player.pos
    for (const ball of this.list) {
      if (Math.hypot(ball.pos[0] - pos[0], ball.pos[2] - pos[2]) < 2.2) {
        see(ball.pos, 2.4, .34, () => ({ label: ball.back === 2 ? 'The red ball' : 'Kick the ball', act: () => {
          if (ball.back === 2) {
            ball.back = 3
            return this.game.ui.say(
              'You kicked it that way. It has come back.\nThe corridor is quite level. You check, with your cheek against the floor.',
              9
            )
          }
          this.kick(ball)
        } }))
      }
    }
  }

  free(pos, radius, y) {
    const world = this.game.world
    const room = world.roomAtPos(pos[0], y, pos[2])
    return room && room.type !== 'ladder' && world.rooms.has(room.id) &&
      !world.solid(pos, radius, y - radius + .04, y + radius, this.buffer).length
  }

  update(dt) {
    const game = this.game
    const pos = game.player.pos
    const audio = game.audio
    const origin = game.renderer.origin
    for (const ball of this.list) {
      const dx = ball.pos[0] - pos[0]
      const dz = ball.pos[2] - pos[2]
      const away = Math.hypot(dx, dz)
      const velocity = ball.velocity
      ball.mesh.visible = game.world.visible.has(game.world.roomAtPos(ball.pos[0], ball.y, ball.pos[2])?.id) || away < 6
      if (away < ball.radius + .26 && away > .01 && Math.abs(pos[1] - (ball.y - ball.radius)) < .5 &&
        game.player.moving > .1)
      {
        const speed = Math.max(.7, game.player.moving * 1.25)
        const normal = [dx / away, dz / away]
        if (velocity[0] * normal[0] + velocity[1] * normal[1] < speed) {
          ball.velocity = [normal[0] * speed, normal[1] * speed]
          ball.his = 1
          ball.wait = 0
          if (!(ball.quiet > 0)) {
            ball.quiet = .4
            audio.tone(ball.pos, .07, .1, 150, 85, 'sine', .3, .001)
          }
        }
      }
      ball.quiet = (ball.quiet || 0) - dt
      const distance = Math.hypot(...ball.velocity)
      if (distance > .02) {
        const count = Math.max(1, Math.ceil(distance * dt / .05))
        for (let i = 0; i < count; i++) {
          for (const end of [0, 1]) {
            const pos = [...ball.pos]
            pos[end * 2] += ball.velocity[end] * dt / count
            if (this.free(pos, ball.radius, ball.y)) {
              ball.pos = pos
            } else {
              if (Math.abs(ball.velocity[end]) > .5) {
                audio.tone(ball.pos, Math.min(.2, .05 * Math.abs(ball.velocity[end])), .12, 140, 78, 'sine', .4, .001)
                audio.noise(ball.pos, .03 * Math.abs(ball.velocity[end]), .05, 500, 1, 'bandpass', .3, .001)
              }
              ball.velocity[end] *= -.52
            }
          }
        }
        const drag = Math.max(0, 1 - (.32 + distance * .16 + (ball.flat ? 5 : 0)) * dt / Math.max(distance, .1))
        ball.velocity = ball.velocity.map(v => v * drag)
        ball.rotation.premultiply(
          new Quat().setFromAxisAngle(new Vec3(ball.velocity[1] / distance, 0, -ball.velocity[0] / distance),
            distance * dt / ball.radius)
        )
        if ((ball.roll -= dt) < 0 && distance > .25) {
          ball.roll = .22
          audio.noise(ball.pos, Math.min(.05, .014 * distance), .3, 240 + distance * 40, 1.2, 'bandpass', .4, .1)
        }
      } else if (ball.kind === 'red' && ball.his && !ball.back && away > 7 && !game.save.felt.ball) {
        if (!ball.at) ball.at = [pos[0], pos[2]]
        ball.wait = (ball.wait || 0) + dt
        if (ball.wait > 9 && !this.lit(ball)) {
          ball.back = 1
          game.save.felt.ball = 1
          game.save.hints++
        }
      } // it lies out there in the dark for a while
      if (ball.back === 1) {
        const distance = Math.max(away, .1)
        const scale = Math.min(1.7, .35 + away * .22)
        if (away < 1.5 || (ball.gone = (ball.gone || 0) + dt) > 25) {
          ball.back = 2
        } else {
          ball.velocity[0] += (-dx / distance * scale - ball.velocity[0]) * Math.min(1, dt * 2)
          ball.velocity[1] += (-dz / distance * scale - ball.velocity[1]) * Math.min(1, dt * 2)
        }
      }
      if (ball.flat < 2) ball.flat = Math.min(2, ball.flat + dt * .9)
      const flat = ball.flat ? 1 - .62 * (ball.flat - 1) : 1
      ball.mesh.scale.set(2 - flat > 1.12 ? 1.12 : 2 - flat, flat, 2 - flat > 1.12 ? 1.12 : 2 - flat)
      ball.mesh.position.set(ball.pos[0] - origin[0], ball.y - ball.radius * (1 - flat), ball.pos[2] - origin[2])
      if (ball.flat) {
        this.up ||= new Quat()
        ball.rotation.slerp(this.up, Math.min(1, dt * 3))
      }
      ball.mesh.quaternion.copy(ball.rotation)
    }
  }

  lit(ball) {
    return this.game.lampOn && this.game.save.lamp > 0 && this.game.beamHits([...ball.pos]) &&
      Math.hypot(ball.pos[0] - this.game.player.pos[0], ball.pos[2] - this.game.player.pos[2]) < 9
  }
}
