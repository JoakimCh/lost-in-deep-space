// Rats. The cats are in cats.js, which puts itself in `cats` here so that the rats know. One instanced draw each; the
// skeleton is a few lines in the vertex shader.
import { pose, poseNo } from '../render/poses.js'
import { Mesh } from '../lib/things.js'
import { Attribute, crowd, four } from '../lib/geometry.js'
import { Geo, MATERIAL, curve } from '../ship/geo.js'
import { toGeometry } from '../render/shape.js'
import { touch } from './crawl.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('rats')

function build(cat) {
  const dice = new Dice(cat ? 5 : 3)
  const geo = new Geo(dice)
  const rig = []
  const mark = (firstVertex, place) => {
    for (let i = firstVertex; i < geo.vertexCount; i++) rig[i] = place(i)
  }
  const fur = (body, wide = 1) => geo.set(MATERIAL.FUR, body.map(v => v * wide), { rust: 0, grow: 0 })
  const body = cat ? [1.5, 1.35, 1.2] : [1.5, 1.25, 1.05]
  const scale = cat ? 1 : .5
  const y = cat ? .245 : .062
  let vertex = 0
  geo.solid = false
  fur(body)
  const spine = cat
    ? [[0, y, -.2], [0, y + .01, -.12], [0, y - .005, 0], [0, y + .005, .12], [0, y + .06, .2]]
    : [[0, y - .012, -.1], [0, y + .008, -.055], [0, y + .004, 0], [0, y - .006, .05], [0, y - .004, .085]]
  geo.tube(curve(spine, 14),
    share =>
      (cat ? .072 : .043) * Math.pow(Math.sin(Math.PI * (.10 + share * .82)), .6) * (cat ? 1 : 1.12 - share * .38), 12)
  mark(vertex, () => [0, 0, 0, 0])
  vertex = geo.vertexCount
  if (cat) {
    geo.blob(0, y + .1, .245, .052, .046, .055, 12, .02)
    geo.blob(0, y + .085, .29, .026, .02, .025, 8, 0)
    for (const side of [-1, 1]) {
      geo.cyl([side * .032, y + .13, .235], [side * .04, y + .185, .228], .021, .002, 8, false)
      geo.set(MATERIAL.EYE, [1, 1, 1], { grow: 0 }).blob(side * .021, y + .108, .288, .009, .009, .007, 7, 0)
      fur(body)
    }
  } else {
    geo.tube(curve([[0, y - .004, .07], [0, y, .1], [0, y - .01, .128], [0, y - .017, .147]], 7), share =>
      .029 * (1 - share * .8), 10)
    for (const side of [-1, 1]) {
      geo.set(MATERIAL.FLESH, [2.2, 1.6, 1.5], { grow: 0, rust: 0 }).blob(side * .019, y + .026, .094, .012, .013, .004,
        8, 0)
      geo.set(MATERIAL.EYE, [1, 1, 1], { grow: 0 }).blob(side * .0135, y + .006, .118, .0042, .0042, .0042, 6, 0)
      geo.set(MATERIAL.FUR, [2, 2, 2])
      for (let i = 0; i < 3; i++) {
        geo.cyl([side * .006, y - .016, .143], [side * .045, y - .014 + i * .008, .15], .0005, .0002, 3, false)
      }
      fur(body)
    }
    geo.set(MATERIAL.FLESH, [2.4, 1.6, 1.6], { grow: 0 }).blob(0, y - .016, .15, .0045, .004, .004, 6, 0)
  }
  mark(vertex, () => [0, 0, 0, 1])
  vertex = geo.vertexCount
  for (const [side, z, phase] of cat
    ? [[-1, .13, 0], [1, .13, 3.14], [-1, -.15, 1.9], [1, -.15, 5]]
    : [[-1, .05, 0], [1, .05, 3.14], [-1, -.055, 3.3], [1, -.055, .2]])
  {
    const x = side * (cat ? .035 : .026)
    const high = y
    fur(body, .9)
    const firstVertex = geo.vertexCount
    geo.tube([[x * .8, high * .95, z], [x * 1.1, high * .5, z + (z > 0 ? .3 : -.3) * high * .3], [x * 1.1, high * .15,
      z], [x * 1.1, high * .04, z + high * .12], [x * 1.1, high * .04, z + high * .3]], share =>
      (cat ? .028 : .014) * (1.1 - share * .72), 6)
    mark(firstVertex, i => [1 - geo.pos[i * 3 + 1] / high, 0, phase, 0])
  }
  vertex = geo.vertexCount
  if (cat) {
    fur(body)
  } else {
    geo.set(MATERIAL.FLESH, [1.6, 1.1, 1], { grow: 0, rust: 0 })
  }
  geo.tube(
    curve(cat
      ? [[0, y + .02, -.19], [0, y + .06, -.28], [0, y + .16, -.33], [0, y + .27, -.31]]
      : [[0, y - .015, -.095], [0, .02, -.15], [0, .008, -.21], [.01, .008, -.29]], 12),
    share => (cat ? .017 : .0075) * (1.1 - share * .8),
    7
  )
  mark(vertex, i => [0, Math.min(1, Math.max(0, (-geo.pos[i * 3 + 2] - (cat ? .19 : .1)) / .2)), 0, 0])
  return toGeometry(geo.finish(), new Float32Array(rig.flat()))
}

const POSE = pose(
  `
    fn pose(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      let ph = a.x;
      let m = a.y;
      if (isN < .5) {
        let c = sin(ph + r.z);
        q.z += c * r.x * .055 * m * a.z;
        q.y += max(0., cos(ph + r.z)) * r.x * .022 * m * a.z;
        q.x += sin(ph * .5 + a.w + p.z * 14.) * r.y * .05;
        q.y += sin(ph * 2.) * .004 * m * (1. - r.x) * a.z;
        q.y += r.w * sin(a.w * 5. + ph * .1) * .004;
        q *= a.z;
      }
      let c = cos(ip.w);
      let s = sin(ip.w);
      q = vec3f(c * q.x + s * q.z, q.y, c * q.z - s * q.x);
      return q + ip.xyz * (1. - isN);
    }
  `
)

export class Herd {
  // still: above this height it hangs quietly (the thread of a spider)
  constructor(renderer, cat, max, geo, how = POSE, still) {
    this.max = max
    this.reach = still ? 3.5 : 1
    const geometry = this.geometry = geo || build(cat)
    this.ip = geometry.attributes.ip = new Attribute(new Float32Array(max * 4), 4)
    this.ia = geometry.attributes.ia = new Attribute(new Float32Array(max * 4), 4)
    geometry.instanceCount = 0
    this.mesh = new Mesh(geometry, renderer.many)
    this.mesh.number = poseNo(how)
    this.mesh.frustumCulled = false
    this.mesh.visible = false /* until there is one */
    renderer.scene.add(this.mesh)
    this.list = []
    ;(renderer.herds ||= []).push(this) /* World.herds */
  }

  sync(origin) {
    this.fresh = true /* World.inSight may take some out again */
    crowd(this, this.list, (one, places, poses, i) => {
      four(places, i, one.pos[0] - origin[0], one.pos[1], one.pos[2] - origin[2], one.yaw)
      four(poses, i, one.phase, Math.min(1, one.speed / .5), one.size, one.id)
    })
  }
}

const BODY = [[.115, .03], [0, .05], [-.07, .045]] // how far along the rat, how thick

export class Fauna {
  constructor(renderer, world, player, audio, max) {
    this.renderer = renderer
    this.world = world
    this.player = player
    this.audio = audio
    this.rats = new Herd(renderer, false, max)
    this.rats.crowd = true
    this.cats = { list: [] }
    this.time = 0
    this.id = 0
    world.listeners.push((event, loaded) => {
      if (event === 'unload') this.rats.list = this.rats.list.filter(animal => animal.room !== loaded)
    })
  }

  spawn() {
    const pos = this.player.pos
    const world = this.world
    const rooms = [...world.rooms.values()].filter(loaded =>
      Math.abs(loaded.origin[1] - pos[1]) < 1 && loaded.holesW.length && !loaded.wet && loaded.room.type !== 'drift'
    )
    if (!rooms.length) return
    const room = luck.pick(rooms)
    if (room.brood && luck.chance(.7) || room.room.web > .5) return
    if (luck.random() > { kept: .12, worn: .7, green: .8, foul: 1 }[room.cond]) return
    const hole = luck.pick(room.holesW)
    const distance = Math.hypot(hole[0] - pos[0], hole[2] - pos[2])
    if (distance < 3 || distance > 22) return
    for (let i = 0, index = 1 + (luck.random() * 3 | 0); i < index && this.rats.list.length < this.rats.max; i++) {
      const animal = this.make(room, [hole[0], room.origin[1], hole[2]], .8 + luck.random() * .7)
      this.hole(animal, hole, 'out')
      animal.through = -i * .8
      this.rats.list.push(animal)
    }
  }

  make(room, pos, size) {
    return { room, pos: [...pos], home: [...pos], yaw: luck.random() * 6.28, phase: luck.random() * 6, speed: 0, size,
      id: this.id++ % 97, state: 'idle', time: luck.random() * 2, target: null, tries: 0, luck: luck.split() }
  }

  // In and out of the wall: along the way through the hole, smaller where nobody can see it, or a long tail would stick
  // out in the next room
  hole(animal, heading, state) {
    const origin = animal.room.origin
    const size = animal.room.size
    const x = heading[0] - origin[0]
    const z = heading[2] - origin[2]
    const nearest = Math.min(x, size[0] - x, z, size[2] - z)
    const dir = nearest === x ? [1, 0] : nearest === size[0] - x ? [-1, 0] : nearest === z ? [0, 1] : [0, -1]
    animal.state = state
    animal.through = state === 'out' ? 0 : 1
    animal.hole = [heading[0] - dir[0] * .1, heading[2] - dir[1] * .1, ...dir]
    animal.hole.at = heading
    animal.full = animal.size
    if (state === 'out') {
      animal.yaw = Math.atan2(dir[0], dir[1])
      this.slip(animal, 0)
    }
  }

  slip(animal, dt) { // false: it is gone
    const [x, z, normalX, normalZ] = animal.hole
    const out = animal.state === 'out'
    const speed = out ? .45 : 1.4
    animal.through += (out ? dt : -dt) * speed / .38
    const through = Math.max(0, Math.min(1, animal.through))
    const deep = -.19 + through * .38
    const turn = Math.atan2(out ? normalX : -normalX, out ? normalZ : -normalZ) - animal.yaw
    animal.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 14)
    const ease = out ? 1 : Math.min(1, dt * 14)
    const pointX = x + normalX * deep
    const pointZ = z + normalZ * deep
    animal.pos[0] += (pointX - animal.pos[0]) * ease
    animal.pos[2] += (pointZ - animal.pos[2]) * ease
    animal.size = animal.full * (.35 + .65 * Math.min(1, through * 1.6))
    animal.speed = speed
    animal.phase += speed * dt * 42
    if (out && animal.through >= 1) {
      animal.state = 'roam'
      animal.size = animal.full
      animal.time = 6
      animal.target = this.some(animal)
    }
    return out || animal.through > 0
  }

  some(animal) {
    const origin = animal.room.origin
    const size = animal.room.size
    const margin = animal.room.thick + .15
    return [origin[0] + margin + animal.luck.random() * (size[0] - 2 * margin), 0,
      origin[2] + margin + animal.luck.random() * (size[2] - 2 * margin)]
  }

  step(animal, dt, speed, target) { // straight at it, along whatever is in the way
    const dx = target[0] - animal.pos[0]
    const dz = target[2] - animal.pos[2]
    const distance = Math.hypot(dx, dz)
    let angle = Math.atan2(dx, dz)
    if (animal.avoid > 0) {
      angle += animal.side * 1.5
      animal.avoid -= dt
    }
    let turn = angle - animal.yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    animal.was = animal.yaw
    animal.yaw += turn * Math.min(1, dt * 9)
    animal.speed += (speed - animal.speed) * Math.min(1, dt * 6)
    const stride = animal.speed * dt
    const x = animal.pos[0]
    const z = animal.pos[2]
    const sine = Math.sin(animal.yaw)
    const cosine = Math.cos(animal.yaw)
    animal.pos[0] += sine * stride
    animal.pos[2] += cosine * stride
    animal.phase += stride * 42 / animal.size
    let hit = this.squeeze(animal)
    if (this.sniff(animal, sine, cosine)) hit = true
    if (this.tight) {
      if (animal.fits) {
        animal.pos[0] = x
        animal.pos[2] = z
        animal.yaw = animal.was
      }
    } else {
      animal.fits = 1 /* no room between two things: back to where it did fit */
    }
    if (hit && (animal.pos[0] - x) * sine + (animal.pos[2] - z) * cosine < stride * .5) {
      animal.stuck = (animal.stuck || 0) + dt
      if (animal.stuck > .1 && !(animal.avoid > 0)) {
        animal.stuck = 0
        animal.avoid = .3 + animal.luck.random() * .4
        animal.side = animal.tries % 3 ? animal.side : animal.luck.chance(.5) ? 1 : -1
        if (++animal.tries > 6) {
          animal.tries = 0
          return -1
        }
      }
    } else {
      animal.stuck = 0
    }
    return distance
  }

  // what is drawn but stops nobody (a table leg, a skirting board) it finds with its nose, where he may see it
  sniff(animal, alongX, alongZ) {
    if (!this.world.visible.has(animal.room.id)) return false
    const origin = animal.room.origin
    const length = .06 + .16 * animal.size
    const hit = touch(animal.room, [animal.pos[0] - origin[0] - alongX * .06, animal.pos[1] - origin[1] + .05,
      animal.pos[2] - origin[2] - alongZ * .06], [alongX, 0, alongZ], length)
    if (!hit) return false
    const space = length - hit[0]
    animal.pos[0] -= alongX * space
    animal.pos[2] -= alongZ * space
    return true
  }

  // It has a nose, a middle and a rump, and each is pushed out of whatever it is in. Asked of its own room, which is
  // seldom his. true: it touched something
  squeeze(animal) {
    const world = this.world
    const pos = animal.pos
    const y0 = pos[1] + .03
    const y1 = pos[1] + .11
    const room = animal.room.room
    const near = this.near ||= []
    const through = this.through ||= [0, 0, 0]
    if (!world.solid(pos, .17 * animal.size, y0, y1, near, room).length) {
      this.tight = false
      return false
    }
    const sine = Math.sin(animal.yaw)
    const cosine = Math.cos(animal.yaw)
    let hit = false
    let left = 0
    for (let index = 0; index < 3; index++) {
      for (const [first, amount] of BODY) {
        const radius = amount * animal.size
        for (const box of near) {
          through[0] = pos[0] + sine * first * animal.size
          through[2] = pos[2] + cosine * first * animal.size
          let x = 0
          let z = 0
          if (box[6]) {
            const awayX = through[0] - (box[0] + box[3]) / 2
            const awayZ = through[2] - (box[2] + box[5]) / 2
            const distance = Math.hypot(awayX, awayZ) || 1e-6
            const push = box[6] + radius - distance
            if (push <= 0) continue
            x = awayX / distance * push
            z = awayZ / distance * push
          } else {
            const length = through[0] + radius - box[0]
            const height = box[3] - through[0] + radius
            const u = through[2] + radius - box[2]
            const v = box[5] - through[2] + radius
            if (length <= 0 || height <= 0 || u <= 0 || v <= 0) continue
            const least = Math.min(length, height, u, v)
            if (least === length) {
              x = -length
            } else if (least === height) {
              x = height
            } else if (least === u) {
              z = -u
            } else {
              z = v
            }
          }
          if (index === 2) {
            left = Math.max(left, Math.abs(x) + Math.abs(z))
            continue
          }
          pos[0] += x
          pos[2] += z
          hit = true
        }
      }
    }
    this.tight = left > .012
    return hit
  }

  update(dt, noise, beam) {
    this.beat = (this.beat || 0) + 1
    if ((this.time -= dt) < 0) {
      this.time = .5
      this.spawn()
      this.perch?.spawn()
    }
    const pos = this.player.pos
    this.rats.list = this.rats.list.filter(animal => {
      const dx = pos[0] - animal.pos[0]
      const dz = pos[2] - animal.pos[2]
      const distance = Math.hypot(dx, dz)
      if (distance > 26 || Math.abs(pos[1] - animal.pos[1]) > 6) return false
      let rest = dt
      if (animal.state !== 'flee' && !this.world.visible.has(animal.room.id)) {
        animal.lag = (animal.lag || 0) + dt
        if (this.beat + animal.id & 3) return true
      }
      if (animal.lag) {
        rest = Math.max(dt, Math.min(.1, animal.lag))
        animal.lag = 0
      } /* as with the beetles in crawl.js */
      if (animal.up) return this.perch.step(animal, rest, noise, beam)
      if (animal.state === 'out' && animal.through > 0 &&
        (distance < noise * 3.4 || distance < 4 && beam && beam(animal.pos)))
      {
        animal.state = 'in' /* thinks better of it */
      }
      if (animal.state === 'out' || animal.state === 'in') return this.slip(animal, rest)
      animal.time -= rest
      const cat = this.cats.list.find(entry =>
        Math.hypot(entry.pos[0] - animal.pos[0], entry.pos[2] - animal.pos[2]) < 1.8
      )
      if (animal.state !== 'flee' &&
        (cat || distance < noise * 3.4 || distance < 4 && beam && beam(animal.pos) && animal.luck.chance(rest * 1.5)))
      {
        animal.state = 'flee'
        animal.time = 0
        let bestCost = 1e9
        for (const hole of animal.room.holesW) {
          const cost = Math.hypot(hole[0] - animal.pos[0], hole[2] - animal.pos[2]) -
            .7 * Math.hypot(hole[0] - pos[0], hole[2] - pos[2])
          if (cost < bestCost) {
            bestCost = cost
            animal.target = hole
          }
        }
        animal.target ||= this.some(animal)
        if (animal.luck.chance(.5)) this.audio.squeak(animal.pos)
      }
      if (animal.state === 'idle') {
        animal.speed *= 1 - Math.min(1, rest * 8)
        if (animal.time < 0) {
          animal.state = 'roam'
          animal.target = this.some(animal)
          if (animal.luck.chance(.7)) {
            const i = animal.luck.chance(.5) ? 0 : 2
            const margin = animal.room.thick + .12
            animal.target[i] = animal.room.origin[i] + (animal.luck.chance(.5) ? margin : animal.room.size[i] - margin)
          } /* rather along a wall than across the floor */
          animal.time = 6
        }
      } else if (animal.state === 'roam') {
        const moved = this.step(animal, rest, .55 + animal.id % 5 * .12, animal.target)
        if (moved < .15 || animal.time < 0) {
          animal.state = 'idle'
          animal.time = animal.luck.random() * 3.5
        }
      } else {
        const moved = this.step(animal, rest, 2.7, animal.target)
        if (animal.time < -9) {
          animal.time = 0
          animal.state = 'idle'
        } /* it finds no way out, and sits still instead */ else if (moved < 0) {
          animal.target = animal.luck.chance(.4) ? animal.luck.pick(animal.room.holesW) : this.some(animal)
        } /* no way through here */ else if (animal.target && moved < .16 + .16 * animal.size &&
          animal.room.holesW.includes(animal.target))
        {
          if (!this.rats.list.some(box => box.state === 'in' && box.through > .45 && box.hole.at === animal.target)) {
            this.hole(animal, animal.target, 'in')
          }
        } /* its nose is at the hole long before its middle is; one after the other */ else if (moved < .14)
          animal.target = null
        if (!animal.target) {
          animal.state = 'idle'
          animal.time = 1
        }
      }
      return true
    })
    this.rats.sync(this.renderer.origin)
  }
}
