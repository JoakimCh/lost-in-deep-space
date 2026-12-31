// The robots that still keep the place: scrubbers in the corridors, gardeners with a can, welders on the torn walls.
// Peaceful, busy, and not much company.
// They look after the ship but never visibly change it. Nothing here is saved.
import { pose } from '../render/poses.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { MATERIAL } from '../ship/geo.js'
import { Welders } from './welders.js'
import { Vec3, Quat } from '../lib/maths.js'
import { scrubber, gardener, collector, HOLE, SCOOP } from '../ship/bots.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('robots')
const WAIT = 25 /* seconds a dead rat is his to take */
const TAU = Math.PI * 2
const CELL_SIZE = .25

const turn = (robot, yaw, pace) => {
  let place = yaw - robot.yaw
  place = Math.atan2(Math.sin(place), Math.cos(place))
  robot.yaw += place * Math.min(1, pace)
  return Math.abs(place)
}

// rig.x: rides on the telescope, rig.y: nods with the spout. ia.x: how far tipped, ia.w: metres of telescope
const GPOSE = pose(
  `
    /*hatch*/fn poseg(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (r.y > .5) {
        q.z = select(.16 + (q.z - .16) * (1. + min(a.w, 0.) * 1.65), q.z, isN > .5);
        let t = a.x * .62;
        let c = cos(t);
        let s = sin(t);
        let o = vec3f(0., .92, .16) * (1. - isN);
        q -= o;
        q = vec3f(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
        q += o;
      }
      q.y += r.x * a.w * (1. - isN);
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)
const CPOSE = pose(
  `
    /*hatch*/fn posec(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let c = cos(ip.w);
      let s = sin(ip.w);
      let q = p * select(a.z, 1., isN > .5);
      return vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x) + ip.xyz * (1. - isN);
    }
  `
)
const FPOSE = pose(
  `
    fn posef(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) { q.y = ${HOLE.height} - (${HOLE.height} - q.y) * (1. - a.x * .94); }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)
// rig.y: the scoop. ia.x: how far it is raised
const TILT = .62
const SPOSE = pose(
  `
    /*hatch*/fn poses(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (r.y > .5) {
        let t = a.x * ${TILT};
        let c = cos(t);
        let s = sin(t);
        let o = vec3f(0., ${SCOOP.y}, ${SCOOP.z}) * (1. - isN);
        q -= o;
        q = vec3f(q.x, c * q.y + s * q.z, c * q.z - s * q.y);
        q += o;
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)
// a gardener on its way through the hatch: neck down, spout pushed in. Its head is 1.05 m up otherwise, and the hole is
// .74
const TUCK = -.4

export class Robots {
  constructor(renderer, world, player, audio) {
    Object.assign(this, { renderer, world, player, audio, homes: [], crew: [], time: 0 })
    const low = renderer.tier.low
    let geo = start(8)
    scrubber(geo)
    this.scrub = new Herd(renderer, 'i', 3, inst(geo, []), CPOSE)
    let rig = []
    geo = start(9)
    gardener(geo, normal => {
      for (let i = normal; i < geo.vertexCount; i++) rig[i * 4] = 1
    }, normal => {
      for (let i = normal; i < geo.vertexCount; i++) rig[i * 4 + 1] = 1
    })
    this.water = new Herd(renderer, 'i', 3, inst(geo, rig), GPOSE)
    rig = []
    geo = start(10)
    collector(geo, normal => {
      for (let i = normal; i < geo.vertexCount; i++) rig[i * 4 + 1] = 1
    })
    this.sweep = new Herd(renderer, 'i', 2, inst(geo, rig), SPOSE)
    this.weld = new Welders(this)
    geo = start(11)
    const width = HOLE.width / 2
    for (let i = 0; i < 7; i++) {
      geo.set(MATERIAL.CERAMIC, i % 2 ? [.78, .79, .78] : [.9, .9, .87], { rust: .04, grow: 0, variant: 2 }).slab(
        -width,
        .012 + i * .104,
        .085,
        width,
        .108 + i * .104,
        .1 + (i === 0) * .012,
        .004
      )
    }
    this.flap = new Herd(renderer, 'i', 12, inst(geo, []), FPOSE)
    geo = start(12)
    geo.set(MATERIAL.LAMP, [1, .62, .22], { rust: 0, grow: 0, variant: 1 }).box(0, 0, 0, .005, .022, .005, 0)
    this.spark = new Herd(renderer, 'i', low ? 40 : 90, inst(geo, []))
    geo = start(13)
    geo.set(MATERIAL.GLOW, [.3, .4, .43], { rust: 0, grow: 0, variant: 1 }).box(0, 0, 0, .004, .035, .004, 0)
    this.drop = new Herd(renderer, 'i', 40, inst(geo, []))
    world.listeners.push((event, loaded) => event === 'load' ? this.load(loaded) : this.unload(loaded))
  }

  load(loaded) {
    for (const hatch of loaded.hatches || []) {
      const own = luckOf('robot', loaded.room.seed, hatch.tag)
      const pots = (loaded.pots || []).filter(pot => pot[1] < 1.5)
      const kind = pots.length ? 'water' : 'scrub'
      this.homes.push({ loaded, kind, tag: hatch.tag, pots, normal: hatch.normal, side: hatch.side, deep: hatch.deep,
        yaw: Math.atan2(...hatch.normal), pos: hatch.pos.map((v, i) => v + loaded.origin[i]), open: 0, bot: null,
        time: 2 + own.random() * 25, fresh: own.chance(.5), size: 1, speed: 0, id: 0, luck: own })
    }
    this.weld.load(loaded)
  }

  unload(loaded) {
    this.homes = this.homes.filter(home => home.loaded !== loaded)
    this.crew = this.crew.filter(robot => robot.loaded !== loaded && robot.hatch.loaded !== loaded || this.empty(robot))
    this.weld.unload(loaded)
  }

  // which quarter metres of a room a robot fits on, from the room's own colliders
  grid(loaded) {
    if (loaded.fits) return loaded.fits
    const total = Math.round(loaded.size[0] / CELL_SIZE)
    const count = Math.round(loaded.size[2] / CELL_SIZE)
    const blocked = new Uint8Array(total * count)
    const colliders = loaded.colliders
    const radius = .27
    for (let x = 0; x < total; x++) blocked[x] = blocked[(count - 1) * total + x] = 1
    for (let z = 0; z < count; z++) blocked[z * total] = blocked[z * total + total - 1] = 1
    for (let i = 0; i < colliders.length; i += 6) {
      if (colliders[i + 4] > .05 && colliders[i + 1] < 1.1) {
        for (let z = Math.max(0, Math.ceil((colliders[i + 2] - radius) / CELL_SIZE - .5));
          z < count && (z + .5) * CELL_SIZE < colliders[i + 5] + radius; z++)
        {
          for (let x = Math.max(0, Math.ceil((colliders[i] - radius) / CELL_SIZE - .5));
            x < total && (x + .5) * CELL_SIZE < colliders[i + 3] + radius; x++)
          {
            blocked[z * total + x] = 1
          }
        }
      }
    }
    return loaded.fits = { nx: total, nz: count, blocked }
  }

  cell(loaded, pos) {
    const grid = this.grid(loaded)
    return Math.max(0, Math.min(grid.nz - 1, Math.floor((pos[2] - loaded.origin[2]) / CELL_SIZE))) * grid.nx +
      Math.max(0, Math.min(grid.nx - 1, Math.floor((pos[0] - loaded.origin[0]) / CELL_SIZE)))
  }

  // every cell's distance to pos, as far as it goes; null if nobody can stand there
  flood(loaded, pos) {
    const { nx: columns, blocked } = this.grid(loaded)
    const steps = new Int32Array(blocked.length).fill(-1)
    let queue = [this.cell(loaded, pos)]
    steps[queue[0]] = 0
    for (let distance = 1; queue.length; distance++) {
      const nextQueue = []
      for (const step of queue) {
        for (const index of [1, -1, columns, -columns]) {
          const next = step + index
          if (next >= 0 && next < blocked.length && !blocked[next] && steps[next] < 0) {
            steps[next] = distance
            nextQueue.push(next)
          }
        }
      }
      queue = nextQueue
    }
    return steps
  }

  middle(loaded, i) {
    const columns = this.grid(loaded).nx
    return [loaded.origin[0] + (i % columns + .5) * CELL_SIZE, loaded.origin[1],
      loaded.origin[2] + (Math.floor(i / columns) + .5) * CELL_SIZE]
  }

  way(loaded, from, to) { // walk downhill, then cut the corners
    const { nx: columns, blocked } = this.grid(loaded)
    const steps = this.flood(loaded, to)
    const path = []
    let i = this.cell(loaded, from)
    if (steps[i] < 0) {
      let best = -1
      for (const index of [1, -1, columns, -columns, columns + 1, columns - 1, -columns + 1, -columns - 1, 2, -2,
        2 * columns, -2 * columns, 3, -3, 3 * columns, -3 * columns])
      {
        if (steps[i + index] >= 0 && (best < 0 || steps[i + index] < steps[best])) best = i + index
      }
      if (best < 0) return null
      i = best
      path.push(this.middle(loaded, i))
    }
    while (steps[i] > 0) {
      let cell = i
      for (const index of [1, -1, columns, -columns]) {
        if (steps[i + index] >= 0 && steps[i + index] < steps[cell]) cell = i + index
      }
      if (cell === i) break
      i = cell
      path.push(this.middle(loaded, i))
    }
    path.push([...to])
    const see = (from, eye) => {
      const rows = Math.ceil(Math.hypot(eye[0] - from[0], eye[2] - from[2]) / .1)
      for (let j = 1; j < rows; j++) {
        if (blocked[
          this.cell(loaded, [from[0] + (eye[0] - from[0]) * j / rows, 0, from[2] + (eye[2] - from[2]) * j / rows])
        ]) {
          return false
        }
      }
      return true
    }
    const out = []
    let at = from
    for (let j = 0; j < path.length;) {
      let next = j
      while (next + 1 < path.length && next - j < 40 && see(at, path[next + 1])) next++
      out.push(path[next])
      at = path[next]
      j = next + 1
    }
    return out
  }

  // ---- the collector. It comes for a dead rat nobody has picked up, in the room of its hatch or the next one, if the
  // door there is open
  doors(here, there) { // the open door between two rooms: [a place in front of it in `here`, one in `there`]
    for (const door of this.world.doors.values()) {
      if (!['open', 'door', 'gate'].includes(door.kind) || door.lock || door.leaf && door.opening < .8 ||
        !(door.roomA?.id === here.id && door.roomB?.id === there.id ||
          door.roomA?.id === there.id && door.roomB?.id === here.id))
      {
        continue
      }
      const i = door.axis === 'x' ? 0 : 2
      const sign = Math.sign(there.origin[i] + there.size[i] / 2 - door.pos[i])
      const throughDoor = length => {
        const v = [door.pos[0], here.origin[1], door.pos[2]]
        v[i] += sign * length
        return v
      }
      return [throughDoor(-.65), throughDoor(.65)]
    }
    return null
  }

  route(here, from, there, to) {
    if (here === there) return this.way(here, from, to)
    const steps = this.doors(here, there)
    if (!steps) return null
    const u = this.way(here, from, steps[0])
    const v = u && this.way(there, steps[1], to)
    return v && [...u, steps[1], ...v]
  }

  dead(home) { // [the rat, where to stop in front of it, the way there]
    const game = this.game
    if (!game?.pack) return null
    for (const item of game.items.keys()) {
      const lay = item.lay
      if (item.kind !== 'rat' || !lay || item.claimed ||
        game.elapsed - (lay.at > game.elapsed ? 0 : lay.at || 0) < WAIT ||
        Math.abs(item.worldPos[1] - item.room.origin[1]) > .05 ||
        Math.abs(item.room.origin[1] - home.loaded.origin[1]) > .5 ||
        item.room.wet && this.world.level(item.room) > .02)
      {
        continue
      }
      const { blocked, nx: columns } = this.grid(item.room)
      const front = this.front(home)
      let best = null
      let nearest = 1e9
      for (let i = 0; i < blocked.length; i++) {
        if (blocked[i]) continue
        const cell = this.middle(item.room, i)
        const distance = Math.hypot(cell[0] - item.worldPos[0], cell[2] - item.worldPos[2])
        const cost = Math.abs(distance - .72) + Math.hypot(cell[0] - front[0], cell[2] - front[2]) * .02
        if (distance > .56 && distance < .95 && cost < nearest) {
          nearest = cost
          best = cell
        }
      }
      if (!best) continue
      const way = this.route(home.loaded, front, item.room, best)
      if (way) return { item, at: best, way }
    }
    return null
  }

  fetch(hatch) { // send it out, if there is something to fetch. true: it is on its way
    if (this.crew.some(robot => robot.kind === 'sweep') || this.peeks(hatch)) return false
    const job = this.dead(hatch)
    if (!job) return false
    job.item.claimed = 1
    const bot = { kind: 'sweep', luck: hatch.luck, hatch, loaded: hatch.loaded, pos: this.inside(hatch, 1.15),
      yaw: hatch.yaw - hatch.side * 1.5708, speed: 0, phase: 1, size: 1, id: 0, state: 'out', path: [...job.way], job,
      left: [], time: 0, soundWait: 0 }
    this.servo(hatch.pos)
    hatch.bot = bot
    this.crew.push(bot)
    return true
  }

  // it is gone, and what it carried with it
  empty(robot) {
    robot.hatch.bot = null
    robot.hatch.time = 30
    if (robot.cargo) this.renderer.scene.remove(robot.cargo)
    if (robot.job && !robot.cargo) robot.job.item.claimed = 0
    robot.cargo = null
    return false
  }

  carry(robot) { // the rat lies across the scoop and goes where that goes
    const origin = this.renderer.origin
    const along = robot.phase * TILT
    const y = SCOOP.y + Math.sin(along) * SCOOP.reach - Math.cos(along) * (SCOOP.y - .009)
    const z = SCOOP.z + Math.cos(along) * SCOOP.reach + Math.sin(along) * (SCOOP.y - .009)
    const shown = robot.on ??= 0
    const u = [robot.pos[0] + Math.sin(robot.yaw) * z, robot.pos[1] + y, robot.pos[2] + Math.cos(robot.yaw) * z]
    robot.cargo.position.set(u[0] - origin[0], u[1], u[2] - origin[2])
    robot.cargo.quaternion.setFromAxisAngle(new Vec3(0, 1, 0), robot.yaw).multiply(
      new Quat().setFromAxisAngle(new Vec3(1, 0, 0), -along)
    ).multiply(new Quat().setFromAxisAngle(new Vec3(0, 1, 0), 1.571))
  }

  // there, under it, up, and home as fast as it can. If he has taken the rat meanwhile it looks at the place for a
  // while
  collect(robot, dt, go) {
    const game = this.game
    const hatch = robot.hatch
    const { item } = robot.job
    const here = this.world.roomAtPos(...robot.pos)
    const room = here && this.world.rooms.get(here.id)
    if (room) robot.loaded = room
    const home = () => {
      robot.state = 'home'
      robot.path = this.route(robot.loaded, robot.pos, hatch.loaded, this.front(hatch)) || [this.front(hatch)]
    }
    const there = game.items.has(item)
    const face = () => turn(robot, Math.atan2(item.worldPos[0] - robot.pos[0], item.worldPos[2] - robot.pos[2]), dt * 6)
    if (robot.state === 'work') {
      if (!there) {
        robot.state = 'puzzled'
        robot.time = 0
        return true
      }
      if (!robot.path.length || go(robot.path[0], 1.2) && (robot.path.shift(), !robot.path.length)) {
        robot.state = 'aim'
        robot.time = 0
      }
    } else if (robot.state === 'aim') {
      robot.speed = 0
      robot.time += dt
      if (!there) {
        robot.state = 'puzzled'
        robot.time = 0
        return true
      }
      if (face() < .03 && robot.time > .5) {
        robot.phase = Math.max(0, robot.phase - dt * 2)
        if (!robot.phase) {
          robot.state = 'under'
          robot.time = 0
          this.servo(robot.pos)
        }
      }
    } else if (robot.state === 'under') { // its edge goes in under the rat
      if (!there) {
        robot.state = 'puzzled'
        robot.time = 0
        return true
      }
      const length = Math.hypot(item.worldPos[0] - robot.pos[0], item.worldPos[2] - robot.pos[2]) - SCOOP.z -
        SCOOP.reach
      face()
      robot.time += dt
      if (length > .01 && robot.time < 5) {
        const stride = Math.min(length, .22 * dt)
        robot.pos[0] += Math.sin(robot.yaw) * stride
        robot.pos[2] += Math.cos(robot.yaw) * stride
        robot.speed = .22
        return true
      }
      robot.speed = 0
      robot.cargo = game.items.get(item)
      game.items.delete(item)
      game.save.lay = (game.save.lay || []).filter(cell => cell !== item.lay)
      {
        const items = item.room.items
        const i = items.indexOf(item)
        if (i >= 0) items.splice(i, 1)
      }
      robot.state = 'up'
      this.servo(robot.pos)
    } else if (robot.state === 'up') {
      robot.phase = Math.min(1, robot.phase + dt * 1.3)
      if (robot.phase === 1) {
        this.audio.chirp(robot.pos)
        home()
      }
    } else if (robot.state === 'puzzled') {
      robot.time += dt
      robot.speed = 0
      robot.phase = Math.min(1, robot.phase + dt)
      robot.yaw += Math.sin(robot.time * 2.4) * dt * 1.1
      if (robot.time > 2.8) {
        this.audio.chirp(robot.pos)
        home()
      }
    } else if (robot.state === 'home') {
      if (!robot.path.length || go(robot.path[0], 1.5) && (robot.path.shift(), !robot.path.length)) {
        robot.state = 'in'
        robot.loaded = hatch.loaded
        this.servo(hatch.pos)
      }
    }
    return true
  }

  jobs(home) { // where it means to go this round
    const { loaded } = home
    const steps = this.flood(loaded, this.front(home))
    const out = []
    let far = []
    for (let i = 0; i < steps.length; i++) {
      if (steps[i] > 4) far.push(i)
    }
    if (!far.length) return out
    if (home.kind === 'water') {
      const pots = home.luck.shuffle(home.pots.map(pot => pot.map((v, i) => v + loaded.origin[i])))
      for (const pot of pots) {
        let best = -1
        let nearest = .26
        for (const i of far) {
          const cell = this.middle(loaded, i)
          const cost = Math.abs(Math.hypot(cell[0] - pot[0], cell[2] - pot[2]) - .62)
          if (cost < nearest) {
            nearest = cost
            best = i
          }
        }
        if (best >= 0) out.push({ pos: this.middle(loaded, best), pot })
        if (out.length > 3) break
      }
    }
    if (!out.length) {
      for (let i = 0; i < 5; i++) out.push({ pos: this.middle(loaded, home.luck.pick(far)) })
    }
    return out
  }

  // Inside the wall: just behind the hatch, and further along to the side its passage goes (`along` metres)
  inside(home, along = 0) {
    const side = home.side
    return [home.pos[0] - home.normal[0] * home.deep + home.normal[1] * side * along, home.loaded.origin[1],
      home.pos[2] - home.normal[1] * home.deep - home.normal[0] * side * along]
  }

  peeks(home) { // is he in the passage behind this hatch, where he would see it come from nowhere?
    if (home.deep < .4) return false
    const pos = this.player.pos
    const outward = (pos[0] - home.pos[0]) * home.normal[0] + (pos[2] - home.pos[2]) * home.normal[1]
    const sideways = (pos[0] - home.pos[0]) * home.normal[1] - (pos[2] - home.pos[2]) * home.normal[0]
    return Math.abs(pos[1] - home.pos[1]) < 1 && outward < -.1 && outward > -.95 && Math.abs(sideways) < 16
  }

  front(home) {
    return [home.pos[0] + home.normal[0] * .62, home.loaded.origin[1], home.pos[2] + home.normal[1] * .62]
  }

  say(robot, distance) {
    if (robot.met || distance > 1.7) {
      if (distance > 4) robot.met = 0
      return
    }
    robot.met = 1
    this.audio.chirp(robot.pos)
  }

  update(dt) {
    const spot = this.player.pos
    const audio = this.audio
    const near = (loaded, pos, radius) =>
      Math.hypot(pos[0] - spot[0], pos[2] - spot[2]) < radius && Math.abs(loaded.origin[1] - spot[1]) < 4
    if (!dt) return
    for (const home of this.homes) {
      if (!home.bot && !home.peek && (home.look = (home.look ?? home.luck.random() * 4) - dt) < 0) {
        home.look = 4
        if (near(home.loaded, home.pos, 26)) this.fetch(home)
      }
      if (home.bot) {
        home.open = Math.max(0,
          Math.min(1, home.open + (home.bot.state === 'out' || home.bot.state === 'in' ? dt : -dt) * 1.4))
        continue
      }
      home.open = home.peek ? Math.min(.85, home.open + dt * 1.6) : Math.max(0, home.open - dt * 1.4)
      if (home.peek || !near(home.loaded, home.pos, 26) || (home.time -= dt) > 0 && !home.fresh) continue
      if (!home.fresh && this.fetch(home)) continue
      if (this.peeks(home)) {
        home.time = 5
        home.fresh = false
        continue
      }
      const seen = this.world.visible.has(home.loaded.id)
      const busy = this.crew.filter(robot => robot.kind === home.kind).length > 1
      if (busy) {
        home.time = 10
        continue
      }
      if (home.fresh && seen) {
        home.fresh = false
        continue
      }
      const bot = { kind: home.kind, luck: home.luck, hatch: home, loaded: home.loaded, pos: this.inside(home, 1.15),
        yaw: home.yaw - home.side * 1.5708, speed: 0, phase: 0, size: 1, id: home.kind === 'water' ? TUCK : 0,
        state: 'out', path: null, gift: home.kind === 'scrub', left: this.jobs(home), time: 0, soundWait: 0 }
      if (!bot.left.length) {
        home.time = 1e9
        home.fresh = false
        continue
      }
      if (home.fresh) {
        bot.pos = [...bot.left[0].pos]
        bot.yaw = bot.luck.random() * TAU
        bot.state = 'work'
        bot.id = 0
        home.fresh = false
      } else { audio.door && this.servo(home.pos) }
      home.bot = bot
      this.crew.push(bot)
    }
    this.crew = this.crew.filter(robot => {
      const go = this.drive(robot, dt, spot)
      if (robot.cargo) go ? this.carry(robot) : 0
      if (!go) {
        this.empty(robot)
        robot.hatch.bot = null
        robot.hatch.time = 35 + robot.luck.random() * 80
      }
      return go
    })
    this.weld.update(dt, spot)
    const fly = (herd, dt, gravity, floor) => {
      herd.list = herd.list.filter(drop => {
        drop.velocity[1] -= gravity * dt
        for (let i = 0; i < 3; i++) drop.pos[i] += drop.velocity[i] * dt
        if (drop.pos[1] < drop.y0) {
          if (!floor || drop.hop++) return false
          drop.pos[1] = drop.y0
          drop.velocity[1] *= -.35
          drop.velocity[0] *= .6
          drop.velocity[2] *= .6
        }
        drop.life -= dt
        drop.size = Math.min(1, drop.life * 4)
        return drop.life > 0
      })
    }
    fly(this.spark, dt, 7, 1)
    fly(this.drop, dt, 6, 0)
    // the nearest one that is on its way through (poses.js)
    {
      const robot =
        this.crew.filter(robot => robot.state === 'in' || robot.state === 'out').sort((robot, other) =>
          Math.hypot(robot.hatch.pos[0] - spot[0], robot.hatch.pos[2] - spot[2]) -
          Math.hypot(other.hatch.pos[0] - spot[0], other.hatch.pos[2] - spot[2])
        )[0]
      const origin = this.renderer.origin
      this.renderer.hatch = robot
        ? [robot.hatch.pos[0] - origin[0] + robot.hatch.normal[0] * .076, robot.hatch.loaded.origin[1],
          robot.hatch.pos[2] - origin[2] + robot.hatch.normal[1] * .076, robot.hatch.yaw]
        : [0, 0, 0, -99]
    }
    this.scrub.list = this.crew.filter(robot => robot.kind === 'scrub')
    this.water.list = this.crew.filter(robot => robot.kind === 'water')
    this.sweep.list = this.crew.filter(robot => robot.kind === 'sweep')
    this.flap.list = this.homes.filter(home => this.world.visible.has(home.loaded.id)).sort((home, other) =>
      Math.hypot(home.pos[0] - spot[0], home.pos[2] - spot[2]) -
      Math.hypot(other.pos[0] - spot[0], other.pos[2] - spot[2])
    ).slice(0, 12)
    for (const home of this.flap.list) home.phase = home.open
    // on the tram nothing of the ship by the dock is there
    if (this.renderer.ride) {
      for (const herd of [this.scrub, this.water, this.sweep, this.flap]) herd.list = []
    }
    for (const herd of [this.scrub, this.water, this.sweep, this.flap, this.spark, this.drop]) {
      herd.crowd = true
      herd.sync(this.renderer.origin)
    }
    this.water.reach = 1.7
  }

  // Which robot a line meets: { bot, distance }
  struck(eye, v, max, fat = 0) {
    let best = null
    let nearest = max
    for (const bot of [...this.crew, ...this.weld.seen]) {
      if (!bot.pos) continue
      const small = bot.kind === 'scrub' || bot.kind === 'sweep'
        ? [[.13, .24]]
        : bot.kind === 'water'
        ? [[.3, .24], [.62, .2]]
        : [[0, .17]]
      for (const [y, amount] of small) {
        const center = bot.kind === 'weld'
          ? bot.pos.map((cell, i) => cell + (bot.up?.[i] || 0) * .06)
          : [bot.pos[0], bot.pos[1] + y, bot.pos[2]]
        const toEye = center.map((cell, i) => cell - eye[i])
        const along = toEye[0] * v[0] + toEye[1] * v[1] + toEye[2] * v[2]
        const halfChord = Math.sqrt(Math.max(0, toEye[0] ** 2 + toEye[1] ** 2 + toEye[2] ** 2 - along * along))
        const radius = amount + fat
        if (along > 0 && halfChord < radius) {
          const depth = along - Math.sqrt(radius * radius - halfChord * halfChord)
          if (depth < nearest) {
            nearest = Math.max(0, depth)
            best = { bot, distance: nearest }
          }
        }
      }
    }
    return best
  }

  // They are built to last and mean no harm. A knock throws the welder off its wall, spins the scrubber round, and
  // opens the gardener's tank; then the two on wheels go home
  hit(robot, v, pos, force = 1) {
    const audio = this.audio
    const game = this.game
    audio.clang(pos, 1.7, .4)
    game?.impacts.sparks(pos, v.map(cell => -cell * .6), force < 1 ? 5 : 12, .8)
    if (robot.kind === 'weld') {
      this.weld.knock(robot, v, force)
      after(() => audio.chirp(robot.pos), 350)
      return game?.react.once('welder', 'It lets go.')
    }
    if (robot.hatch?.loaded === undefined || robot.state === 'in' || robot.state === 'out') return
    robot.dizzy = 1.1 + .5 * force
    robot.turn = robot.luck.chance(.5) ? -1 : 1
    robot.shove = [v[0] * 1.6 * force, v[2] * 1.6 * force]
    robot.left = []
    robot.path = null
    robot.pot = null
    robot.state = 'work'
    robot.gift = false
    if (robot.kind === 'sweep') this.spill(robot)
    after(() => audio.chirp(robot.pos), 500)
    if (robot.kind === 'water' && force >= 1 && !robot.leak) {
      robot.leak = 11
      robot.side = [-v[0], -v[2]]
      game?.react.once('gardener', 'Water runs out of it. It turns to look where it is going.')
    }
  }

  spill(robot) { // knocked: what was in the scoop lies on the floor again, and it goes home without it
    const game = this.game
    const { item } = robot.job
    robot.state = 'home'
    robot.path = []
    if (robot.cargo) {
      const size = robot.cargo.scale.x
      this.renderer.scene.remove(robot.cargo)
      robot.cargo = null
      const room = this.world.rooms.get(this.world.roomAtPos(...robot.pos)?.id)
      if (room) {
        game.pack.lay('rat', 1, [robot.pos[0] + Math.sin(robot.yaw) * .4, room.origin[1] + .002,
          robot.pos[2] + Math.cos(robot.yaw) * .4], room, {
          y: robot.yaw + 1,
          z: size,
          at: game.elapsed
        })
      }
    } else {
      item.claimed = 0
    }
  }

  reel(robot, dt) { // spun and shoved, as far as the furniture lets it
    const loaded = robot.loaded
    const grid = this.grid(loaded)
    const pos = [robot.pos[0] + robot.shove[0] * dt, 0, robot.pos[2] + robot.shove[1] * dt]
    if (!grid.blocked[this.cell(loaded, pos)]) {
      robot.pos[0] = pos[0]
      robot.pos[2] = pos[2]
    } else {
      robot.shove = robot.shove.map(x => -x * .4)
    }
    const drag = Math.exp(-dt * 3)
    robot.shove = robot.shove.map(x => x * drag)
    robot.dizzy -= dt
    robot.yaw += robot.turn * dt * 8 * Math.max(0, robot.dizzy)
    robot.speed = 0
    if (robot.dizzy <= 0) {
      this.servo(robot.pos)
      if (robot.kind === 'sweep') {
        robot.path = this.route(robot.loaded, robot.pos, robot.hatch.loaded, this.front(robot.hatch)) ||
          [this.front(robot.hatch)]
      }
    }
  }

  pour(robot, dt) { // out of the hole in its tank, wherever it goes
    const game = this.game
    if (!game || (robot.leak -= dt) < 0) return
    const distance = Math.hypot(...robot.side) || 1
    const along = robot.yaw0 === undefined ? 0 : robot.yaw - robot.yaw0
    const cosine = Math.cos(along)
    const sine = Math.sin(along)
    robot.yaw0 ??= robot.yaw
    const normal = [(robot.side[0] * cosine + robot.side[1] * sine) / distance,
      (robot.side[1] * cosine - robot.side[0] * sine) / distance]
    const home = robot.leak / 11
    const u = .5 + 1.1 * home
    if ((robot.pourWait = (robot.pourWait || 0) - dt) < 0) {
      robot.pourWait = .022
      game.impacts.run([robot.pos[0] + normal[0] * .2, robot.pos[1] + .36, robot.pos[2] + normal[1] * .2], [
        normal[0] * u,
        .1,
        normal[1] * u
      ], .27, [.62, .72, .76], .006, .6)
    }
    if ((robot.wet = (robot.wet || 0) - dt) < 0) {
      robot.wet = .45
      game.stream.wet([robot.pos[0] + normal[0] * (.2 + u * .27), robot.pos[1] + .004,
        robot.pos[2] + normal[1] * (.2 + u * .27)], 3, robot.loaded)
      game.audio.noise(robot.pos, .06, .5, 1900, .7, 'bandpass', .3, .1)
    }
  }

  servo(pos) {
    this.audio.tone(pos, .07, .7, 240, 320, 'sawtooth', .5, .05)
    this.audio.noise(pos, .07, .6, 900, .8, 'bandpass', .5, .05)
  }

  drive(robot, dt, hisPos) {
    const audio = this.audio
    const hatch = robot.hatch
    const gap = Math.hypot(hisPos[0] - robot.pos[0], hisPos[2] - robot.pos[2])
    if (gap > 40 || Math.abs(hisPos[1] - robot.pos[1]) > 6) return false
    this.say(robot, gap)
    if (robot.leak > 0) this.pour(robot, dt)
    if (robot.dizzy > 0) {
      this.reel(robot, dt)
      return true
    }
    const steer = (cell, pace) => {
      const dx = cell[0] - robot.pos[0]
      const dz = cell[2] - robot.pos[2]
      const away = Math.hypot(dx, dz)
      if (away < .05) return true
      const angle = Math.atan2(dx, dz)
      const off = turn(robot, angle, dt * 5)
      const near1 = robot.state !== 'in' && gap < 1.05 &&
        (hisPos[0] - robot.pos[0]) * dx + (hisPos[2] - robot.pos[2]) * dz > 0
      robot.wait = near1 ? (robot.wait || 0) + dt : 0
      const ahead = near1 &&
        !(robot.kind === 'sweep' && robot.wait > 1.5 && gap > .42) /* that one is in a hurry, and squeezes by */
      robot.speed += ((ahead || off > .5 ? 0 : pace) - robot.speed) * Math.min(1, dt * 7)
      const distance = Math.min(away, robot.speed * dt)
      robot.pos[0] += dx / away * distance
      robot.pos[2] += dz / away * distance
      if ((robot.soundWait -= dt) < 0 && robot.speed > .1 && gap < 14) {
        robot.soundWait = .5
        audio.noise(robot.pos, robot.kind === 'scrub' ? .05 : .022, .55,
          robot.kind === 'scrub' ? 1900 : robot.kind === 'sweep' ? 1200 : 700, .9, 'bandpass', .4, .2)
      }
      return false
    }
    if (robot.state === 'out') {
      if (hatch.open < .95) return true
      if (!robot.round) {
        robot.round = steer(this.inside(hatch), .35)
        return true
      }
      if (steer(this.front(hatch), .35)) {
        robot.state = 'work'
        robot.round = false
        this.servo(hatch.pos)
      }
      return true
    }
    // in, round the corner, and gone
    if (robot.state === 'in') {
      if (robot.kind === 'water') robot.id = Math.max(TUCK, robot.id - dt * .45)
      if (hatch.open < .95 || robot.kind === 'water' && robot.id > TUCK + .01) {
        robot.speed = 0
        turn(robot, hatch.yaw + Math.PI, dt * 4)
        return true
      }
      if (!robot.round) {
        robot.round = steer(this.inside(hatch), .35)
        return true
      }
      return !steer(this.inside(hatch, 1.15), .35) || this.peeks(hatch)
    }
    if (robot.kind === 'sweep') return this.collect(robot, dt, steer)
    if (robot.state === 'pour') { // nod, pour, and a little pause to look at it
      const pot = robot.pot
      robot.speed = 0
      turn(robot, Math.atan2(pot[0] - robot.pos[0], pot[2] - robot.pos[2]), dt * 4)
      robot.time += dt
      const up = Math.max(0, Math.min(.62, pot[1] - robot.pos[1] - .52))
      const raised = robot.time < 1 ? robot.time : robot.time < 4.2 ? 1 : Math.max(0, 5 - robot.time)
      robot.id += Math.max(-dt * .5, Math.min(dt * .5, (robot.time < 5 ? up : 0) - robot.id))
      robot.phase = raised * raised * (3 - 2 * raised)
      if (robot.time > 1 && robot.time < 4.2) {
        const sine = Math.sin(robot.yaw)
        const cosine = Math.cos(robot.yaw)
        const forward = .56
        const y = robot.pos[1] + .79 + robot.id
        for (let i = 0; i < 2; i++) {
          if (this.drop.list.length < 40 && robot.luck.chance(dt * 34)) {
            const x = robot.luck.random() * .05 - .025
            this.drop.list.push({
              pos: [robot.pos[0] + sine * forward + cosine * x, y, robot.pos[2] + cosine * forward - sine * x],
              velocity: [sine * .16, -.2, cosine * .16],
              y0: Math.max(robot.pos[1], pot[1]),
              life: 1,
              size: 1,
              yaw: 0,
              phase: 0,
              speed: 0,
              id: 0,
              hop: 0
            })
          }
        }
        if ((robot.soundWait -= dt) < 0 && gap < 9) {
          robot.soundWait = .4
          audio.noise(pot, .035, .5, 2600, 1.2, 'bandpass', .3, .1)
        }
      }
      if (robot.time > 6) {
        robot.state = 'work'
        robot.pot = null
        robot.path = null
      }
      return true
    }
    // up with the head first, then a look at where to go
    if (robot.id < 0) {
      robot.id = Math.min(0, robot.id + dt * .45)
      robot.speed = 0
      robot.phase = 0
      return true
    }
    robot.id = Math.max(0, robot.id - dt * .5)
    robot.phase = 0
    if (!robot.path) {
      const spot = robot.left[0]
      const to = spot ? spot.pos : this.front(hatch)
      robot.path = this.way(robot.loaded, robot.pos, to)
      if (!robot.path) {
        if (!spot) return this.world.visible.has(robot.loaded.id)
        robot.left.shift()
        return true
      }
    }
    if (steer(robot.path[0], robot.kind === 'scrub' ? .45 : .5)) {
      robot.path.shift()
      if (!robot.path.length) {
        robot.path = null
        const spot = robot.left.shift()
        if (!spot) {
          robot.state = 'in'
          this.servo(hatch.pos)
        } else if (spot.pot) {
          robot.state = 'pour'
          robot.pot = spot.pot
          robot.time = 0
        }
      }
    }
    return true
  }
}
