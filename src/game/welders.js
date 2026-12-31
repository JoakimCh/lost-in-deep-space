// The welders: six legs with a magnet on each foot, at home on any wall and on the ceiling. The way is planned on the
// coarse shape of the room (loaded.vox, 25 cm cells, made
// for the light): from cell to cell along a wall, and where wall and ceiling meet over onto the next. Openings are gone
// round. Then every foot feels for the triangles
// that are really there (touch in crawl.js), three legs at a time, reaching ahead of the body. The body hangs between
// its feet, so it tips over
// a corner by itself, bit by bit, as one pair of legs after the other takes hold on the other side.
// What stands out from the wall (pipes, frames, lamps) is climbed over. How far it stands out is felt once, along the
// whole way, before it sets off (survey), a few rays a picture;
// the way is then lifted over it (raise), and walking costs no more than on a bare wall. What is too high goes out of
// the plan of the room (loaded.cling), and it finds another way.
import { pose } from '../render/poses.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { MATERIAL } from '../ship/geo.js'
import { VOX } from '../ship/core.js'
import { welder } from '../ship/bots.js'
import { touch, facing, FACE } from './crawl.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('welders')
// rig.x: how far along the leg, which can be pushed out like a telescope (a.y)
const POSE = pose(
  `
    fn posei(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      if (isN < .5) { q.z += r.x * (a.y - 1.); }
      let c = cos(ip.w);
      let s = sin(ip.w);
      ${FACE}
      return q;
    }
  `
)
const add = (start, dir,
  length = 1) => [start[0] + dir[0] * length, start[1] + dir[1] * length, start[2] + dir[2] * length]
const sub = (from, what) => add(from, what, -1)
const dot = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2]
const cross = (first,
  second) => [first[1] * second[2] - first[2] * second[1], first[2] * second[0] - first[0] * second[2],
  first[0] * second[1] - first[1] * second[0]]
const len = a => Math.hypot(a[0], a[1], a[2])

const unit = vector => {
  const length = len(vector) || 1
  return [vector[0] / length, vector[1] / length, vector[2] / length]
}

const mix = (from, to,
  share) => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share]
const mean = line => line.reduce((sum, spot) => add(sum, spot), [0, 0, 0]).map(v => v / line.length)
const WAYS = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]
const FEMUR = .155
const TIBIA = .2
const WIDE = .25
const LEGS = [-1, 1].flatMap(side => [.17, 0, -.17].map((z, i) => ({ side, z, group: (i + (side > 0 ? 1 : 0)) % 2 })))

const turnTo = (heading, to, normal, most) => {
  const cell = Math.max(-1, Math.min(1, dot(heading, to)))
  const place = Math.acos(cell) * (dot(cross(heading, to), normal) < 0 ? -1 : 1)
  const x = Math.abs(place) > 3.1 ? most : Math.max(-most, Math.min(most, place))
  return [unit(add(heading.map(v => v * Math.cos(x)), cross(normal, heading), Math.sin(x))), Math.abs(place)]
}

// the highest it climbs, how close together it feels, and how many rays a picture for all of them
const CLIMB = .36
const STEP = .08
const RAYS = 8
// the directions along each kind of wall
const SIDES = WAYS.map(otherWay => WAYS.concat([[0, 1, 0]]).filter(way => !dot(way, otherWay)))

export class Welders {
  constructor(bots) {
    Object.assign(this, { bots, renderer: bots.renderer, world: bots.world, audio: bots.audio, list: [], seen: [] })
    const renderer = this.renderer
    const PAINT = [.62, .64, .66]
    const worn = { rust: .04, grow: .02 }
    const rigOf = (group, rig, normal) => {
      for (let i = normal; i < group.vertexCount; i++) rig[i * 4] = group.pos[i * 3 + 2] > .06 ? 1 : 0
    }
    let geo = start(10)
    welder(geo, null)
    this.body = new Herd(renderer, 'i', 4, inst(geo, []), POSE)
    geo = start(14)
    geo.set(MATERIAL.STEEL, PAINT, worn).tube([[0, 0, 0], [0, 0, FEMUR]], share => .0155 - share * .003, 8).blob(0, 0,
      0, .021, .021, .021, 9, 0)
    geo.set(MATERIAL.CERAMIC, [.93, .93, .9], { ...worn, variant: 2 }).slab(-.0145, .004, .03, .0145, .021,
      FEMUR - .035, .005)
    geo.set(MATERIAL.RUBBER, [.5, .5, .5], worn).cyl([-.02, 0, FEMUR], [.02, 0, FEMUR], .0165, .0165, 10)
    this.thigh = new Herd(renderer, 'i', 24, inst(geo, []), POSE)
    geo = start(15)
    let rig = []
    geo.set(MATERIAL.STEEL, PAINT, worn).tube([[0, 0, 0], [0, 0, TIBIA * .55]], .0125, 8).blob(0, 0, 0, .0165, .0165,
      .0165, 8, 0)
    geo.set(MATERIAL.STEEL, [1.5, 1.5, 1.5], worn).tube([[0, 0, .05], [0, 0, TIBIA - .02]], .0075, 7)
    rigOf(geo, rig, 0)
    for (let i = 0; i < geo.vertexCount; i++) rig[i * 4] = geo.pos[i * 3 + 2] > TIBIA * .6 ? 1 : 0
    this.shin = new Herd(renderer, 'i', 24, inst(geo, rig), POSE)
    geo = start(16)
    geo.set(MATERIAL.RUBBER, [.5, .5, .5], worn).cyl([0, 0, 0], [0, .012, 0], .03, .027, 12)
    geo.set(MATERIAL.STEEL, [1.2, 1.2, 1.2], worn).cyl([0, .012, 0], [0, .02, 0], .017, .012, 10).blob(0, .025, 0, .012,
      .012, .012, 8, 0)
    this.foot = new Herd(renderer, 'i', 24, inst(geo, []), POSE)
  }

  load(loaded) {
    const tears = loaded.tears || []
    if (!tears.length || loaded.nest || loaded.brood || loaded.wet ||
      !(chanceOf('welder', loaded.room.seed) < (loaded.live ? .35 : .2)))
    {
      return
    }
    this.world.soon(loaded, () => this.grid(loaded))
    this.world.soon(loaded, () => {
      for (let i = 0; i < 6; i++) {
        const at = this.spot(loaded, tears[(loaded.room.seed + i) % tears.length])
        if (!at) continue
        if (this.rise(loaded, this.point(loaded, at), WAYS[at.face]) === null) {
          this.grid(loaded).on[this.id(this.grid(loaded), at)] = 0
          continue
        }
        this.list.push(this.make(loaded, at))
        break
      }
    })
  }

  make(loaded, node) {
    const own = luckOf('welder', loaded.room.seed)
    const way = WAYS[node.face]
    const begin = this.point(loaded, node)
    const stands = Math.max(0, this.rise(loaded, begin, way) ?? 0)
    const start = add(begin, way, stands)
    const dir = Math.abs(way[1]) ? [1, 0, 0] : [0, 1, 0]
    const welder = { kind: 'weld', loaded, node, ground: start, stands, normal: way, heading: dir, walked: 0,
      line: [{ pos: start, normal: way }, { pos: add(start, dir, .01), normal: way }], total: 0, state: 'burn',
      in: true, luck: own, time: 1 + own.random() * 2, look: .5, speed: 0, feet: null, center: start, up: way,
      forward: dir, pos: start.map((v, i) => v + loaded.origin[i]), swing: -1 }
    return welder
  }

  unload(loaded) {
    this.list = this.list.filter(welder => welder.loaded !== loaded)
  }

  // ---- where it can walk. A place is an empty cell and the side of it that holds: four walls or the ceiling
  grid(loaded) {
    if (loaded.cling) return loaded.cling
    const [many, total, count] = loaded.dims
    const on = new Uint8Array(many * total * count * 5)
    const solid = (x, y, z) =>
      x < 0 || y < 0 || z < 0 || x >= many || y >= total || z >= count
        ? 1
        : loaded.vox[((z * total + y) * many + x) * 4 + 3] > 0
        ? 1
        : 0
    const size = loaded.size
    const thick = loaded.thick
    const wallCells = Math.round(thick / VOX)
    const ups = []
    for (let i = 0; i < 25; i++) {
      const hit = touch(loaded, [size[0] * (.12 + .19 * (i % 5)), Math.min(2, size[1] - .5),
        size[2] * (.12 + .19 * (i / 5 | 0))], [0, 1, 0], size[1])
      if (hit) ups.push(Math.min(2, size[1] - .5) + hit[0])
    }
    const top = ups.length ? ups.sort((one, other) => one - other)[ups.length * .6 | 0] : size[1]
    const cy = Math.ceil(top / VOX - .3) - 1
    for (let z = 0; z < count; z++) {
      for (let y = 3; y < total; y++) {
        for (let x = 0, mid = z > wallCells && z < count - 1 - wallCells && Math.abs(y - cy) > 1; x < many; x++) {
          if (mid && x === wallCells + 1 && many - 1 - wallCells > x) {
            x = many - 1 - wallCells /* nothing to hold on to out there */
          }
          if (solid(x, y, z)) continue
          for (let index = 0; index < 5; index++) {
            const way = WAYS[index]
            if (!solid(x - way[0], y - way[1], z - way[2])) continue
            if (index === 0 && x > wallCells || index === 1 && x < many - 1 - wallCells ||
              index === 2 && z > wallCells || index === 3 && z < count - 1 - wallCells ||
              index === 4 && Math.abs(y - cy) > 1)
            {
              continue
            }
            let ok = 1
            for (const hit of SIDES[index]) {
              if (!solid(x + hit[0], y + hit[1], z + hit[2]) &&
                !solid(x + hit[0] - way[0], y + hit[1] - way[1], z + hit[2] - way[2]))
              {
                ok = 0
                break
              }
            }
            if (ok) on[((z * total + y) * many + x) * 5 + index] = 1
          }
        }
      }
    }
    return loaded.cling = { nx: many, ny: total, nz: count, on, solid, top, world: wallCells,
      plane: [thick, size[0] - thick, thick, size[2] - thick, top] }
  }

  id(grid, cell) {
    return ((cell.z * grid.ny + cell.y) * grid.nx + cell.x) * 5 + cell.face
  }

  node(grid, i) {
    const face = i % 5
    const slope = (i - face) / 5
    const x = slope % grid.nx
    const radius = (slope - x) / grid.nx
    return { x, y: radius % grid.ny, z: Math.floor(radius / grid.ny), face }
  }

  point(loaded, cell) {
    const grid = this.grid(loaded)
    const pos = [(cell.x + .5) * VOX, (cell.y + .5) * VOX, (cell.z + .5) * VOX]
    pos[cell.face < 2 ? 0 : cell.face < 4 ? 2 : 1] = grid.plane[cell.face]
    return pos
  }

  spot(loaded, tear) { // a place to stand in a torn piece of wall
    const grid = this.grid(loaded)
    const face = tear.normal[0] ? tear.normal[0] > 0 ? 0 : 1 : tear.normal[1] > 0 ? 2 : 3
    const spots = []
    const side = tear.width / 2
    for (let y = 3; y < grid.ny; y++) {
      for (let across = 0; across < (face < 2 ? grid.nz : grid.nx); across++) {
        for (const index of [grid.world - 1, grid.world]) {
          const cell = { x: face === 0 ? index : face === 1 ? grid.nx - 1 - index : across, y,
            z: face === 2 ? index : face === 3 ? grid.nz - 1 - index : across, face }
          if (!grid.on[this.id(grid, cell)] || this.corner(grid, cell)) continue
          const pos = this.point(loaded, cell)
          const u = Math.abs((pos[0] - tear.pos[0]) * tear.normal[1]) +
            Math.abs((pos[2] - tear.pos[2]) * tear.normal[0])
          if (u < Math.max(.15, side - .1) && pos[1] > tear.y0 && pos[1] < Math.min(grid.top - .5, tear.y1)) {
            spots.push(cell)
          }
        }
      }
    }
    return luck.pick(spots)
  }

  corner(grid, cell) {
    const thisWay = WAYS[cell.face]
    return WAYS.concat([[0, 1, 0]]).some(way =>
      !dot(way, thisWay) && grid.solid(cell.x + way[0], cell.y + way[1], cell.z + way[2])
    )
  }

  flood(loaded, from) { // everything it can reach, and the way there
    const grid = this.grid(loaded)
    const start = this.id(grid, from)
    const prev = new Map([[start, -1]])
    let queue = [start]
    for (let index = 0; index < 46 && queue.length; index++) {
      const reached = []
      for (const i of queue) {
        const cell = this.node(grid, i)
        const way = WAYS[cell.face]
        for (const hit of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
          if (dot(hit, way)) continue
          const next = { x: cell.x + hit[0], y: cell.y + hit[1], z: cell.z + hit[2], face: cell.face }
          if (grid.solid(next.x, next.y, next.z)) {
            const face = WAYS.findIndex(way => way[0] === -hit[0] && way[1] === -hit[1] && way[2] === -hit[2])
            if (face < 0) continue
            Object.assign(next, { x: cell.x, y: cell.y, z: cell.z, face })
          }
          const j = this.id(grid, next)
          if (grid.on[j] && !prev.has(j)) {
            prev.set(j, i)
            reached.push(j)
          }
        }
      }
      queue = reached
    }
    return prev
  }

  // to a torn spot anywhere in the room, more often than not another one, or somewhere just to have a look
  plan(welder) {
    const { loaded } = welder
    const grid = this.grid(loaded)
    const prev = this.flood(loaded, welder.node)
    const all = [...prev.keys()]
    const here = this.id(grid, welder.node)
    let to = null
    let work = welder.luck.chance(.68) || !welder.in
    for (let i = 0; i < 14 && !to; i++) {
      const cell = work && i < 9
        ? this.spot(loaded, welder.luck.pick(loaded.tears))
        : this.node(grid, welder.luck.pick(all))
      const j = cell && this.id(grid, cell)
      if (!cell || j === here || !prev.has(j) || this.corner(grid, cell)) continue
      const from = this.point(loaded, cell)
      if (len(sub(from, welder.ground)) < .5 && i < 7) continue
      to = cell
      welder.in = work && i < 9
    }
    if (!to) {
      welder.time = 3
      return
    }
    const path = []
    for (let j = this.id(grid, to); j >= 0; j = prev.get(j)) path.unshift(this.node(grid, j))
    const straight = (from, to) => {
      const here = path[from]
      const there = path[to]
      const count = Math.max(Math.abs(here.x - there.x), Math.abs(here.y - there.y), Math.abs(here.z - there.z)) * 3
      for (let i = 1; i < count; i++) {
        const cell = { x: Math.round(here.x + (there.x - here.x) * i / count),
          y: Math.round(here.y + (there.y - here.y) * i / count),
          z: Math.round(here.z + (there.z - here.z) * i / count), face: here.face }
        if (!grid.on[this.id(grid, cell)]) return false
      }
      return true
    }
    const line = [{ pos: this.point(loaded, welder.node), normal: WAYS[path[0].face] }]
    for (let i = 0; i < path.length - 1;) {
      if (path[i + 1].face !== path[i].face) {
        const spot = this.point(loaded, path[i])
        const foot = this.point(loaded, path[i + 1])
        const way = WAYS[path[i + 1].face]
        const axis = way.findIndex(v => v)
        const pos = [...spot]
        pos[axis] = foot[axis]
        const last = line[line.length - 1]
        if (Math.abs(last.pos[axis] - pos[axis]) < .2 && line.length > 1 && len(sub(last.pos, spot)) < .01) {
          line.pop()
        }
        line.push({ pos, normal: way })
        i++
        continue
      }
      let next = i + 1
      while (next + 1 < path.length && path[next + 1].face === path[i].face && next - i < 40 && straight(i, next + 1))
        next++
      line.push({ pos: this.point(loaded, path[next]), normal: WAYS[path[next].face] })
      i = next
    }
    for (let i = line.length - 1; i > 0; i--) {
      if (len(sub(line[i].pos, line[i - 1].pos)) < .02) {
        line[i - 1].normal = line[i].normal
        line.splice(i, 1)
      }
    }
    if (line.length < 2) {
      welder.time = 2
      return
    }
    const pts = []
    line.forEach((foot, index) => {
      const there = line[index + 1]
      if (!there) return
      const v = sub(there.pos, foot.pos)
      const length = len(v)
      const heading = unit(v)
      const count = Math.max(1, Math.ceil(length / STEP))
      for (let i = 0; i <= count; i++) {
        pts.push({ pos: add(foot.pos, heading, length * i / count), normal: foot.normal, heading, leg: index,
          a: length * i / count, z: length - length * i / count, stands: 0, overhang: 0 })
      }
    })
    Object.assign(welder, { state: 'scan', scan: { pts, next: 0, long: path, to } })
  }

  // how far whatever is there stands out from the wall at pos. null: more than it can climb, and nothing to go under
  rise(loaded, pos, dir) {
    const nearest = dir.map(v => -v)
    const hit = touch(loaded, add(pos, dir, .8), nearest, .92)
    if (!hit) return 0
    const standing = .8 - hit[0]
    if (standing < CLIMB) return standing
    const origin = add(pos, dir, CLIMB)
    if (!touch(loaded, origin, dir, standing - CLIMB + .01)) return null
    const u = touch(loaded, origin, nearest, CLIMB + .12)
    return u ? CLIMB - u[0] : 0
  }

  // the way as it was planned, a bit at a time: under the body (two rays) and under the feet (two)
  survey(welder) {
    const scan = welder.scan
    while (this.rays >= 4 && scan.next < scan.pts.length) {
      const probe = scan.pts[scan.next++]
      const side = cross(probe.normal, probe.heading)
      const riseAt = wide => this.rise(welder.loaded, add(probe.pos, side, wide), probe.normal)
      const u = riseAt(-.09)
      const v = riseAt(.09)
      this.rays -= 4
      probe.stands = u === null || v === null ? null : Math.max(0, u, v)
      probe.overhang = Math.max(0, riseAt(-WIDE) ?? 0, riseAt(WIDE) ?? 0)
    }
    if (scan.next >= scan.pts.length) this.raise(welder)
  }

  raise(welder) { // lift the way over what was found
    const { pts, long: stroke, to: goal } = welder.scan
    const legs = []
    for (const probe of pts) (legs[probe.leg] ||= []).push(probe)
    const most = (leg, draw) => leg.reduce((sum, foot) => draw(foot) ? Math.max(sum, foot.stands ?? CLIMB) : sum, 0)
    for (let j = 1; j < legs.length; j++) {
      const thisLeg = legs[j - 1]
      const leg = legs[j]
      if (dot(thisLeg[0].normal, leg[0].normal) > .5)
        continue /* where two walls meet it turns off earlier, by as much as things stand out from the next one */
      const u = most(thisLeg, foot => foot.z > .1 && foot.z < .5)
      const v = most(leg, foot => foot.a >= u && foot.a < u + .4)
      legs[j - 1] = thisLeg.filter((foot, i) => !i || foot.z >= v)
      legs[j] = leg.filter((foot, i) => i === leg.length - 1 || foot.a >= u)
    }
    // it stands there already
    for (const probe of legs[0]) {
      if (probe.stands === null && probe.a < .3) probe.stands = welder.stands || 0
    }
    const bad = legs.flat().filter(leg => leg.stands === null)
    welder.scan = null
    if (bad.length) {
      const grid = this.grid(welder.loaded)
      for (const low of bad) {
        let best = null
        let nearest = 9
        for (const spot of stroke.slice(1)) {
          const length = len(sub(this.point(welder.loaded, spot), low.pos))
          if (length < nearest) {
            nearest = length
            best = spot
          }
        }
        if (best) grid.on[this.id(grid, best)] = 0
      }
      welder.state = 'burn'
      welder.in = false
      welder.look = 99
      welder.tries = (welder.tries || 0) + 1
      welder.time = welder.tries % 4 ? .1 : 5
      return
    }
    const line = []
    for (let j = 0; j < legs.length;) {
      const row = [...legs[j++]]
      while (j < legs.length && dot(legs[j][0].normal, row[0].normal) > .5) row.push(...legs[j++])
      let gone = 0
      row.forEach((point, i) => {
        if (i) gone += len(sub(point.pos, row[i - 1].pos))
        point.gone = gone
      })
      const near = (point, distance, join) => {
        let sum = 0
        let weight = 0
        for (const other of row) {
          if (Math.abs(other.gone - point.gone) < distance) {
            weight++
            sum = join(sum, other)
          }
        }
        return [sum, weight]
      }
      for (const point of row) point.top = near(point, .2, (nearest, other) => Math.max(nearest, other.stands ?? 0))[0]
      for (const point of row) {
        const [sum, weight] = near(point, .13, (sum, other) => sum + other.top)
        point.up = sum / weight < .012 ? 0 : sum / weight
        point.out = near(point, .13, (nearest, other) => Math.max(nearest, other.overhang))[0]
      }
      for (const point of row) {
        line.push({ pos: add(point.pos, point.normal, point.up), normal: point.normal, stands: point.up,
          overhang: Math.max(0, point.out - point.up) })
      }
    }
    for (let i = line.length - 1; i > 0; i--) {
      if (len(sub(line[i].pos, line[i - 1].pos)) < .02) {
        line[i - 1].normal = line[i].normal
        line.splice(i, 1)
      }
    }
    if (line.length < 2) {
      welder.state = 'burn'
      welder.time = 2
      return
    }
    let sum = 0
    line.forEach((point, i) => {
      if (i) sum += len(sub(point.pos, line[i - 1].pos))
      point.gone = sum
    })
    Object.assign(welder, { line, walked: 0, total: sum, node: goal, state: 'turn', tries: 0 })
  }

  // a point on the way: where, which side is out, which way it goes. Before the start and after the end it goes
  // straight on
  along(welder, walked) {
    const line = welder.line
    let i = 1
    while (i < line.length - 1 && line[i].gone < walked) i++
    const here = line[i - 1]
    const there = line[i]
    const heading = unit(sub(there.pos, here.pos))
    return { pos: add(here.pos, heading, walked - (here.gone || 0)), normal: here.normal, heading,
      stands: Math.max(here.stands || 0, there.stands || 0),
      overhang: Math.max(here.overhang || 0, there.overhang || 0) }
  }

  // the way it goes, without up and down
  flat(welder, walked) {
    const here = this.along(welder, walked)
    const vector = add(here.heading, here.normal, -dot(here.heading, here.normal))
    return len(vector) > .2 ? unit(vector) : welder.heading
  }

  // ---- feet
  home(welder, leg, lead) { // where a foot wants to stand: beside the way, on whatever is really there
    const walking = welder.state === 'walk'
      ? this.along(welder, welder.walked + leg.z + lead)
      : { pos: add(welder.ground, welder.heading, leg.z), normal: welder.normal, heading: welder.heading,
        stands: welder.stands, overhang: welder.overhang }
    const side = unit(cross(walking.normal, walking.heading))
    const height = .13 + (walking.overhang || 0)
    const far = height + .12 + (walking.stands || 0)
    let best = null
    for (const [wide, along] of [[WIDE, 0], [WIDE - .05, .03], [WIDE + .04, -.03], [WIDE - .09, 0]]) {
      const pos = add(add(walking.pos, side, leg.side * wide), walking.heading, along)
      const hit = touch(welder.loaded, add(pos, walking.normal, height), walking.normal.map(v => -v), far)
      if (hit && dot(hit[1], walking.normal) > .6)
        return { pos: add(add(pos, walking.normal, height), walking.normal, -hit[0]), normal: hit[1] }
      best ||= { pos, normal: walking.normal }
    }
    return best // nothing there: it feels about in the air just over the wall
  }

  walk(welder, dt) {
    // feeling for the wall is dear: about 20 times a second on the way (10 on old devices, where it goes 3 cm
    // meanwhile), now and then while it stands
    welder.feet ||= LEGS.map(leg => ({ ...this.home(welder, leg, 0), step: 1 }))
    welder.due ??= 0
    const feet = welder.feet
    const moving = welder.state === 'walk' || welder.state === 'turn'
    const every = this.renderer.tier.low > 1 ? .1 : .05
    let busy = false
    welder.rest = Math.min((welder.rest || 0) - dt, moving ? every : 9)
    feet.forEach((foot, i) => {
      if (foot.step >= 1) return
      foot.step = Math.min(1, foot.step + dt / foot.time)
      busy = true
      const eased = foot.step * foot.step * (3 - 2 * foot.step)
      const up = unit(add(foot.from.normal, foot.to.normal))
      foot.pos = add(mix(foot.from.pos, foot.to.pos, eased), up, Math.sin(Math.PI * foot.step) * foot.lift)
      foot.normal = unit(mix(foot.from.normal, foot.to.normal, eased))
      if (foot.step >= 1) {
        foot.pos = foot.to.pos
        foot.normal = foot.to.normal
        if (welder.near < 9 && i % 3 === 1) {
          this.audio.noise(welder.pos, .035, .035, 1900 + welder.luck.random() * 700, 2, 'bandpass', .4, .002)
        }
      }
    })
    if (!busy && welder.rest <= 0) {
      welder.rest = moving ? every : .5
      const holes = LEGS.map(leg => this.home(welder, leg, 0))
      const errors = [0, 1].map(group =>
        Math.max(...LEGS.map((leg, i) => leg.group === group ? len(sub(holes[i].pos, feet[i].pos)) : 0))
      )
      const group = errors[0] > errors[1] ? 0 : 1
      welder.due = errors[group] > (moving ? .055 : .03)
      if (welder.due) {
        LEGS.forEach((leg, i) => {
          if (leg.group !== group) return
          const to = welder.state === 'walk' ? this.home(welder, leg, .09) : holes[i]
          const far = len(sub(to.pos, feet[i].pos))
          const over = dot(to.normal, feet[i].normal) < .6
          Object.assign(feet[i], { from: { pos: feet[i].pos, normal: feet[i].normal }, to, step: 0,
            time: over ? .62 : .3 + (i % 3) * .03, lift: over ? .1 : .045 + far * .12 })
        })
      }
    }
    // the body: between its feet, turned the way they are
    const list = feet.map(foot => foot.step < 1 ? mix(foot.from.pos, foot.to.pos, foot.step) : foot.pos)
    const front = mean([list[0], list[3]])
    const back = mean([list[2], list[5]])
    const left = mean([list[0], list[1], list[2]])
    const right = mean([list[3], list[4], list[5]])
    const meanNormal = mean(feet.map(foot => foot.normal))
    const out = 1 - len(meanNormal)
    const first = unit(sub(front, back))
    let normal = cross(first, unit(sub(right, left)))
    if (dot(normal, meanNormal) < 0) normal = normal.map(v => -v)
    normal = unit(add(unit(normal), unit(meanNormal), .6))
    // the way lies over whatever is there, and the belly stays above the way
    let from = add(mean(list), normal, .01 + Math.max(0, out) * .5)
    {
      const pose = welder.state === 'walk'
        ? this.along(welder, welder.walked)
        : { pos: welder.ground, normal: welder.normal }
      const low = dot(normal, pose.normal) > .5
        ? Math.max(0, Math.min(CLIMB, .012 - dot(sub(from, pose.pos), pose.normal)))
        : 0
      welder.belly = (welder.belly || 0) + (low - (welder.belly || 0)) * Math.min(1, dt * 6)
      from = add(from, pose.normal, welder.belly)
    }
    const ease = Math.min(1, dt * 7)
    welder.center = mix(welder.center, from, welder.fresh ? ease : 1)
    welder.up = unit(mix(welder.up, normal, welder.fresh ? ease : 1))
    const vector = add(first, welder.up, -dot(first, welder.up))
    welder.forward = unit(mix(welder.forward, unit(vector), welder.fresh ? ease : 1))
    welder.forward = unit(add(welder.forward, welder.up, -dot(welder.forward, welder.up)))
    welder.fresh = 1
    welder.pos = welder.center.map((v, i) => v + welder.loaded.origin[i])
    return busy
  }

  // out of sight it has no feet, only a place. They are put down again in the picture in which it is seen
  blind(welder) {
    const pose = welder.state === 'walk'
      ? this.along(welder, welder.walked)
      : { pos: welder.ground, normal: welder.normal, heading: welder.heading }
    welder.feet = null
    welder.due = welder.fresh = welder.rest = 0
    welder.center = add(pose.pos, pose.normal, .1)
    welder.up = pose.normal
    welder.forward = pose.heading
    welder.pos = welder.center.map((v, i) => v + welder.loaded.origin[i])
  }

  // ---- knocked off the wall. It falls, lies on its back with its legs going, turns over, walks to a wall and climbs
  // up to where it can work again
  knock(welder, v, force) { // v: which way it was hit
    const normal = welder.up || welder.normal
    const on = welder.state === 'down' && !welder.fly
    Object.assign(welder, {
      state: 'down',
      fly: 1,
      velocity: add(add(normal.map(foot => foot * (on ? 0 : 1.1)), v, .9 * force), [0, 1, 0], on ? 1.8 : .5),
      spin: unit([welder.luck.random() - .5, (welder.luck.random() - .5) * .4, welder.luck.random() - .5]),
      rate: 5 + welder.luck.random() * 5,
      scan: null,
      up: [...normal],
      forward: [...(welder.forward || welder.heading)],
      center: [...welder.center],
      back: 0,
      tries: 0,
      jumps: welder.jumps || 0,
      on: welder.on || welder.node
    })
    welder.feet ||= LEGS.map(() => ({ pos: welder.center, normal, step: 1 }))
  }

  twist(welder, first, angle) {
    const cosine = Math.cos(angle)
    const sine = Math.sin(angle)
    const turnAbout = forward => {
      const along = dot(first, forward) * (1 - cosine)
      const x = cross(first, forward)
      return forward.map((foot, i) => foot * cosine + x[i] * sine + first[i] * along)
    }
    welder.up = unit(turnAbout(welder.up))
    welder.forward = unit(turnAbout(welder.forward))
    welder.forward = unit(add(welder.forward, welder.up, -dot(welder.forward, welder.up)))
  }

  legs(welder, dt, thick) { // in the air, or on its back: they feel for something to hold
    const side = cross(welder.up, welder.forward)
    const origin = welder.loaded.origin
    const low = .012
    LEGS.forEach((leg, i) => {
      const hand = thick * (welder.fly ? 13 : 6.5) + i * 1.9
      const pace = welder.fly ? .5 : 1
      const thisFoot = add(
        add(add(welder.center, side, leg.side * (.2 + .05 * Math.sin(hand) * pace)), welder.forward,
          leg.z * 1.05 + .06 * Math.cos(hand) * pace),
        welder.up,
        .13 + .07 * Math.sin(hand * .8 + 1) * pace
      )
      if (welder.floor !== undefined && thisFoot[1] < welder.floor + low) thisFoot[1] = welder.floor + low
      const foot = welder.feet[i]
      foot.pos = mix(foot.pos, thisFoot, Math.min(1, dt * 16))
      foot.normal = welder.up
      foot.step = 1
    })
  }

  tumble(thisWelder, dt) {
    const loaded = thisWelder.loaded
    const fullWorld = this.world
    const audio = this.audio
    const world = center => center.map((foot, i) => foot + loaded.origin[i])
    const time = this.renderer.time
    thisWelder.time = 1
    if (thisWelder.fly) {
      const count = Math.max(1, Math.ceil(dt / .012))
      const height = dt / count
      for (let i = 0; i < count && thisWelder.fly; i++) {
        thisWelder.velocity[1] -= 9.8 * height
        for (const index of [0, 2]) {
          const was = thisWelder.center[index]
          thisWelder.center[index] += thisWelder.velocity[index] * height
          const pos = world(thisWelder.center)
          if (fullWorld.solid(pos, .15, pos[1] - .05, pos[1] + .08, this.buffer ||= [], loaded.room).length) {
            thisWelder.center[index] = was
            thisWelder.velocity[index] *= -.35
          }
        }
        const top = thisWelder.center[1]
        thisWelder.center[1] += thisWelder.velocity[1] * height
        const from = world([thisWelder.center[0], Math.max(top, .1) + .05, thisWelder.center[2]])
        const [distance] = fullWorld.ray(from, [0, -1, 0], 6)
        const floor = thisWelder.floor = Math.max(0, from[1] - distance - loaded.origin[1])
        const rest = floor + (thisWelder.up[1] < 0 ? .15 : .05)
        this.twist(thisWelder, thisWelder.spin, thisWelder.rate * height)
        if (thisWelder.center[1] < rest && thisWelder.velocity[1] < 0) {
          thisWelder.center[1] = rest
          const hard = -thisWelder.velocity[1]
          if (hard > .6) {
            const at = world(thisWelder.center)
            audio.clang(at, 1.3 + thisWelder.luck.random() * .3, Math.max(.15, 1 - hard / 6))
            audio.noise(at, Math.min(.5, hard * .1), .12, 700, .8, 'bandpass', .5, .001)
            if (hard > 2) this.bots.game?.impacts.sparks(at, [0, 1, 0], 8, .5)
          }
          thisWelder.velocity = [thisWelder.velocity[0] * .45, hard > 1.4 ? hard * .24 : 0,
            thisWelder.velocity[2] * .45]
          thisWelder.rate *= .5
          if (!thisWelder.velocity[1]) {
            thisWelder.fly = 0
            thisWelder.lie = 0
            thisWelder.wait = 2.2 + thisWelder.luck.random() * 1.6
            thisWelder.rolled = 0
            thisWelder.path = thisWelder.leg = null
          }
        }
      }
      this.legs(thisWelder, dt, time)
    } else if (thisWelder.lie !== undefined) { // settles on its back or its belly, whichever is nearer, then swings its legs until it is over
      thisWelder.lie += dt
      const down = thisWelder.up[1] < 0 && thisWelder.lie < thisWelder.wait
      const want = [0, down ? -1 : 1, 0]
      const innerUpright = dot(thisWelder.up, want)
      if (innerUpright < .9995) {
        let vector = cross(thisWelder.up, want)
        if (len(vector) < .05) vector = thisWelder.forward
        const angle = Math.min(Math.acos(Math.max(-1, Math.min(1, innerUpright))), dt * (thisWelder.lie < .4 ? 7 : 4.2))
        this.twist(thisWelder, unit(vector), angle)
      }
      if (thisWelder.lie > thisWelder.wait && !thisWelder.rolled) {
        thisWelder.rolled = 1
        this.bots.servo(world(thisWelder.center))
      }
      const upright = thisWelder.up[1]
      const y = thisWelder.floor + (upright < 0 ? .15 * -upright : .05 * upright) +
        .12 * Math.sqrt(Math.max(0, 1 - upright * upright))
      thisWelder.center[1] += (y - thisWelder.center[1]) * Math.min(1, dt * 12)
      if (down) thisWelder.center = add(thisWelder.center, [Math.sin(time * 5), 0, Math.cos(time * 4.3)], .0012)
      this.legs(thisWelder, dt, time)
      if (thisWelder.lie > thisWelder.wait + .3 && upright > .999) {
        thisWelder.lie = undefined
        thisWelder.normal = [0, 1, 0]
        thisWelder.heading = [...thisWelder.forward]
        thisWelder.ground = [thisWelder.center[0], thisWelder.floor, thisWelder.center[2]]
        thisWelder.stands = thisWelder.overhang = thisWelder.belly = 0
        thisWelder.fresh = 1
        thisWelder.seek = 0
      }
    } else { // on its feet: where can it get up?
      thisWelder.state = 'turn'
      thisWelder.hold = 0
      thisWelder.line = [{ pos: thisWelder.ground, normal: thisWelder.normal, gone: 0 }, {
        pos: add(thisWelder.ground, thisWelder.heading, .01),
        normal: thisWelder.normal,
        gone: .01
      }]
      this.walk(thisWelder, dt)
      thisWelder.state = 'down'
      if ((thisWelder.seek += dt) < .25) return
      thisWelder.seek = 0
      const way = this.ashore(thisWelder)
      if (way) {
        Object.assign(thisWelder, { line: way.line, total: way.total, node: way.node, walked: 0, state: 'turn',
          in: false, time: 1, jumps: 0 })
      } else if (++thisWelder.tries > 14 && !fullWorld.visible.has(loaded.id)) {
        const at = this.spot(loaded, loaded.tears[0]) || thisWelder.on
        const welder = this.make(loaded, at)
        if (thisWelder.lamp && loaded.lampsW.includes(thisWelder.lamp))
          loaded.lampsW.splice(loaded.lampsW.indexOf(thisWelder.lamp), 1)
        Object.assign(thisWelder, welder, { lamp: thisWelder.lamp })
      }
    }
    thisWelder.pos = world(thisWelder.center)
  }

  // one wall to try at a time: over the floor to the foot of it, round the furniture, and up to the first place that
  // holds
  ashore(welder) {
    // it lies on a table: down from there first
    const { loaded } = welder
    const grid = this.grid(loaded)
    const bots = this.bots
    const origin = loaded.origin
    const from = add(welder.center, origin)
    if (welder.floor > .12) {
      if (welder.jumps++ < 4) {
        const grid = bots.grid(loaded)
        let nearest = 9
        let goal = null
        for (let i = 0; i < grid.blocked.length; i++) {
          if (!grid.blocked[i]) {
            const foot = bots.middle(loaded, i)
            const distance = Math.hypot(foot[0] - from[0], foot[2] - from[2])
            if (distance < nearest) {
              nearest = distance
              goal = foot
            }
          }
        }
        if (goal) {
          const v = unit([goal[0] - from[0], 0, goal[2] - from[2]])
          this.knock(welder, [0, 0, 0], 0)
          welder.velocity = [v[0] * 1.5, 1.3, v[2] * 1.5]
          welder.rate = 2
        }
      }
      return null
    }
    if (!welder.untried) {
      const spots = []
      for (let z = 0; z < grid.nz; z++) {
        for (let x = 0; x < grid.nx; x++) {
          for (let face = 0; face < 4; face++) {
            for (let y = 3; y < 8; y++) {
              const cell = { x, y, z, face }
              if (grid.on[this.id(grid, cell)] && !this.corner(grid, cell)) {
                const pos = this.point(loaded, cell)
                spots.push([
                  Math.hypot(pos[0] - welder.center[0], pos[2] - welder.center[2]) + welder.luck.random() * .6,
                  cell,
                  pos
                ])
                break
              }
            }
          }
        }
      }
      welder.untried = spots.sort((a, cell) => a[0] - cell[0])
    }
    // close to furniture, where the way-finding sees no floor: it starts from the nearest free place
    {
      const grid = bots.grid(loaded)
      if (grid.blocked[bots.cell(loaded, from)]) {
        let nearest = 9
        let goal = null
        for (let i = 0; i < grid.blocked.length; i++) {
          if (!grid.blocked[i]) {
            const foot = bots.middle(loaded, i)
            const distance = Math.hypot(foot[0] - from[0], foot[2] - from[2])
            if (distance < nearest) {
              nearest = distance
              goal = foot
            }
          }
        }
        if (goal) {
          from[0] = goal[0]
          from[2] = goal[2]
        }
      }
    }
    const steps = bots.flood(loaded, from)
    const cand = welder.untried.splice(0, 5)
    if (!welder.untried.length) welder.untried = null
    for (const [, node, start] of cand) {
      const thisWay = WAYS[node.face]
      const foot = add([start[0], 0, start[2]], thisWay, .38)
      const cell = bots.cell(loaded, add(foot, origin))
      if (bots.grid(loaded).blocked[cell] || steps[cell] < 0) continue
      let stands = 0
      let ok = true
      for (let y = .2; y <= start[1] + .05 && ok; y += .15) {
        for (const high of welder.tries > 24 ? [-.1, .1] : [-.2, 0, .2]) {
          const u = this.rise(loaded, add([start[0], y, start[2]], cross([0, 1, 0], thisWay), high), thisWay)
          if (u === null || u > (welder.tries > 8 ? CLIMB - .02 : .22) /* it gets less choosy */) {
            ok = false
            break
          }
          stands = Math.max(stands, u)
        }
      }
      if (!ok) continue
      const way = bots.way(loaded, from, add(foot, origin))
      if (!way) continue
      const normal = [0, 1, 0]
      const pts = [[...welder.ground], ...way.map(foot => [foot[0] - origin[0], welder.floor, foot[2] - origin[2]])]
        .filter((from, i, line) => !i || len(sub(from, line[i - 1])) > .05)
      const line = pts.map(foot => ({ pos: foot, normal, stands: 0, overhang: 0 }))
      const wall = start => add(start, thisWay, stands)
      line.push({ pos: wall([start[0], welder.floor, start[2]]), normal: thisWay, stands, overhang: 0 }, {
        pos: wall(start),
        normal: thisWay,
        stands,
        overhang: 0
      })
      let sum = 0
      line.forEach((point, i) => {
        if (i) sum += len(sub(point.pos, line[i - 1].pos))
        point.gone = sum
      })
      if (line.length < 3 || sum < .5) continue
      welder.untried = null
      return { line, total: sum, node }
    }
    return null
  }

  // ---- what it does with its day
  update(dt, pos) {
    this.rays = RAYS
    this.seen = this.list.filter(welder => this.world.visible.has(welder.loaded.id)).slice(0, 4)
    const time = this.renderer.time
    for (const welder of this.list) {
      const loaded = welder.loaded
      const near = welder.near = Math.hypot(welder.pos[0] - pos[0], welder.pos[2] - pos[2])
      const lit = welder.lamp && loaded.lampsW.includes(welder.lamp)
      const off = () => {
        if (lit) loaded.lampsW.splice(loaded.lampsW.indexOf(welder.lamp), 1)
      }
      if (near > 28 || Math.abs(pos[1] - loaded.origin[1]) > 5) {
        off()
        continue
      }
      welder.time -= dt
      if (welder.state === 'down') {
        off()
        this.tumble(welder, dt)
        continue
      }
      if (welder.state === 'scan') {
        this.survey(welder)
      } else if (welder.state === 'turn') {
        const [heading, left] = turnTo(welder.heading, this.flat(welder, .1), welder.normal, dt * .9)
        welder.heading = heading
        if (left < .06) welder.state = 'walk'
      } else if (welder.state === 'walk') {
        const feet = welder.feet || []
        const over = feet.length ? 1 - len(mean(feet.map(foot => foot.normal))) : 0
        const wait = welder.due && feet.some((foot, i) => foot.step >= 1 && len(sub(foot.pos, welder.center)) > .43)
        welder.hold = wait ? (welder.hold || 0) + dt : 0
        if (!wait || welder.hold > 1.2) welder.walked += dt * .27 * (over > .04 ? .5 : 1)
        if (welder.walked >= welder.total) {
          const here = this.along(welder, welder.total)
          welder.ground = here.pos
          welder.stands = here.stands
          welder.overhang = here.overhang
          welder.normal = here.normal
          welder.heading = this.flat(welder, welder.total)
          welder.state = 'burn'
          welder.time = welder.in ? 3 + welder.luck.random() * 3 : 1.5 + welder.luck.random() * 2.5
          welder.look = welder.in ? .9 : 99
        }
      } else if (welder.time < 0) this.plan(welder)
      if (this.world.visible.has(loaded.id)) {
        this.walk(welder, dt)
      } else {
        this.blind(welder)
      }
      this.bots.say(welder, near)
      const beside = (ahead, above) => add(add(welder.pos, welder.forward, ahead), welder.up, above)
      const on = welder.state === 'burn' && (welder.look -= dt) < 0 && near > .9 &&
        Math.sin(time * 2.3 + loaded.room.seed) > -.72
      if (!on) {
        off()
        continue
      }
      const lamp = this.world.rooms.get(loaded.id)?.lampsW[0]
      welder.lamp ||= { pos: beside(.24, .3), color: [0, 0, 0], burns: 1, reach: 8, min: lamp?.min || loaded.min,
        max: lamp?.max || loaded.max, brightness: 0 }
      if (!lit) loaded.lampsW.push(welder.lamp)
      const wait = .35 + luck.random() * .65
      welder.lamp.pos = beside(.24, .22)
      welder.lamp.color = [.5 * wait, 1.02 * wait, 1.7 * wait]
      const tip = beside(.21, .04)
      const spark = this.bots.spark
      const side = cross(welder.up, welder.forward)
      if (this.world.visible.has(loaded.id)) {
        for (let i = 0; i < 3; i++) {
          if (spark.list.length < spark.max && luck.chance(dt * 28)) {
            const v = .3 + luck.random() * 1.1
            const sideways = luck.random() * 2 - 1
            spark.list.push({ pos: [...tip],
              velocity: [welder.up[0] * v + side[0] * sideways,
                welder.up[1] * v * .3 + side[1] * sideways * .4 + luck.random() * 1.6 - .2,
                welder.up[2] * v + side[2] * sideways], y0: loaded.origin[1] + .01, life: .4 + luck.random() * .7,
              size: 1, yaw: 0, phase: 0, speed: 0, id: 0, hop: 0 })
          }
        }
      }
      if ((welder.soundWait = (welder.soundWait || 0) - dt) < 0) {
        welder.soundWait = .05 + luck.random() * .1
        this.audio.noise(tip, .05 + luck.random() * .06, .09, 2600 + luck.random() * 2600, 1.4, 'bandpass', .5, .002)
        if (luck.chance(.2)) this.audio.tone(tip, .03, .3, 100, 98, 'sawtooth', .4, .01)
      }
    }
    this.draw()
  }

  draw() {
    const put = (herd, start, normal, heading, origin, y = 1) => {
      const [packed, yaw] = facing(normal, heading)
      herd.list.push({ pos: add(start, origin), yaw, phase: 0, speed: 0, size: packed, y })
    }
    const all = [this.body, this.thigh, this.shin, this.foot]
    for (const herd of all) herd.list = []
    if (!this.renderer.ride) {
      for (const welder of this.seen) {
        if (!welder.feet) continue
        const origin = welder.loaded.origin
        const side = cross(welder.up, welder.forward)
        put(this.body, welder.center, welder.up, welder.forward, origin)
        // hip, knee, foot: two bones and where they must meet, with the knee up and out
        LEGS.forEach((leg, i) => {
          const thisFoot = welder.feet[i]
          const hip = add(add(add(welder.center, side, leg.side * .105), welder.up, .085), welder.forward, leg.z * .55)
          const foot = add(thisFoot.pos, thisFoot.normal, .024)
          const v = sub(foot, hip)
          const back = Math.max(.06, len(v))
          const away = v.map(foot => foot / back)
          const reach = Math.min(back, FEMUR + TIBIA - .012)
          const x = (FEMUR * FEMUR - TIBIA * TIBIA + reach * reach) / (2 * reach)
          const y = Math.sqrt(Math.max(0, FEMUR * FEMUR - x * x))
          const out = add(welder.up, side, leg.side * .5)
          const dir = unit(add(out, away, -dot(out, away)))
          const knee = add(add(hip, away, x), dir, y)
          const thigh = unit(sub(knee, hip))
          const start = sub(foot, knee)
          const innerReach = len(start)
          const heading = start.map(v => v / innerReach)
          const perp = u => unit(add(dir, u, -dot(dir, u)))
          put(this.thigh, hip, perp(thigh), thigh, origin)
          put(this.shin, knee, perp(heading), heading, origin, 1 + (innerReach - TIBIA))
          put(this.foot, thisFoot.pos, thisFoot.normal,
            unit(add(welder.forward, thisFoot.normal, -dot(welder.forward, thisFoot.normal))), origin)
        })
      }
    }
    const origin = this.renderer.origin
    for (const herd of all) {
      herd.crowd = herd.fresh = true
      crowd(herd, herd.list, (one, places, poses, i) => {
        four(places, i, one.pos[0] - origin[0], one.pos[1], one.pos[2] - origin[2], one.yaw)
        four(poses, i, 0, one.y, 1, one.size)
      })
    }
  }
}
