// Small harmless life: moths at the lamps, beetles and roaches that cannot stand light, spiders that can, butterflies
// in lit rooms and fireflies in dark ones
// where the gardens got loose, and crickets that fall silent when something is wrong. Decoration only: never saved.
import { pose } from '../render/poses.js'

import { Geo, MATERIAL } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { Herd } from './fauna.js'
import { Crawlers, FACE, KIND } from './crawl.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('insects')

const TAU = Math.PI * 2
const clean = { rust: 0, grow: 0 }
// ia.w: 0 on the floor, 1-4 on a wall facing +x -x +z -z, where the yaw becomes the heading on that wall.
// a.y below 0: dead, legs folded in under it. rig.x: leg swing, rig.y: wing beat, both in metres at that vertex; rig.z:
// phase
const POSE = pose(
  `
    fn posei(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) {
        q.y += r.y * sin(a.x) * a.y;
        q.x -= sign(p.x) * r.y * .35 * (1. - cos(a.x)) * a.y;
        q.z += r.x * sin(a.x + r.z) * a.y;
        if (a.y < 0.) {
          let k = smoothstep(0., .008, r.x);
          q = vec3f(p.x * (1. - .72 * k), p.y - .3 * k * length(p.xz), p.z * (1. - .72 * k));
        }
        q *= a.z;
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      ${FACE}
      if (a.w > .5) {
        var n = vec3f(1., 0., 0.);
        if (a.w > 3.5) {
          n = vec3f(0., 0., -1.);
        } else if (a.w > 2.5) {
          n = vec3f(0., 0., 1.);
        } else if (a.w > 1.5) {
          n = vec3f(-1., 0., 0.);
        }
        let f = vec3f(n.z * c, s, -n.x * c);
        return cross(n, f) * q.x + n * q.y + f * q.z + ip.xyz * (1. - isN);
      }
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)
export const inst = (geo, rig) =>
  toGeometry(geo.finish(), new Float32Array(geo.vertexCount * 4).map((_, i) => rig[i] || 0))

export const start = seed => {
  const geo = new Geo(new Dice(seed))
  geo.solid = false
  geo.dirt = 20
  return geo
}

function winged(body, wing, size) {
  const geo = start(41)
  const rig = []
  geo.set(MATERIAL.FUR, body, clean).blob(0, 0, 0, .0035 * size, .003 * size, .011 * size, 6, .1)
  const vertexStart = geo.vertexCount
  for (const side of [-1, 1]) {
    geo.set(MATERIAL.FABRIC, wing, clean)
    geo.leaf([side * .002, .002, .003 * size], [side, .1, .35], .026 * size, .021 * size, 0, 2, 0)
    geo.leaf([side * .002, .001, -.003 * size], [side, .05, -.55], .02 * size, .018 * size, 0, 2, 0)
  }
  for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++)
    rig[firstVertex * 4 + 1] = Math.abs(geo.pos[firstVertex * 3]) * .95
  return inst(geo, rig)
}

function beetle() {
  const geo = start(43)
  const rig = []
  geo.set(MATERIAL.CERAMIC, [.16, .085, .05], clean).blob(0, .007, -.004, .009, .006, .015, 9, .03).set(
    MATERIAL.CERAMIC,
    [.09, .05, .035],
    clean
  ).blob(0, .006, .012, .006, .004, .005, 7, .03)
  geo.set(MATERIAL.STEEL, [.4, .3, .22], clean)
  for (const side of [-1, 1]) {
    geo.cyl([side * .002, .008, .015], [side * .012, .012, .034], .0006, .0003, 3, false)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const vertexStart = geo.vertexCount
      geo.tube([[side * .006, .006, .008 - i * .008], [side * .014, .009, .012 - i * .012], [side * .019, 0,
        .015 - i * .016]], .0008, 3)
      for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
        rig[firstVertex * 4] = Math.max(0, Math.abs(geo.pos[firstVertex * 3]) - .006) * .4
        rig[firstVertex * 4 + 2] = (i % 2 ? 0 : Math.PI) + (side > 0 ? Math.PI : 0)
      }
    }
  }
  return inst(geo, rig)
}

function roach() { // flat, amber, and mostly feelers
  const geo = start(44)
  const rig = []
  geo.set(MATERIAL.CERAMIC, [.42, .17, .06], clean).blob(0, .007, -.005, .0095, .005, .021, 10, .02).set(
    MATERIAL.CERAMIC,
    [.24, .1, .045],
    clean
  ).blob(0, .0085, .012, .0088, .0045, .008, 8, .02)
  geo.set(MATERIAL.STEEL, [.5, .28, .15], clean)
  for (const side of [-1, 1]) {
    geo.tube([[side * .002, .008, .02], [side * .012, .014, .038], [side * .028, .01, .06]], .0004, 3)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const vertexStart = geo.vertexCount
      geo.tube([[side * .006, .006, .01 - i * .009], [side * .017, .01, .017 - i * .018], [side * .025, 0,
        .021 - i * .026]], .0009, 3)
      for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
        rig[firstVertex * 4] = Math.max(0, Math.abs(geo.pos[firstVertex * 3]) - .006) * .45
        rig[firstVertex * 4 + 2] = (i % 2 ? 0 : Math.PI) + (side > 0 ? Math.PI : 0)
      }
    }
  }
  return inst(geo, rig)
}

function spider(z, thread) { // about 22 cm across the legs at z = 1
  const geo = start(45)
  const rig = []
  geo.set(MATERIAL.FUR, [1.5, 1.05, .7], clean).blob(0, .034 * z, -.034 * z, .02 * z, .018 * z, .028 * z, 12, .05).set(
    MATERIAL.FUR,
    [1.2, .8, .55],
    clean
  ).blob(0, .028 * z, .008 * z, .014 * z, .01 * z, .017 * z, 9, .04)
  geo.set(MATERIAL.STEEL, [.1, .1, .1], clean)
  for (let i = 0; i < 6; i++) {
    geo.blob((i % 3 - 1) * .005 * z, (.034 + (i > 2) * .004) * z, .022 * z, .0018 * z, .0018 * z, .0018 * z, 5, 0)
  }
  for (const side of [-1, 1]) {
    geo.set(MATERIAL.FUR, [.2, .12, .09], clean).cyl([side * .004 * z, .026 * z, .022 * z], [side * .005 * z, .014 * z,
      .031 * z], .0032 * z, .001 * z, 5)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const angle = -.95 + i * .62
      const cosine = Math.cos(angle)
      const sine = -Math.sin(angle)
      const near = (i === 1 || i === 2 ? .1 : .118) * z
      const vertexStart = geo.vertexCount
      geo.set(MATERIAL.FUR, [1.25, .85, .55], clean).tube([[side * .01 * z, .028 * z, (.012 - i * .007) * z], [
        side * cosine * near * .5,
        .06 * z,
        sine * near * .5
      ], [side * cosine * near * .86, .026 * z, sine * near * .86], [side * cosine * near * 1.05, 0,
        sine * near * 1.05]], time => .0055 * z * (1.15 - time * .8), 5)
      for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
        const distance = Math.hypot(geo.pos[firstVertex * 3], geo.pos[firstVertex * 3 + 2]) / z
        rig[firstVertex * 4] = Math.max(0, distance - .02) * .3 * z
        rig[firstVertex * 4 + 2] = ((i + (side > 0)) % 2) * Math.PI
      }
    }
  }
  if (thread) {
    geo.set(MATERIAL.PAPER, [1.2, 1.2, 1.2], clean).cyl([0, .034 * z, -.05 * z], [0, 2.7, -.05 * z], .0007, .0007, 3,
      false)
  }
  return inst(geo, rig)
}

function firefly() {
  const geo = start(47)
  geo.set(MATERIAL.GLOW, [.75, 1.1, .16], { ...clean, variant: 1 }).blob(0, 0, 0, .006, .006, .006, 6, 0)
  return inst(geo, [])
}

export class Insects {
  constructor(renderer, world, player, audio) {
    Object.assign(this, { renderer, world, player, audio })
    const step = [.25, .5, 1, 1.4][renderer.tier.life]
    const herdOf = (count, geo, still) =>
      Object.assign(new Herd(renderer, 'i', Math.round(count * step), geo, POSE, still), { crowd: true })
    this.moths = herdOf(24, winged([.8, .7, .55], [.95, .82, .6], 1))
    this.flies = herdOf(14, winged([.2, .15, .12], [.25, .75, 1.5], 1.5))
    this.beetles = herdOf(36, beetle())
    this.roaches = herdOf(44, roach())
    this.spiders = herdOf(12, spider(1))
    this.hang = herdOf(12, spider(.34, true), .05)
    this.glow = herdOf(44, firefly())
    this.time = 0
    this.song = 3
    this.hush = 0
    this.id = 0
    this.buffer = []
    this.crawlers = new Crawlers(this)
    world.listeners.push((event, loaded) => {
      if (event === 'unload') {
        for (const herd of this.all()) herd.list = herd.list.filter(bug => bug.room !== loaded)
      }
    })
  }

  all() {
    return [this.moths, this.flies, this.beetles, this.roaches, this.spiders, this.hang, this.glow]
  }

  add(herd, room, pos, more) {
    if (herd.list.length < herd.max) {
      herd.list.push({ room, pos: [...pos], center: [...pos], yaw: luck.random() * TAU, phase: luck.random() * TAU,
        speed: .5, size: .8 + luck.random() * .5, id: 0, normal: this.id++ % 97, turned: luck.random() * TAU, time: 0,
        luck: luck.split(), ...more })
    }
  }

  spot(loaded, y) {
    const [x, , z] = loaded.origin
    const near = .5
    return [x + near + luck.random() * (loaded.size[0] - 2 * near), loaded.origin[1] + y,
      z + near + luck.random() * (loaded.size[2] - 2 * near)]
  }

  dist(spot) {
    const pos = this.player.pos
    return Math.hypot(pos[0] - spot[0], pos[2] - spot[2])
  }

  // The nearest small thing along a line: { animal, herd, distance }. Whoever swings at one means it, so they are a
  // little wider than they look
  aim(eye, dir, max, assist = 0) {
    let best = null
    let nearest = max
    for (const [herd, radius] of [[this.spiders, .075], [this.hang, .05], [this.roaches, .025], [this.beetles, .02]]) {
      for (const animal of herd.list) {
        if (animal.dead) continue
        const center = animal.normal?.length ? animal.pos.map((v, i) => v + animal.normal[i] * .03) : animal.pos
        const v = center.map((distance, i) => distance - eye[i])
        const distance = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]
        if (distance < .1 || distance > nearest) continue
        if (Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - distance * distance)) <
          radius * animal.size + assist * (herd === this.spiders || herd === this.hang ? 1 : .4))
        {
          nearest = distance
          best = { animal, herd, distance, kind: 'bug' }
        }
      }
    }
    return best
  }

  kill({ animal, herd }, dir) {
    const big = herd === this.spiders || herd === this.hang
    const push = [dir[0] * .7, 0, dir[2] * .7]
    this.audio.squelch(animal.pos, big ? .35 : .2)
    // the thread stays behind, too thin to see
    if (herd === this.hang) {
      herd.list = herd.list.filter(x => x !== animal)
      if (this.spiders.list.length >= this.spiders.max) this.spiders.list.shift()
      const spot = animal.pos.map((v, i) => v - animal.room.origin[i])
      animal = { ...animal, pos: [...animal.pos], spot, normal: [0, 1, 0],
        heading: [Math.sin(animal.yaw), 0, Math.cos(animal.yaw)], size: animal.size * .34 }
      this.spiders.list.push(animal)
    }
    if (big) animal.tall = .05
    this.crawlers.kill(animal, push)
    this.scare(animal.pos, 3)
  }

  scare(pos, radius) {
    for (const herd of [this.spiders, this.roaches, this.beetles]) {
      for (const bug of herd.list) {
        if (!bug.dead && Math.hypot(bug.pos[0] - pos[0], bug.pos[1] - pos[1], bug.pos[2] - pos[2]) < radius)
          bug.fear = 1
      }
    }
  }

  spawn() {
    const pos = this.player.pos
    const near = [...this.world.rooms.values()].filter(loaded =>
      loaded.origin[1] - 1 < pos[1] && loaded.origin[1] + loaded.size[1] > pos[1] &&
      this.dist([Math.max(loaded.origin[0], Math.min(pos[0], loaded.origin[0] + loaded.size[0])), 0,
          Math.max(loaded.origin[2], Math.min(pos[2], loaded.origin[2] + loaded.size[2]))]) < 14
    )
    if (!near.length) return
    const front = near.filter(loaded => this.world.visible.has(loaded.id))
    const pick = front.length && luck.chance(.6) ? front : near
    const loaded = luck.pick(pick)
    const count = herd => herd.list.reduce((sum, bug) => sum + (bug.room === loaded), 0)
    const area = loaded.size[0] * loaded.size[2] / 16
    const lamps = loaded.lampsW.filter(lamp =>
      lamp.burns > 0 && lamp.reach >= 4 && this.dist(lamp.pos) < 16 && !this.moths.list.some(bug => bug.lamp === lamp)
    )
    if (lamps.length && count(this.moths) < 9 &&
      luck.chance({ kept: .2, worn: .5, green: .9, foul: .5 }[loaded.cond]))
    {
      const lamp = luck.pick(lamps)
      for (let i = 1 + luck.random() * 3 | 0; i--;) this.add(this.moths, loaded, lamp.pos, { lamp })
    }
    if (loaded.room.type !== 'ladder' && loaded.room.type !== 'drift') {
      const cond = loaded.cond
      const few = area * { kept: 0, worn: .5, green: 1.3, foul: .8 }[cond]
      for (let i = 2; i-- && count(this.beetles) < few;) this.crawlers.put(this.beetles, loaded)
      const many = area * { kept: 0, worn: 1.2, green: .7, foul: 3.5 }[cond] *
        (['galley', 'kitchen', 'mess', 'diner', 'washroom', 'shower', 'storage'].includes(loaded.room.type) ? 2 : 1)
      for (let i = 4; i-- && count(this.roaches) < many;) this.crawlers.put(this.roaches, loaded)
      if (luck.chance({ kept: 0, worn: .05, green: .12, foul: .2 }[cond]) && !count(this.spiders) &&
        this.spiders.list.filter(bug => !bug.dead).length < 5)
      {
        this.crawlers.put(this.spiders, loaded, { size: .6 + luck.random() * .75 })
      }
      if (loaded.room.height === 1 && luck.chance({ kept: .02, worn: .25, green: .5, foul: .5 }[cond]) &&
        count(this.hang) < Math.min(4, area))
      {
        const pos = this.spot(loaded, 0)
        if (this.dist(pos) > 2 &&
          !this.world.solid(pos, .25, pos[1] + 1.2, pos[1] + 2.4, this.buffer, loaded.room).length)
        {
          this.add(this.hang, loaded, pos, { len: 1.35 + luck.random() * .9, y: 2.6, size: .6 + luck.random() * .6,
            speed: .1 })
        }
      }
    }
    if (loaded.cond === 'green') {
      const night = loaded.dim ??= !loaded.lampsW.some(lamp => lamp.burns > 0 && lamp.reach >= 4)
      if (count(this.glow) < area * (night ? 5 : 2)) {
        for (let i = 0; i < 3; i++) this.add(this.glow, loaded, this.spot(loaded, .4 + luck.random() * 1.7))
      }
      if (!night && count(this.flies) < area * .8) {
        this.add(this.flies, loaded, this.spot(loaded, .7 + luck.random()))
      }
    }
  }

  update(dt, noise, beam, lampOn, danger) {
    const pos = this.player.pos
    const time = this.renderer.time
    if ((this.time -= dt) < 0) {
      this.time = .25
      this.spawn()
    }
    const far = bug => this.dist(bug.center) > 22 || Math.abs(pos[1] - bug.room.origin[1]) > bug.room.size[1] + 1
    const dir = this.player.dir()
    const eye = [pos[0] + dir[0] * 1.3, pos[1] + this.player.height + dir[1] * 1.3, pos[2] + dir[2] * 1.3]
    const fly = (bug, to, speed) => {
      let distance = 0
      for (let i = 0; i < 3; i++) {
        const v = to[i] - bug.pos[i]
        distance += v * v
      }
      distance = Math.sqrt(distance)
      const step = Math.min(1, speed * dt / (distance || 1))
      for (let i = 0; i < 3; i++) bug.pos[i] += (to[i] - bug.pos[i]) * step
      if (distance > .01) {
        const turn = Math.atan2(to[0] - bug.pos[0], to[2] - bug.pos[2]) - bug.yaw
        bug.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9)
      }
    }
    // round the lamp, or round yours if you come close
    this.moths.list = this.moths.list.filter(bug => {
      if (far(bug)) return false
      bug.phase += dt * 62
      bug.turned += dt * (2.2 + bug.normal % 5 * .5)
      const mine = lampOn && bug.normal % 3 === 0 &&
        Math.hypot(bug.pos[0] - eye[0], bug.pos[1] - eye[1], bug.pos[2] - eye[2]) < 3.2
      if (!mine && bug.lamp.burns <= 0) return false
      const center = mine ? eye : bug.lamp.pos
      const radius = (.14 + .3 * Math.abs(Math.sin(time * .9 + bug.normal))) * (mine ? .8 : 1)
      fly(bug, [center[0] + Math.cos(bug.turned) * radius,
        center[1] - .08 + Math.sin(bug.turned * 2.3 + bug.normal) * (mine ? .25 : .1),
        center[2] + Math.sin(bug.turned) * radius], 1.7)
      return true
    })
    this.flies.list = this.flies.list.filter(bug => { // butterflies wander, and rest with slow wings
      if (far(bug)) return false
      bug.time -= dt
      if (bug.time < 0) {
        bug.time = 1.5 + bug.luck.random() * 4
        bug.rest = bug.luck.chance(.3)
        bug.center = this.spot(bug.room, .6 + bug.luck.random() * 1.2)
      }
      bug.phase += dt * (bug.rest ? 2.5 : 21)
      if (!bug.rest)
        fly(bug, [bug.center[0], bug.center[1] + Math.sin(time * 5 + bug.normal) * .25, bug.center[2]], .75)
      return true
    })
    this.glow.list = this.glow.list.filter(bug => {
      if (far(bug)) return false
      const sine = Math.sin(time * .8 + bug.normal * 1.7)
      bug.size = .15 + 1.1 * Math.max(0, sine) ** 2
      bug.pos[0] = bug.center[0] + Math.sin(time * .31 + bug.normal) * .5
      bug.pos[1] = bug.center[1] + Math.sin(time * .47 + bug.normal * 2) * .22
      bug.pos[2] = bug.center[2] + Math.cos(time * .27 + bug.normal * 3) * .5
      return true
    })
    const crawlers = this.crawlers
    crawlers.begin()
    crawlers.update(this.spiders, dt, noise * .7, beam, far, KIND.spider)
    crawlers.update(this.roaches, dt, noise, beam, far, KIND.roach)
    crawlers.update(this.beetles, dt, noise, beam, far, KIND.beetle)
    // lets itself down, and hauls up when you get close
    this.hang.list = this.hang.list.filter(bug => {
      if (far(bug)) return false
      const up = this.dist(bug.center) < 1.1
      const to = up ? 2.7 : bug.len + Math.sin(time * .13 + bug.normal) * .3
      const move = Math.max(-dt * .25, Math.min(dt * 1.1, to - bug.y))
      bug.y += move
      bug.speed = Math.abs(move) > dt * .1 ? .5 : .06
      bug.phase += dt * (Math.abs(move) > dt * .1 ? 24 : 2)
      bug.yaw += Math.sin(time * .4 + bug.normal) * dt * .5
      const width = (2.9 - bug.y) * .012
      bug.pos = [bug.center[0] + Math.sin(time * 1.1 + bug.normal) * width, bug.room.origin[1] + bug.y,
        bug.center[2] + Math.cos(time * .9 + bug.normal) * width]
      return true
    })
    this.hush = danger > 0 ? 9 : noise > 1.2 ? Math.max(this.hush, 4) : this.hush - dt
    if ((this.song -= dt) < 0) {
      this.song = .5 + luck.random() * 1.6
      if (this.hush < 0) {
        const near = this.glow.list
        const bug = luck.pick(near)
        if (bug && this.dist(bug.pos) > 2) this.audio.cricket(bug.pos, bug.normal)
      }
    }
    for (const lamp of this.all()) lamp.sync(this.renderer.origin)
  }
}
