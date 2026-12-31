import { climb, drop } from './climb.js'

export class Player {
  constructor(world) {
    this.world = world
    this.pos = [0, 0, 0]
    this.velocity = [0, 0, 0]
    this.yaw = 0
    this.pitch = 0
    this.height = 1.68
    this.crouch = false
    this.bob = 0
    this.step = 0
    this.buffer = []
    this.onLadder = false
    this.lean = 0
    this.moving = 0
  }

  update(dt, inp, speedMul = 1) {
    this.up2 = Math.max(0, (this.up2 || 0) - dt)
    if (this.climb) return this.haul(dt)
    if (this.rung) return climb(this, dt, inp, speedMul)
    if (this.surf !== undefined && this.swims(dt, inp, speedMul)) return
    this.swim = 0
    this.air = this.world.current?.type === 'duct' && !this.world.current.big
    const world = this.world
    const pos = this.pos
    const radius = .27
    const forward = inp.y
    const inward = inp.x
    const cosine = Math.cos(this.yaw)
    const sine = Math.sin(this.yaw)
    let pace = (this.air && this.height < 1.3 ? inp.run ? 2.7 : 1.9 : this.crouch ? 1.1 : inp.run ? 3.7 : 2.05) *
      speedMul
    // no room to stand up
    const low = !this.crouch && (this.height < 1.3 || this.air) &&
      world.solid(pos, radius * .9, pos[1] + 1.12, pos[1] + 1.76, this.buffer).length > 0
    this.height += (Math.max(this.crouch || low ? .95 : 1.68, this.minH || 0) - this.height) *
      Math.min(1, dt * ((this.rise = Math.max(0, (this.rise || 0) - dt)) ? 3 : 9))
    let wantX = (-sine * forward + cosine * inward) * pace
    let wantZ = (-cosine * forward - sine * inward) * pace
    const room = world.current
    this.onLadder = false
    if (room?.type === 'drift' && world.rooms.has(room.id)) {
      return this.fly(dt, forward, inward, inp.run ? 1.7 : 1, world.rooms.get(room.id))
    }
    this.aloft = 0
    const fullRoom = world.rooms.get(room?.id)
    const top = fullRoom && fullRoom.size[1] < 4 ? fullRoom.origin[1] + fullRoom.size[1] - 1.78 : 1e9
    const follow = Math.min(1, dt * (this.onGround ? 10 : 4))
    this.top = top
    this.base ??= pos[1]
    this.velocity[0] += (wantX - this.velocity[0]) * follow
    this.velocity[2] += (wantZ - this.velocity[2]) * follow
    for (const place of [0, 2]) { // slide along boxes
      pos[place] += this.velocity[place] * dt
      for (const box of world.solid(pos, radius, pos[1] + .05, pos[1] + this.height + .08, this.buffer)) {
        if (box[6] || !this.bars(box, top)) continue
        const middle = pos[place]
        const lower = box[place] - radius
        const upper = box[place + 3] + radius
        const edge = middle - lower < upper - middle ? lower : upper
        if (Math.abs(edge - middle) < .35) {
          pos[place] = edge
          this.velocity[place] = 0
        }
      }
    }
    this.round(radius, .05, .08)
    let ground = -1e9
    for (const box of world.solid(pos, radius * .6, pos[1] - 1.2, pos[1] + .42, this.buffer)) {
      if (box[4] <= pos[1] + .42) ground = Math.max(ground, box[4])
    }
    if (this.velocity[1] > 0 && !this.onGround &&
      (fullRoom && pos[1] + this.height + .12 > fullRoom.origin[1] + fullRoom.size[1] ||
        world.solid(pos, radius * .8, pos[1] + this.height - .1, pos[1] + this.height + .1, this.buffer).length))
    {
      this.velocity[1] = 0
    }
    const was = this.onGround
    const fell = this.velocity[1]
    if (pos[1] > ground + .02) {
      if (ground < -1e8 && !world.rooms.has(world.current?.id)) { this.velocity[1] = 0 }
      else {
        this.velocity[1] -= 9 * dt
        pos[1] = Math.max(ground, pos[1] + this.velocity[1] * dt)
        if (pos[1] === ground) this.velocity[1] = 0
      }
    } else {
      pos[1] += (ground - pos[1]) * Math.min(1, dt * 14)
      this.velocity[1] = 0
    }
    this.onGround = pos[1] <= ground + .03
    if (this.onGround) this.base = ground
    const distance = Math.hypot(this.velocity[0], this.velocity[2])
    this.moving = distance
    this.bob += distance * dt * 2.1
    this.step += distance * dt / (this.crouch ? .9 : .78)
    this.stepped = null
    if (!this.onGround) this.step = .3
    if (this.step > 1 || !was && this.onGround && fell < -1.2) {
      this.step %= 1
      this.stepped = 'walk'
    }
    if ((this.look = (this.look || 0) - dt) < 0) {
      this.look = .12
      const drag = [pos[0] - sine * .5, pos[1], pos[2] - cosine * .5]
      let upper = 0
      if (this.onGround && this.height > 1.5) {
        for (const box of world.solid(drag, .2, pos[1] + .43, pos[1] + 1.7, this.buffer))
          upper = Math.max(upper, box[4])
      }
      this.hurdle = upper > 0 && upper < Math.min(pos[1] + .98, top)
    }
  }

  // ---- deep water. surf is the height of the surface where he is, set by the game; undefined where there is none. His
  // body lies flat then: p is just under him, h the short way up to his eyes
  swims(dt, inp, share) {
    const pos = this.pos
    const velocity = this.velocity
    const world = this.world
    const surf = this.surf
    const ahead = inp.y
    const sideways = inp.x
    const pitch = this.pitch
    const radius = .27
    let ground = -1e9
    for (const box of world.solid(pos, radius * .6, pos[1] - 2.6, pos[1] + .3, this.buffer)) {
      if (box[4] <= pos[1] + .32) ground = Math.max(ground, box[4])
    }
    const room = world.current
    const fullRoom = world.rooms.get(room?.id)
    const eye = pos[1] + this.height
    const duck = this.crouch
    if (!this.swim) {
      if (!(surf - pos[1] > 1.42 || duck && surf - pos[1] > .5 && this.onGround)) return false
      const eyeHeight = Math.min(eye, surf + .5)
      this.swim = 1
      this.height = .34
      pos[1] = eyeHeight - .34
      this.onLadder = false
      velocity[1] = Math.min(0, velocity[1]) * .4
      this.dip = 1
    } // it is shallow enough to stand
    else if (!duck && ground > -1e8 && surf - ground < 1.28 && eye > surf - .35 &&
      !world.solid(pos, radius * .8, ground + .45, ground + 1.5, this.buffer).length)
    {
      this.swim = 0
      this.height = eye - ground
      pos[1] = ground
      velocity[1] = 0
      this.onGround = true
      return false
    }
    // at the surface he stays there, unless he looks well down
    this.aloft = 0
    this.onGround = false
    this.height = .34
    const dir = this.dir()
    const cosine = Math.cos(this.yaw)
    const sine = Math.sin(this.yaw)
    const pace = (inp.run ? 5.4 : 3.6) * share * dt
    const under = surf + .1 - eye
    const top = under < .12
    const flat = top && pitch > -.42 && !duck
    const distance = flat ? Math.hypot(dir[0], dir[2]) || 1 : 1
    velocity[0] += (dir[0] / distance * ahead + cosine * sideways) * pace
    velocity[2] += (dir[2] / distance * ahead - sine * sideways) * pace
    if (!flat) velocity[1] += dir[1] * ahead * pace
    velocity[1] += (duck ? -.7 : top ? under * 9 : 1.1) * dt
    if (this.up2 > 0) velocity[1] += 3 * dt
    const drag = Math.exp(-dt * 2.1)
    velocity[0] *= drag
    velocity[2] *= drag
    velocity[1] *= top && !duck && flat ? Math.exp(-dt * 5) : drag
    const was = [pos[0], pos[2]]
    let wall = 0
    for (const x of [0, 2]) {
      pos[x] += velocity[x] * dt
      for (const box of world.solid(pos, radius, pos[1] + .1, pos[1] + .44, this.buffer)) {
        if (box[6]) continue
        const lower = box[x] - radius
        const upper = box[x + 3] + radius
        const edge = pos[x] - lower < upper - pos[x] ? lower : upper
        if (Math.abs(edge - pos[x]) < .35) {
          pos[x] = edge
          velocity[x] = 0
          wall = 1
        }
      }
    }
    this.round(radius, .1, .1)
    pos[1] += velocity[1] * dt
    for (const box of world.solid(pos, radius * .8, pos[1], pos[1] + .46, this.buffer)) {
      const u = box[4] - pos[1]
      const stepUp = pos[1] + .46 - box[1]
      if (u < .3 && u <= stepUp) {
        pos[1] = box[4]
        velocity[1] = Math.max(0, velocity[1])
      } else if (stepUp < .3) {
        pos[1] = box[1] - .46
        velocity[1] = Math.min(0, velocity[1])
      }
    }
    if (fullRoom) {
      const lower = fullRoom.origin[1] + .02
      const upper = fullRoom.origin[1] + fullRoom.size[1] - .5
      if (pos[1] < lower && !(room.type === 'ladder' && fullRoom.room.down)) {
        pos[1] = lower
        velocity[1] = Math.max(0, velocity[1])
      }
      if (pos[1] > upper) {
        pos[1] = upper
        velocity[1] = Math.min(0, velocity[1])
      }
    }
    if (pos[1] > surf - .24) {
      pos[1] = surf - .24 + (pos[1] - surf + .24) * Math.exp(-dt * 9)
      velocity[1] = Math.min(velocity[1], 0)
    }
    // an edge within reach: up and over
    if (wall && top && (ahead > .3 || this.up2 > 0)) {
      const origin = [pos[0] - sine * .55, surf, pos[2] - cosine * .55]
      let upper = -1e9
      for (const box of world.solid(origin, .16, surf - .5, surf + .55, this.buffer)) upper = Math.max(upper, box[4])
      if (upper > surf - .5 && upper < surf + .5 &&
        !world.solid(origin, .2, upper + .06, upper + 1.3, this.buffer).length)
      {
        this.climb = { time: 0, from: [...pos], to: [origin[0], upper, origin[2]], eye }
        this.swim = 0
        return true
      }
    }
    const speedNow = Math.hypot(pos[0] - was[0], pos[2] - was[1]) / Math.max(dt, 1e-4)
    this.moving = Math.min(1.2, speedNow)
    this.bob += dt * .4
    this.stepped = null
    this.stroke = (this.stroke || 0) + (Math.abs(ahead) + Math.abs(sideways) > .1 ? dt * (inp.run ? 1.15 : .8) : 0)
    if (this.stroke > 1) {
      this.stroke = 0
      this.pull = top ? 1 : 2
    }
    this.hurdle = false
    this.base = pos[1]
    return true
  }

  haul(dt) { // out over the edge, eyes first
    // through a window: a leg over the sill, head down under the frame, and the other leg after
    if (this.climb.middle) {
      const climb = this.climb
      const pos = this.pos
      const smooth = x => x * x * (3 - 2 * x)
      climb.time = Math.min(1, climb.time + dt / 1.7)
      const time = climb.time
      const i = time < .5
      const u = smooth(i ? time * 2 : time * 2 - 1)
      const start = i ? climb.from : climb.middle
      const end = i ? climb.middle : climb.to
      const eye = climb.sill + .62
      pos[0] = start[0] + (end[0] - start[0]) * u
      pos[2] = start[2] + (end[2] - start[2]) * u
      const y = i ? climb.eye + (eye - climb.eye) * u : eye + (climb.to[1] + 1.4 - eye) * u
      pos[1] = climb.from[1] + (climb.to[1] - climb.from[1]) * time +
        Math.sin(Math.PI * time) ** .7 * (climb.sill - climb.from[1])
      this.height = y - pos[1]
      this.velocity = [0, 0, 0]
      this.moving = .4
      this.stepped = null
      if (time === 1) {
        this.climb = null
        this.onGround = true
        this.base = pos[1]
        this.rise = .6
        this.crouch = false
        this.stepped = 'walk'
      }
      return
    }
    const climb = this.climb
    const pos = this.pos
    climb.time = Math.min(1, climb.time + dt / .75)
    const time = climb.time * climb.time * (3 - 2 * climb.time)
    const eyeAt = climb.eye + (climb.to[1] + .8 - climb.eye) * Math.min(1, time * 1.35)
    pos[0] = climb.from[0] + (climb.to[0] - climb.from[0]) * time
    pos[2] = climb.from[2] + (climb.to[2] - climb.from[2]) * time
    pos[1] = climb.from[1] + (climb.to[1] - climb.from[1]) * time
    this.height = eyeAt - pos[1]
    this.velocity = [0, 0, 0]
    this.moving = .4
    this.stepped = null
    if (climb.time === 1) {
      this.climb = null
      this.onGround = true
      this.base = pos[1]
      this.crouch = false
      this.rise = 1.4
    }
  }

  jump() {
    if (this.rung) return drop(this)
    if (this.swim) {
      this.up2 = .5
      return
    }
    if (!this.onGround || this.onLadder || this.aloft || this.height < 1.3 || this.minH > .3) return
    this.velocity[1] = 3.35
    this.pos[1] += .025
    this.onGround = false
    this.stepped = 'walk'
  }

  // what he cannot get over: anything too high to step on from where his feet are, and thin things (railings, glass),
  // and whatever is too near the ceiling to stand on
  bars(box, top) {
    const y = this.pos[1]
    return box[4] > y + .38 || box[4] > top ||
      box[4] > this.base + .85 && box[4] > y + .05 &&
        (box[6] ? box[6] * 2 : Math.min(box[3] - box[0], box[5] - box[2])) < .2
  }

  round(girth, bottom, top) { // slide around what is round
    const pos = this.pos
    const velocity = this.velocity
    for (const box of this.world.solid(pos, girth, pos[1] + bottom, pos[1] + this.height + top, this.buffer)) {
      if (box[6] && (this.aloft || this.bars(box, this.top))) {
        const x = pos[0] - (box[0] + box[3]) / 2
        const z = pos[2] - (box[2] + box[5]) / 2
        const distance = Math.hypot(x, z)
        const radius = box[6] + girth
        if (radius - distance > .4 || distance < .01) continue
        const awayX = x / distance
        const awayZ = z / distance
        const inward = velocity[0] * awayX + velocity[2] * awayZ
        pos[0] += awayX * (radius - distance)
        pos[2] += awayZ * (radius - distance)
        if (inward < 0) {
          velocity[0] -= awayX * inward
          velocity[2] -= awayZ * inward
        }
      }
    }
  }

  // no weight: he drifts where he looks, slows on the air, and comes softly off whatever he meets
  fly(dt, forward, inward, share, loaded) {
    const pos = this.pos
    const velocity = this.velocity
    const dir = this.dir()
    const world = this.world
    const radius = .27
    const cosine = Math.cos(this.yaw)
    const sine = Math.sin(this.yaw)
    const push = 1.7 * share * dt
    if (!this.aloft) {
      this.aloft = 1
      velocity[1] = Math.max(velocity[1], .34)
    }
    this.height += (1.02 - this.height) * Math.min(1, dt * 1.6)
    this.moving = 0
    this.stepped = null
    this.crouch = false
    velocity[0] += (dir[0] * forward + cosine * inward) * push
    velocity[1] += dir[1] * forward * push
    velocity[2] += (dir[2] * forward - sine * inward) * push
    const distance = Math.hypot(...velocity)
    const drag = Math.exp(-dt * (.32 + Math.max(0, distance - 1.6) * 1.4))
    for (let i = 0; i < 3; i++) velocity[i] *= drag
    for (const x of [0, 2]) {
      pos[x] += velocity[x] * dt
      for (const box of world.solid(pos, radius, pos[1] + .12, pos[1] + this.height + .1, this.buffer)) {
        if (box[6]) continue
        const lower = box[x] - radius
        const upper = box[x + 3] + radius
        const edge = pos[x] - lower < upper - pos[x] ? lower : upper
        if (Math.abs(edge - pos[x]) < .35) {
          pos[x] = edge
          velocity[x] *= -.3
        }
      }
    }
    this.round(radius, .12, .1)
    pos[1] += velocity[1] * dt
    const lower = loaded.origin[1] + .02
    const upper = loaded.origin[1] + loaded.size[1] - this.height - .22
    if (pos[1] < lower) {
      pos[1] = lower
      velocity[1] = Math.abs(velocity[1]) * .3
    }
    if (pos[1] > upper) {
      pos[1] = upper
      velocity[1] = -Math.abs(velocity[1]) * .3
    }
    for (const box of world.solid(pos, radius * .8, pos[1] + .02, pos[1] + this.height + .1, this.buffer)) {
      const up = box[4] - pos[1]
      const overlap = pos[1] + this.height + .1 - box[1]
      if (up < .3 && up <= overlap) {
        pos[1] = box[4]
        velocity[1] = Math.abs(velocity[1]) * .3
      } else if (overlap < .3) {
        pos[1] = box[1] - this.height - .1
        velocity[1] = -Math.abs(velocity[1]) * .3
      }
    }
  }

  camera(cam, origin, time) {
    const bob = Math.min(1, this.moving / 2)
    const y = Math.sin(this.bob * 2) * .022 * bob + Math.sin(time * .9) * .004 +
      (this.swim ? Math.sin(time * 1.7) * .018 : 0)
    const x = Math.cos(this.bob) * .018 * bob
    cam.position.set(this.pos[0] - origin[0] + Math.cos(this.yaw) * x, this.pos[1] - origin[1] + this.height + y,
      this.pos[2] - origin[2] - Math.sin(this.yaw) * x)
    cam.rotation.set(this.pitch, this.yaw, -x * .15 + (this.swim ? Math.sin((this.stroke || 0) * 6.283) * .022 : 0),
      'YXZ')
    cam.updateMatrixWorld()
  }

  dir() {
    const cosine = Math.cos(this.pitch)
    return [-Math.sin(this.yaw) * cosine, Math.sin(this.pitch), -Math.cos(this.yaw) * cosine]
  }
}
