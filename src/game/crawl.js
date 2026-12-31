// Cockroaches, beetles and spiders go where they like: over the deck, up the walls, across the ceiling, along shelves
// and round the edge of a table to its underside.
// They feel their way over the triangles that are really drawn. A step is planned a few centimetres at a time, and only
// so many steps are planned
// per picture (BUDGET), however many of them there are; in between they simply glide from one foothold to the next.
import { MATERIAL } from '../ship/geo.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('beetles')
const TAU = Math.PI * 2
const LIFT = .012
const BUDGET = [3, 5, 10, 14]
const dot = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2]
const add = (start, dir, length) => [start[0] + dir[0] * length, start[1] + dir[1] * length, start[2] + dir[2] * length]

const unit = vector => {
  const distance = Math.hypot(vector[0], vector[1], vector[2]) || 1
  return [vector[0] / distance, vector[1] / distance, vector[2] / distance]
}

const cross = (first,
  second) => [first[1] * second[2] - first[2] * second[1], first[2] * second[0] - first[0] * second[2],
  first[0] * second[1] - first[1] * second[0]]
const along = (start, normal) => unit(add(start, normal, -dot(start, normal)))
const SOFT = new Set([MATERIAL.LEAF, MATERIAL.WATER, MATERIAL.GLOW, MATERIAL.FUR]) // nothing to hold on to
const THIN = new Set([MATERIAL.LEAF, MATERIAL.FUR])

// The nearest drawn triangle along a short line, in the room's own coordinates: [distance, normal towards where the
// line came from, material]
export function touch(loaded, origin, second, max, all) { // all: light, liquid and glass count too
  const geometry = loaded.mesh?.geometry
  if (!geometry?.index) return null
  const points = geometry.attributes.position.array
  const indices = geometry.index.array
  const mat = geometry.attributes.mat
  const size = mat?.size
  const boxes = loaded.mesh.boxes
  const fine = loaded.mesh.fine
  let best = max
  let hit = -1
  const fromX = origin[0]
  const fromY = origin[1]
  const fromZ = origin[2]
  const dirX = second[0]
  const dirY = second[1]
  const dirZ = second[2]
  let localX
  let localY
  let localZ
  let halfX
  let halfY
  let halfZ
  const span = () => {
    const hitX = fromX + dirX * best
    const hitY = fromY + dirY * best
    const hitZ = fromZ + dirZ * best
    localX = Math.min(fromX, hitX)
    halfX = Math.max(fromX, hitX)
    localY = Math.min(fromY, hitY)
    halfY = Math.max(fromY, hitY)
    localZ = Math.min(fromZ, hitZ)
    halfZ = Math.max(fromZ, hitZ)
  }
  span()
  for (let step = 0; step < boxes.length; step += 6) {
    if (boxes[step] > halfX || boxes[step + 3] < localX || boxes[step + 1] > halfY || boxes[step + 4] < localY ||
      boxes[step + 2] > halfZ || boxes[step + 5] < localZ)
    {
      continue
    }
    // eight smaller boxes in each, of 32 triangles
    for (let index = step * 8, count = Math.min(fine.length, index + 48); index < count; index += 6) {
      if (fine[index] > halfX || fine[index + 3] < localX || fine[index + 1] > halfY || fine[index + 4] < localY ||
        fine[index + 2] > halfZ || fine[index + 5] < localZ)
      {
        continue
      }
      for (let i = index * 16, count = Math.min(indices.length, i + 96); i < count; i += 3) { // Möller and Trumbore
        const corner = indices[i] * 3
        const ax = points[corner]
        const ay = points[corner + 1]
        const az = points[corner + 2]
        const cornerB = indices[i + 1] * 3
        const cornerC = indices[i + 2] * 3
        const edgeUx = points[cornerB] - ax
        const edgeUy = points[cornerB + 1] - ay
        const edgeUz = points[cornerB + 2] - az
        const edgeVx = points[cornerC] - ax
        const edgeVy = points[cornerC + 1] - ay
        const edgeVz = points[cornerC + 2] - az
        const crossX = dirY * edgeVz - dirZ * edgeVy
        const crossY = dirZ * edgeVx - dirX * edgeVz
        const crossZ = dirX * edgeVy - dirY * edgeVx
        const det = edgeUx * crossX + edgeUy * crossY + edgeUz * crossZ
        if (det < 1e-10) continue /* edge on, or its back, which is never drawn */
        const inverse = 1 / det
        const sx = fromX - ax
        const sy = fromY - ay
        const sz = fromZ - az
        const u = inverse * (sx * crossX + sy * crossY + sz * crossZ)
        if (u < 0 || u > 1) continue
        const sideX = sy * edgeUz - sz * edgeUy
        const sideY = sz * edgeUx - sx * edgeUz
        const sideZ = sx * edgeUy - sy * edgeUx
        const v = inverse * (dirX * sideX + dirY * sideY + dirZ * sideZ)
        if (v < 0 || u + v > 1) continue
        const struck = inverse * (edgeVx * sideX + edgeVy * sideY + edgeVz * sideZ)
        if (struck > 1e-5 && struck < best &&
          !(mat && (all ? THIN : SOFT).has(Math.round(mat.array[indices[i] * size]))))
        {
          best = struck
          hit = i
          span()
        }
      }
    }
  }
  if (hit < 0) return null
  const cornerOf = at => {
    const j = indices[hit + at] * 3
    return [points[j], points[j + 1], points[j + 2]]
  }
  const corner = cornerOf(0)
  let normal = unit(cross(add(cornerOf(1), corner, -1), add(cornerOf(2), corner, -1)))
  if (dot(normal, second) > 0) normal = normal.map(v => -v)
  return [best, normal, mat ? Math.round(mat.array[indices[hit] * size]) : 0, hit]
}

// The next foothold, `reach` metres on: up what stands in the way, on along the surface, or round the edge of it.
export function step(room, spot, facing, heading, reach) {
  const begin = add(spot, facing, LIFT)
  let hit = touch(room, begin, heading, reach + .02)
  if (hit) {
    const normal = hit[1]
    if (dot(normal, facing) > .97) return null
    const pos = add(begin, heading, hit[0])
    return { pos, normal, heading: along(add(facing, heading, .02), normal), up: 1 }
  }
  const start = add(begin, heading, reach)
  hit = touch(room, start, facing.map(v => -v), LIFT + .022)
  if (hit) return { pos: add(start, facing, -hit[0]), normal: hit[1], heading: along(heading, hit[1]) }
  hit = touch(room, add(add(spot, facing, -.008), heading, reach), heading.map(v => -v), reach + .01)
  if (hit && hit[0] < reach) {
    return { pos: add(add(add(spot, facing, -.008), heading, reach), heading, -hit[0]), normal: hit[1],
      heading: along(facing.map(v => -v), hit[1]), edge: 1 }
  }
  return null
}

// Which way up and which way it looks, in two numbers. face() in POSE (insects.js) reads them back.
export function facing(up, heading) {
  const sum = Math.abs(up[0]) + Math.abs(up[1]) + Math.abs(up[2])
  let u = up[0] / sum
  let v = up[2] / sum
  if (up[1] < 0) {
    ;[u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]
  }
  const packedU = Math.round((u * .5 + .5) * 2047)
  const packedV = Math.round((v * .5 + .5) * 2047)
  const second = unfold(packedU, packedV)
  const [across, forward] = base(second)
  return [8 + packedU * 2048 + packedV, Math.atan2(dot(heading, forward), dot(heading, across))]
}

const unfold = (packedU, packedV) => {
  let u = packedU / 2047 * 2 - 1
  let v = packedV / 2047 * 2 - 1
  const y = 1 - Math.abs(u) - Math.abs(v)
  if (y < 0) {
    ;[u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]
  }
  return unit([u, y, v])
}

const base = normal => {
  const dir = unit(cross(Math.abs(normal[1]) > .7 ? [1, 0, 0] : [0, 1, 0], normal))
  return [dir, cross(normal, dir)]
}

export const FACE = `
  if (a.w > 7.5) {
    let k = a.w - 8.;
    let iu = floor(k / 2048.);
    var o = vec2f(iu, k - iu * 2048.) / 2047. * 2. - 1.;
    let y = 1. - abs(o.x) - abs(o.y);
    if (y < 0.) { o = (1. - abs(o.yx)) * select(vec2f(1.), vec2f(-1.), o < vec2f(0.)); }
    let n = normalize(vec3f(o.x, y, o.y));
    let e = normalize(cross(select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), abs(n.y) > .7), n));
    let f = e * c + cross(n, e) * s;
    return cross(n, f) * q.x + n * q.y + f * q.z + ip.xyz * (1. - isN);
  }
`

// walk, run: metres a second. shy: runs when he is this near. slip: may vanish in under the wall. lose: chance of
// losing its grip on a ceiling. rest: longest pause. hop: length of a step
export const KIND = {
  roach: { walk: .13, run: 1.05, shy: .9, slip: .3, lose: .04, rest: 7, hop: .035, legs: 62 },
  beetle: { walk: .05, run: .4, shy: .35, slip: .3, lose: .03, rest: 9, hop: .03, legs: 70 },
  spider: { walk: .11, run: 1.2, shy: 1.1, slip: 0, lose: 0, rest: 24, hop: .05, legs: 34, dash: 1 }
}

export class Crawlers {
  constructor(bugs) {
    this.bugs = bugs
    this.left = 0
    this.turn = 0
    this.max = BUDGET[bugs.renderer.tier.life]
  }

  // Somewhere on any surface of the room, but never where he would see it appear.
  put(herd, loaded, more) {
    const size = loaded.size
    const begin = [.4 + luck.random() * (size[0] - .8), .3 + luck.random() * (Math.min(size[1], 3.2) - .5),
      .4 + luck.random() * (size[2] - .8)]
    const z = luck.random() * 2 - 1
    const angle = luck.random() * TAU
    const ring = Math.sqrt(1 - z * z)
    const dir = [ring * Math.cos(angle), z, ring * Math.sin(angle)]
    const hit = touch(loaded, begin, dir, 5)
    if (!hit || !this.inside(loaded, add(begin, dir, hit[0]))) return
    const spot = add(begin, dir, hit[0])
    const start = spot.map((v, i) => v + loaded.origin[i])
    const pos = this.bugs.player.pos
    const dist = Math.hypot(start[0] - pos[0], start[1] - pos[1] - 1.2, start[2] - pos[2])
    if (dist < 2 || dist < 9 && this.seen(start, dist, loaded)) return
    const normal = hit[1]
    if (loaded.wet && spot[1] < this.bugs.world.level(loaded) + .02) return
    const center = add(start, normal, .12)
    if (this.bugs.world.solid(center, .01, center[1] - .01, center[1] + .01, this.bugs.buffer, loaded.room).length)
      return
    const heading = along([luck.random() - .5, luck.random() - .5, luck.random() - .5], normal)
    this.bugs.add(herd, loaded, start, { spot, normal, heading, leaving: null, life: 1, quirk: luck.random(), speed: 0,
      size: 1 + luck.random() * .5, state: 'sit', time: luck.random() * 6, luck: luck.split(), ...more })
  }

  seen(spot, dist) {
    const player = this.bugs.player
    const gaze = player.dir()
    const from = [player.pos[0], player.pos[1] + player.height, player.pos[2]]
    const v = [spot[0] - from[0], spot[1] - from[1], spot[2] - from[2]]
    const distance = Math.hypot(...v)
    return this.bugs.world.ray(from, v.map(x => x / distance), distance)[0] > distance - .1 &&
      ((spot[0] - player.pos[0]) * gaze[0] + (spot[1] - player.pos[1] - player.height) * gaze[1] +
              (spot[2] - player.pos[2]) * gaze[2]) / dist > .35
  }

  // one purse of footholds for all of them, every picture
  begin() {
    this.left = this.max
    this.beat = (this.beat || 0) + 1
  }

  update(herd, dt, noise, beam, far, KIND) {
    const pos = this.bugs.player.pos
    const time = this.bugs.renderer.time
    const list = herd.list
    const count = list.length
    if (count) this.turn = (this.turn + 1) % count
    const gone = new Set()
    for (let i = 0; i < count; i++) {
      // behind a wall they live in every fourth picture, and make up for it
      const j = (i + this.turn) % count
      const bug = list[j]
      let hit = dt
      if (!this.bugs.world.visible.has(bug.room.id)) {
        bug.lag = (bug.lag || 0) + dt
        if (this.beat + j & 3) continue
      }
      if (bug.lag) {
        hit = Math.max(dt, Math.min(.1, bug
          .lag)) /* j, not i: i moves on together with the beat, and the same ones would miss their turn again and again */
        bug.lag = 0
      }
      if (this.one(bug, hit, noise, beam, far, pos, time, KIND) === false) gone.add(bug)
    }
    if (gone.size) herd.list = list.filter(bug => !gone.has(bug))
  }

  one(bug, dt, noise, beam, far, pos, time, KIND) {
    const origin = bug.room.origin
    bug.center = bug.pos
    if (bug.state === 'dead') {
      return !far(bug) && bug.time > 0 && ((bug.time -= dt), bug.time < .5 && (bug.size *= 1 - dt * 6), true)
    }
    if (far(bug) || Math.hypot(bug.pos[0] - pos[0], bug.pos[2] - pos[2]) > 17 ||
      bug.room.wet && bug.state !== 'fall' && bug.spot[1] < this.bugs.world.level(bug.room))
    {
      return false
    }
    bug.time -= dt
    const distance = Math.hypot(bug.pos[0] - pos[0], bug.pos[1] - pos[1] - 1, bug.pos[2] - pos[2])
    // flat as a coin, in under the edge of the wall
    if (bug.state === 'slip') {
      bug.size -= dt * 7
      bug.speed = .5
      bug.phase += dt * 60
      return bug.size > .1
    }
    if (bug.state === 'fall' && bug.dead) return this.tumble(bug, dt, distance)
    if (bug.state === 'fall') {
      bug.vy += dt * 9.8
      bug.spot = [bug.spot[0], bug.spot[1] - bug.vy * dt, bug.spot[2]]
      bug.heading = along(add(bug.heading, cross(bug.normal, bug.heading), dt * 9), bug.normal)
      if (bug.spot[1] <= bug.y) {
        bug.spot[1] = bug.y
        bug.normal = bug.turnTo
        bug.heading = along(bug.heading, bug.turnTo)
        bug.state = 'run'
        bug.time = 1.5
        if (distance < 6) this.bugs.audio.patter(bug.pos)
      }
      return this.show(bug)
    }
    // away from him, never quite straight
    if (bug.state !== 'run' &&
      (bug.fear || distance < Math.max(KIND.shy, noise * 1.5) ||
        beam && distance < 7 && bug.luck.chance(dt * 5) && beam(bug.pos)))
    {
      bug.fear = 0
      if (KIND.dash && distance < 5) this.bugs.audio.patter(bug.pos)
      bug.state = 'run'
      bug.time = KIND.dash ? .5 + bug.luck.random() * .9 : 1.5 + bug.luck.random() * 3
      const begin = [bug.pos[0] - pos[0], bug.pos[1] - pos[1] - 1, bug.pos[2] - pos[2]]
      const start = along(begin, bug.normal)
      bug.heading = along(add(start, cross(bug.normal, start), bug.luck.random() * 1.4 - .7), bug.normal)
      bug.leaving = null
    }
    if (bug.state === 'sit') {
      bug.speed = 0
      if (bug.time > 0) return this.show(bug)
      if (bug.normal[1] < -.8 && bug.luck.chance(KIND.lose) && this.drop(bug)) return this.show(bug)
      bug.state = 'walk'
      bug.time = 1 + bug.luck.random() * 6
      bug.heading = along(add(bug.heading, cross(bug.normal, bug.heading), bug.luck.random() * 4 - 2), bug.normal)
    }
    if (bug.time < 0) {
      bug.state = 'sit'
      bug.time = bug.luck.random() * KIND.rest
    }
    const run = bug.state === 'run'
    const pace = (run ? KIND.run : KIND.walk) * (.8 + bug.quirk * .4)
    bug.phase += dt * (run ? KIND.legs : KIND.legs * .25)
    bug.speed = .5
    if (!bug.leaving) { // the next foothold
      if (this.left <= 0) return this.show(bug)
      this.left--
      const bend = Math.sin(time * (run ? 5 : 1.7) + bug.quirk * 40) * (run ? .22 : .16)
      const heading = along(add(bug.heading, cross(bug.normal, bug.heading), bend), bug.normal)
      const stepped = step(bug.room, bug.spot, bug.normal, heading, run ? KIND.hop * 1.7 : KIND.hop)
      const size = bug.room.size
      const pos = stepped?.pos
      const wet = bug.room.wet ? this.bugs.world.level(bug.room) + .02 : -1
      if (!stepped || pos[1] < wet || !this.inside(bug.room, pos) ||
        stepped.edge && !touch(bug.room, add(pos, stepped.normal, LIFT), stepped.normal, 30))
      {
        bug.fail = (bug.fail || 0) + 1
        if (bug.fail > 7) {
          bug.fail = 0
          if (bug.normal[1] < .8 && this.drop(bug)) return true
          if (!this.probe(bug.room, bug)) return false
          bug.state = 'sit'
          bug.time = 2 + bug.luck.random() * 5
        }
        bug.heading = along(
          add(bug.heading, cross(bug.normal, bug.heading),
            (bug.luck.chance(.5) ? -1 : 1) * (.6 + bug.luck.random() * 2)),
          bug.normal
        )
        return this.show(bug)
      }
      bug.fail = 0
      if (run && stepped.up && bug.normal[1] > .8 && bug.spot[1] < .3 && Math.abs(stepped.normal[1]) < .3 &&
        bug.luck.chance(KIND.slip))
      {
        bug.state = 'slip'
        return true
      }
      bug.leaving = { pos: bug.spot, normal: bug.normal, heading }
      bug.body = stepped
      bug.life = 0
      bug.len = Math.max(.012, Math.hypot(...add(stepped.pos, bug.spot, -1)))
    }
    bug.life = Math.min(1, bug.life + pace * dt / bug.len)
    const fromHold = bug.leaving
    const toHold = bug.body
    const between = bug.life
    bug.spot = add(fromHold.pos, add(toHold.pos, fromHold.pos, -1), between)
    const normal = unit(add(fromHold.normal.map(v => v * (1 - between)), toHold.normal, between))
    bug.normal = normal
    bug.heading = along(add(fromHold.heading.map(v => v * (1 - between)), toHold.heading, between), normal)
    if (between >= 1) {
      bug.spot = toHold.pos
      bug.normal = toHold.normal
      bug.heading = toHold.heading
      bug.leaving = null
    }
    return this.show(bug)
  }

  // Not round the door frame to the back of the wall. What faces out of the room has nothing in front of it, which is
  // what the long look in one() finds.
  inside(loaded, at) {
    const wallThick = loaded.thick - .03
    const size = loaded.size
    return at[0] > wallThick && at[2] > wallThick && at[0] < size[0] - wallThick && at[2] < size[2] - wallThick &&
      at[1] > -.05 && at[1] < size[1]
  }

  probe(loaded, bug) {
    return touch(loaded, add(bug.spot, bug.normal, LIFT), bug.normal.map(v => -v), .03)
  }
  open(loaded, bug) {
    return touch(loaded, add(bug.spot, bug.normal, LIFT), bug.normal, 30)
  }

  // Hit or shot: it lets go, turns over on the way down and lies on its back with its legs folded in
  kill(bug, push) {
    const hit = touch(bug.room, add(bug.spot, bug.normal, .03), [0, -1, 0], 30)
    bug.y = hit ? bug.spot[1] - hit[0] + bug.normal[1] * .03 : 0
    bug.spot = add(bug.spot, bug.normal, .03)
    bug.dead = 1
    bug.vy = -.4
    bug.velocity = push || [0, 0, 0]
    bug.leaving = null
    bug.state = 'fall'
    bug.time = 150
    bug.spin = bug.luck.random() * 6
  }

  tumble(bug, dt) {
    bug.vy += dt * 9.8
    const spot = [bug.spot[0] + bug.velocity[0] * dt, bug.spot[1], bug.spot[2] + bug.velocity[2] * dt]
    if (this.inside(bug.room, spot) &&
      !(touch(bug.room, bug.spot, unit([bug.velocity[0], 0, bug.velocity[2] + 1e-6]), .06)))
    {
      bug.spot = spot
    }
    const struck = touch(bug.room, [bug.spot[0], bug.spot[1] + .02, bug.spot[2]], [0, -1, 0], .04 + bug.vy * dt)
    const hit = struck && struck[1][1] > .4
    bug.spot = [bug.spot[0], hit ? bug.spot[1] + .02 - struck[0] : bug.spot[1] - bug.vy * dt, bug.spot[2]]
    const down = hit ? struck[1].map(v => -v) : [0, -1, 0]
    bug.speed = -1
    bug.normal = unit(add(bug.normal, down, hit ? 40 : dt * 14).map((v, i) => v + (i ? 0 : 1e-4)))
    bug.heading = along(add(bug.heading, cross(bug.normal, bug.heading), dt * 7), bug.normal)
    if (hit) {
      bug.state = 'dead'
      bug.spot = add(bug.spot, struck[1], (bug.tall || .012) * bug.size)
      this.bugs.audio.noise(bug.pos, .1, .05, 700, 1, 'lowpass', .3, .002)
    } else if (bug.spot[1] < -.5) return false
    return this.show(bug)
  }

  drop(bug) {
    const hit = touch(bug.room, add(bug.spot, bug.normal, .02), [0, -1, 0], 4)
    if (!hit || hit[1][1] < .5) return false
    bug.y = bug.spot[1] - hit[0]
    bug.spot = add(bug.spot, bug.normal, .02)
    bug.turnTo = hit[1]
    bug.vy = 0
    bug.leaving = null
    bug.state = 'fall'
    return true
  }

  show(bug) {
    const origin = bug.room.origin
    bug.pos = [bug.spot[0] + origin[0], bug.spot[1] + origin[1], bug.spot[2] + origin[2]]
    ;[bug.id, bug.yaw] = facing(bug.normal, bug.heading)
    return true
  }
}
