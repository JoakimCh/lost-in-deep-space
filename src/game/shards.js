// All the glass that is not in a window frame (that is panes.js). Three sorts. Lids of the pods: a crack first, then
// gone, with teeth left in the rim. The fish tanks: a crack,
// then a jet from every bullet hole until the water is down to the lowest one, and with one hole too many everything in
// them is on the floor. And glass that only takes a star: mirrors, columns, what is set in the hull, which is thicker
// than anything he can carry.
// Small glassware is in parts.js. What he broke is in save.glass under the room and the number of the piece (a leaking
// tank: 'w:' and the room); stars last as long as the game runs.
import { Vec3 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { glassMat } from '../render/glass.js'
import { MATERIAL } from '../ship/geo.js'
import { BOTTOM, TOP } from '../ship/aqua.js'
import { toGeometry } from '../render/shape.js'
import { touch } from './crawl.js'
import { Dice, diceFor, luckOf } from '../lib/chance.js'

const luck = luckOf('glass')
const alongRay = (from, dir, distance) => from.map((v, i) => v + dir[i] * distance)
const dot = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2]
const cross = (first,
  second) => [first[1] * second[2] - first[2] * second[1], first[2] * second[0] - first[0] * second[2],
  first[0] * second[1] - first[1] * second[0]]

const unit = vector => {
  const distance = Math.hypot(...vector) || 1
  return vector.map(v => v / distance)
}

// triangles of clear glass. uv.y over 2: a broken edge or a crack, which catches the light
class Sheet {
  constructor() {
    this.points = []
    this.normals = []
    this.uvs = []
    this.corners = []
  }

  poly(points, normal, uvs) {
    const layer = this.points.length / 3
    points.forEach((pos, index) => {
      this.points.push(...pos)
      this.normals.push(...normal[index].map(v => v * 127), 0)
      this.uvs.push(...uvs[index])
    })
    for (let j = 2; j < points.length; j++) this.corners.push(layer, layer + j - 1, layer + j)
  }

  line(from, to, normal, width, layer) {
    const dir = unit(cross(normal, alongRay(to, from, -1))).map(v => v * width / 2)
    this.poly([alongRay(from, dir, -1), alongRay(to, dir, -1), alongRay(to, dir, 1), alongRay(from, dir, 1)],
      Array(4).fill(normal), Array(4).fill([0, 2 + layer]))
  }

  mesh(renderer) {
    const count = this.points.length / 3
    const mesh = new Mesh(
      toGeometry({ pos: new Float32Array(this.points), nor: new Int8Array(this.normals), uv: new Float32Array(this.uvs),
        col: new Uint8Array(count * 4).fill(255), mat: new Uint8Array(count * 4), idx: new Uint32Array(this.corners),
        rare: [] }),
      glassMat(renderer)
    )
    mesh.shadowless = true
    mesh.renderOrder = 6
    return mesh
  }
}

// Cracks run out from a point over whatever shape is there. on(pos, normal): the surface near a point, [point, normal]
// or null where the glass ends
// bar: a blow and no bullet, so there is no hole in the middle
function star(sheet, pos, normal, dice, radius, thin, on, bar) {
  const u = unit(Math.abs(normal[1]) > .8 ? cross(normal, [1, 0, 0]) : cross([0, 1, 0], normal))
  const v = cross(normal, u)
  const total = dice.whole(9, 13)
  const ends = []
  for (let i = 0; i < total; i++) {
    let here = (i + dice.between(.1, .9)) / total * 6.2832
    let source = pos
    let dir = normal
    const count = radius * (.35 + .65 * dice.random())
    const row = [pos]
    for (let index = 0; index < count;) {
      const distance = Math.min(.055, count - index + .004)
      index += distance
      here += dice.between(-.13, .13)
      let from = u.map((x, index) => x * Math.cos(here) + v[index] * Math.sin(here))
      from = unit(alongRay(from, dir, -dot(from, dir)))
      const hit = on(alongRay(source, from, distance), dir)
      if (!hit) break
      sheet.line(alongRay(source, dir, .0012), alongRay(hit[0], hit[1], .0012), hit[1], thin * (1.4 - index / radius),
        .92 - .45 * index / radius)
      ;[source, dir] = hit
      row.push(source)
    }
    ends.push([row, dir])
  }
  for (const j of [1, 2]) {
    for (let i = 0; i < total; i++) {
      const [here, dir] = ends[i]
      const [next] = ends[(i + 1) % total]
      if (here[j] && next[j] && dice.chance(j > 1 ? .5 : .75) && Math.hypot(...alongRay(here[j], next[j], -1)) < .09) {
        sheet.line(alongRay(here[j], dir, .0012), alongRay(next[j], dir, .0012), dir, thin * .8, .6)
      }
    }
  }
  if (bar) return
  const third = Array.from({ length: 9 }, (_, i) => {
    const here = i / 9 * 6.2832
    const length = dice.between(.006, .013)
    return alongRay(pos.map((x, index) => x + (u[index] * Math.cos(here) + v[index] * Math.sin(here)) * length), normal,
      .0014)
  })
  sheet.poly(third, Array(9).fill(normal), Array(9).fill([0, 2.97]))
}

// A bullet hole in thick glass: a ragged ring where it chipped, dark in the middle, and a few hair cracks that do not
// get far
function hole(sheet, otherHole, hole, dice, thin) {
  const u = unit(Math.abs(hole[1]) > .8 ? cross(hole, [1, 0, 0]) : cross([0, 1, 0], hole))
  const v = cross(hole, u)
  const count = 11
  const starPoint = (angle, length, height = .0014) =>
    alongRay(otherHole.map((x, index) => x + (u[index] * Math.cos(angle) + v[index] * Math.sin(angle)) * length), hole,
      height)
  const wide = Math.max(1, thin / .003)
  const angles = []
  const boxes = []
  for (let i = 0; i < count; i++) {
    const angle = (i + dice.between(-.3, .3)) / count * 6.2832
    angles.push(starPoint(angle, dice.between(.0045, .0065) * wide))
    boxes.push(starPoint(angle, dice.between(.009, .019) * wide))
  }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count
    const share = dice.between(.45, .95)
    sheet.poly([angles[i], boxes[i], boxes[j], angles[j]], Array(4).fill(hole), [[0, 2.95], [0, 2 + share * .5], [0,
      2 + share * .5], [0, 2.95]])
  }
  for (let i = dice.whole(2, 4); i--;) {
    const turn = dice.between(0, 6.2832)
    const length = dice.between(.025, .06)
    const angle = turn + dice.between(-.2, .2)
    sheet.line(starPoint(turn, .01), starPoint(angle, length), hole, thin * .8, .7)
  }
}

export class Shards {
  constructor(game) {
    this.game = game
    this.world = game.world
    this.renderer = game.renderer
    this.stars = []
    this.world.listeners.push((event, loaded) => event === 'load' ? this.load(loaded) : this.unload(loaded))
  }

  get saved() {
    return this.game.save.glass ||= {}
  }
  get thin() {
    return this.renderer.tier.low > 1 ? .007 : this.renderer.tier.low ? .0034 : .002
  }
  lids(loaded) {
    return loaded.lids ||= loaded.turns.filter(turn => turn.look === 'glass').map((turn, i) => ({ turn, loaded,
      number: i, key: loaded.id + ':c' + i })
    )
  }

  load(loaded) {
    for (const key in this.saved) {
      if (key.startsWith('c:' + loaded.id + ':')) {
        for (const hole of this.saved[key]) {
          this.world.soon(loaded, () => this.world.rooms.get(loaded.id) === loaded && this.scratch(loaded, hole))
        }
      }
    }
    this.tap(loaded)
    for (const lid of this.lids(loaded)) {
      if (this.saved[lid.key]) this.world.soon(loaded, () => this.shape(lid))
    }
    for (const star of this.stars) {
      if (star.id === loaded.id) this.world.group.add(star.mesh)
    }
  }

  unload(loaded) {
    loaded.leak = null
    for (const scratch of loaded.scratches || []) {
      this.world.group.remove(scratch)
      scratch.geometry.dispose()
    }
    for (const lid of loaded.lids || []) {
      if (lid.mesh) {
        this.world.group.remove(lid.mesh)
        lid.mesh.geometry.dispose()
      }
    }
    for (const star of this.stars) {
      if (star.id === loaded.id) this.world.group.remove(star.mesh)
    }
  }

  // the lid as it was made, in the room's own coordinates
  whole(lid) {
    if (lid.whole) return lid.whole
    const geometry = lid.turn.mesh.geometry
    const attributes = geometry.attributes
    const count = attributes.position.count
    const points = attributes.position.array.map((v, i) => v + lid.turn.pos[i % 3])
    const normals = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      normals.set(unit([...attributes.normal.array.subarray(i * 4, i * 4 + 3)]), i * 3)
    }
    return lid.whole = { points, normals, uvs: attributes.uv.array.slice(),
      indices: Uint32Array.from(geometry.index.array) }
  }

  // never drawn, only asked
  solid(lid) {
    const whole = this.whole(lid)
    return lid.solid ||= new Mesh(new Geometry({ position: new Attribute(whole.points, 3) }, whole.indices))
  }

  shape(lid) { // draws it the way it now is
    const v = this.saved[lid.key]
    const loaded = lid.loaded
    if (!v || !this.world.rooms.has(loaded.id)) return
    const whole = this.whole(lid)
    const sheet = new Sheet()
    const dice = diceFor('shards', loaded.room.seed, lid.number)
    const pointOf = i => [whole.points[i * 3], whole.points[i * 3 + 1], whole.points[i * 3 + 2]]
    const normalOf = i => unit([whole.normals[i * 3], whole.normals[i * 3 + 1], whole.normals[i * 3 + 2]])
    if (v[0] === 1) {
      star(sheet, v.slice(1, 4), v.slice(4, 7), dice, .62, this.thin * 1.3, (from, dir) => {
        const solid = this.solid(lid)
        const hit = new Ray(new Vec3(...alongRay(from, dir, .12)), new Vec3(...dir.map(x => -x)), .24).hit(solid, true)
        if (!hit) return null
        let normal = hit.normal.toArray()
        if (dot(normal, dir) < 0) normal = normal.map(x => -x)
        return [hit.point.toArray(), unit(alongRay(normal, dir, .5))]
      }, v[7])
    } else { // teeth along the rim: everything above a ragged line is cut away
      const RIM = 26
      const tooth = Array.from({ length: RIM }, (_, i) =>
        i & 1 ? dice.between(.05, .12) : dice.between(.12, .26) + dice.random() ** 2 * .42)
      const toothAt = across => {
        const x = ((across / 1.98) % 1 + 1) % 1 * RIM
        const i = Math.floor(x) % RIM
        return tooth[i] + (tooth[(i + 1) % RIM] - tooth[i]) * (x - Math.floor(x))
      }
      for (let i = 0; i < whole.indices.length; i += 3) {
        const id = [whole.indices[i], whole.indices[i + 1], whole.indices[i + 2]]
        const dir = id.map(j => ({ pos: pointOf(j), normal: normalOf(j), across: whole.uvs[j * 2],
          down: whole.uvs[j * 2 + 1] })
        )
        if (Math.min(...dir.map(here => here.down)) > .7) continue
        const STEPS = 6
        const mix = (here, next, third, x, y) => ({
          pos: here.pos.map((value, index) => value * (1 - x - y) + next.pos[index] * x + third.pos[index] * y),
          normal: here.normal.map((value, index) =>
            value * (1 - x - y) + next.normal[index] * x + third.normal[index] * y
          ),
          across: here.across * (1 - x - y) + next.across * x + third.across * y,
          down: here.down * (1 - x - y) + next.down * x + third.down * y
        })
        const tri = corners => {
          const solid = corners.map(corner => corner.down - toothAt(corner.across))
          if (solid.every(x => x > 0)) return
          const out = []
          const cut = []
          for (let j = 0; j < 3; j++) {
            const thisCorner = corners[j]
            const corner = corners[(j + 1) % 3]
            const x = solid[j]
            const y = solid[(j + 1) % 3]
            if (x <= 0) out.push(thisCorner)
            if (x > 0 !== y > 0) {
              const share = x / (x - y)
              const crossing = { pos: thisCorner.pos.map((value, index) => value + (corner.pos[index] - value) * share),
                normal: thisCorner.normal, across: thisCorner.across + (corner.across - thisCorner.across) * share,
                down: thisCorner.down + (corner.down - thisCorner.down) * share }
              out.push(crossing)
              cut.push(crossing)
            }
          }
          if (out.length > 2) {
            sheet.poly(out.map(here => here.pos), out.map(here => here.normal),
              out.map(here => [Math.min(1.9, here.across * .9), here.down]))
          }
          if (cut.length === 2 && Math.hypot(...alongRay(cut[0].pos, cut[1].pos, -1)) > .0004) {
            sheet.line(cut[0].pos, cut[1].pos, cut[0].normal, this.thin * 1.6, .95)
          }
        }
        const count = this.renderer.tier.low ? 3 : STEPS
        const [here, next, third] = dir
        for (let x = 0; x < count; x++) {
          for (let y = 0; y < count - x; y++) {
            tri([mix(here, next, third, x / count, y / count), mix(here, next, third, (x + 1) / count, y / count),
              mix(here, next, third, x / count, (y + 1) / count)])
            if (x + y < count - 1) {
              tri([mix(here, next, third, (x + 1) / count, y / count),
                mix(here, next, third, (x + 1) / count, (y + 1) / count),
                mix(here, next, third, x / count, (y + 1) / count)])
            }
          }
        }
      }
      lid.turn.mesh.geometry.setDrawRange(0, 0)
    }
    if (lid.mesh) {
      this.world.group.remove(lid.mesh)
      lid.mesh.geometry.dispose()
    }
    lid.mesh = sheet.corners.length ? sheet.mesh(this.renderer) : null
    if (!lid.mesh) return
    this.world.group.add(lid.mesh)
    this.set(lid.mesh, loaded)
  }

  set(mesh, loaded) {
    const origin = this.renderer.origin
    mesh.position.set(loaded.origin[0] - origin[0], loaded.origin[1], loaded.origin[2] - origin[2])
    mesh.visible = loaded.mesh.visible
  }

  // The nearest whole lid on a line: { lid, distance, pos, normal }, in the room's coordinates
  aim(eye, v, max) {
    let best = null
    for (const id of new Set([this.world.current?.id, ...this.world.visible])) {
      const room = this.world.rooms.get(id)
      if (!room) continue
      for (const lid of this.lids(room)) {
        if (this.saved[lid.key]?.[0] === 2) continue
        const origin = [eye[0] - room.origin[0], eye[1] - room.origin[1], eye[2] - room.origin[2]]
        const solid = this.solid(lid)
        const hit = new Ray(new Vec3(...origin), new Vec3(...v), best ? best.distance : max).hit(solid, true)
        if (hit) {
          let normal = hit.normal.toArray()
          if (dot(normal, v) > 0) normal = normal.map(x => -x)
          best = { lid, distance: hit.distance, pos: hit.point.toArray(), normal }
        }
      }
    }
    return best
  }

  lid(hit, v, all) { // cracks it, or takes it out
    const { lid, pos: spot, normal } = hit
    const loaded = lid.loaded
    const game = this.game
    const audio = game.audio
    const pos = spot.map((x, i) => x + loaded.origin[i])
    const was = this.saved[lid.key]
    if (!was && !all) {
      this.saved[lid.key] = [1, ...spot.map(x => +x.toFixed(3)), ...normal.map(x => +x.toFixed(3)),
        ...(hit.bar ? [1] : [])]
      audio.clang(pos, 3.1, .6)
      audio.noise(pos, .4, .09, 4200, .7, 'highpass', .5, .001)
      game.parts.burst('glass', loaded, pos, v, 4, .05)
      this.shape(lid)
      return { loud: 13 }
    }
    this.saved[lid.key] = [2]
    this.trim()
    this.shape(lid)
    audio.shatter(pos)
    for (let i = 0; i < 4; i++) {
      game.parts.burst('glass', loaded, [pos[0] + (luck.random() - .5) * .5, pos[1] + (luck.random() - .5) * 1.1,
        pos[2] + (luck.random() - .5) * .3], v, 9, .3)
    }
    game.uproar = Math.max(game.uproar || 0, .8)
    game.shake = Math.max(game.shake, .12)
    game.tally('panes')
    if (!game.save.felt.lid) {
      game.save.felt.lid = 1
      game.ui.say('It was made to keep the cold in, and it takes longer to stop falling than you would think.', 7)
    }
    return { loud: 20 }
  }

  trim() {
    const layer = Object.keys(this.saved)
    if (layer.length > 200) delete this.saved[layer[0]]
  }

  // An open lid has a box round it, or he would walk through it. Bullets take no notice of that box: only of the glass
  // and the rim, which are drawn. Hands back how to put them up again
  aside() {
    const up = []
    for (const id of new Set([this.world.current?.id, ...this.world.visible])) {
      const room = this.world.rooms.get(id)
      if (!room) continue
      const boxes = room.colliders
      for (const lid of this.lids(room)) {
        // the box is 2 m high and starts .3 above the deck (ship/pods.js)
        if (lid.box === undefined) {
          lid.box = -1
          const points = this.whole(lid).points
          const count = points.length / 3
          let x = 0
          let z = 0
          for (let i = 0; i < count; i++) {
            x += points[i * 3] / count
            z += points[i * 3 + 2] / count
          }
          let near = .6
          for (let box = 0; box < boxes.length; box += 6) {
            if (Math.abs(boxes[box + 4] - boxes[box + 1] - 2) > .02 || Math.abs(boxes[box + 1] - .3) > .02) continue
            const distance = Math.hypot((boxes[box] + boxes[box + 3]) / 2 - x,
              (boxes[box + 2] + boxes[box + 5]) / 2 - z)
            if (distance < near) {
              near = distance
              lid.box = box
            }
          }
        }
        if (lid.box < 0) continue
        const colliders = boxes.slice(lid.box, lid.box + 6)
        boxes.fill(-99, lid.box, lid.box + 6)
        if (room.around) room.around.of = null
        up.push([room, lid.box, colliders])
      }
    }
    return () => {
      for (const [loaded, i, box] of up.reverse()) {
        loaded.colliders.set(box, i)
        if (loaded.around) loaded.around.of = null
      }
    }
  }

  // the bullet goes on through whatever it met
  shot(eye, v, max) {
    for (let i = 0; i < 3; i++) {
      const hit = this.aim(eye, v, max)
      if (!hit) return
      const again = this.saved[hit.lid.key]
      this.lid(hit, v)
      if (!again) return
    }
  }

  // Everything else that is glass. hit: what Impacts.find found, or nothing at all (then it is a pane in the hull,
  // which has only the dark behind it)
  other(hit, v, bar) {
    const game = this.game
    const audio = game.audio
    const loaded = hit.loaded
    if (!loaded) return null
    if (hit.layer === MATERIAL.SCREEN) return this.screen(hit, v, bar)
    const glassNumber = hit.layer === MATERIAL.WATER ? hit.geometry.attributes.mat.array[hit.corner * 4 + 3] : 0
    if (glassNumber >= 132 && glassNumber < 252) {
      const layer = 'x:' + loaded.id
      if (this.saved[layer]) return null
      const water = this.saved['w:' + loaded.id] ||= this.fill(hit, glassNumber - 132)
      if ((water.hits += bar ? 2 : 1) < 4) {
        this.pierce(hit, water, bar)
        audio.clang(hit.pos, 2.4, .7)
        game.parts.burst('glass', loaded, hit.pos, hit.normal, 3, .04)
        return { loud: 14 }
      }
      const full = water.level > .25
      this.saved[layer] = [2]
      delete this.saved['w:' + loaded.id]
      delete this.saved['c:' + loaded.id + ':tank']
      if (loaded.leak) loaded.leak.gone = 1
      loaded.leak = null
      for (const scratch of loaded.scratches || []) {
        if (scratch.tank) scratch.visible = false
      }
      loaded.scratches = loaded.scratches?.filter(scratch =>
        !scratch.tank || (this.world.group.remove(scratch), scratch.geometry.dispose(), false)
      )
      this.trim()
      audio.shatter(hit.pos)
      if (full) {
        audio.noise(hit.pos, .8, 2.6, 420, .6, 'lowpass', .8, .05, 160)
        audio.noise(hit.pos, .4, 1.8, 1900, .5, 'bandpass', .6, .1, 700)
      }
      for (let i = 0; i < 6; i++) {
        if (full) {
          game.parts.burst('drop', loaded, alongRay(hit.pos, hit.normal, .05 + i * .06), alongRay(hit.normal.map(x =>
            x * 2
          ), [0, 1, 0], .4), 9, .5)
        }
        game.parts.burst('glass', loaded, hit.pos, hit.normal, 5, .5)
      }
      game.uproar = 1
      game.shake = Math.max(game.shake, .25)
      loaded.stale = true
      game.tally('panes')
      game.ui.say(
        full
          ? 'It comes out all at once, over your boots and away under the furniture. Then the small sounds, and then none.'
          : 'There was only the glass left to break.',
        9
      )
      return { loud: 24 }
    }
    this.mark(hit, bar ? .26 : .2, bar)
    audio.clang(hit.pos, 3.6, .9)
    game.parts.burst('glass', loaded, hit.pos, hit.normal, 3, .03)
    return { loud: 13 }
  }

  // A tank as it was before the first hit: where its middle is, how big, how full. The uv of its glass counts metres
  // from the middle, plus ten
  fill(hit, layer) {
    const uvs = hit.geometry.attributes.uv.array
    const points = hit.geometry.attributes.position.array
    const corner = hit.corner
    const swirl = layer >= 60
    const place = layer % 60
    const across = .5 + place % 12 * .25
    const up = .3 + (place / 12 | 0) * .2
    return { hits: 0, level: 1,
      shift: [points[corner * 3] - uvs[corner * 2] + 10, points[corner * 3 + 2] - uvs[corner * 2 + 1] + 10].map(v =>
        +v.toFixed(3)
      ), area: +(4 * across * up).toFixed(2), swirl, holes: [] }
  }

  pierce(hit, water, bar) {
    const loaded = hit.loaded
    const pos = hit.pos.map((x, i) => +(x - loaded.origin[i]).toFixed(3))
    const normal = hit.normal.map(x => +x.toFixed(3))
    const hole = [...pos, ...normal, luck.random() * 1e6 | 0, bar ? .5 : .16, bar ? 1 : 0, MATERIAL.WATER]
    ;(this.saved['c:' + loaded.id + ':tank'] ||= []).push(hole)
    if (!bar) water.holes.push([pos, normal])
    this.trim()
    this.scratch(loaded, hole)
    this.tap(loaded, bar ? 0 : 1)
    loaded.leak.slosh = Math.min(1, loaded.leak.slosh + (bar ? .8 : .4))
    loaded.leak.fear = 1
    if (!bar && pos[1] < loaded.leak.top - loaded.origin[1]) {
      this.game.react.once('leak', 'It will run until it is down to the hole.')
    }
  }

  // opens the holes of a tank: all of them when the room is loaded, or only the last one
  tap(loaded, last) {
    const water = this.saved['w:' + loaded.id]
    if (!water) return
    const leak = loaded.leak ||= { water, loaded,
      shift: [water.shift[0] + loaded.origin[0], water.shift[1] + loaded.origin[2]], low: loaded.origin[1] + BOTTOM,
      slosh: 0, fear: 0, fish: this.renderer.time, top: 0 }
    leak.top = leak.low + water.level * (TOP - BOTTOM)
    if (last === 0) return
    for (const [pos, normal] of last ? water.holes.slice(-1) : water.holes) {
      const v = pos.map((x, i) => x + loaded.origin[i])
      if (v[1] < leak.top - .01) {
        this.game.react.runs.push({ loaded, index: -1, holder: { kind: 'water' }, of: leak,
          pos: alongRay(v, normal, .006), normal, y: v[1], top: leak.top, time: 0, ticks: 0 })
      }
    }
  }

  leaks(dt) { // the water sinks, the fish go down with it and stop
    const tanks = []
    for (const room of this.world.rooms.values()) {
      const leak = room.leak
      if (!leak) continue
      const water = leak.water
      const height = TOP - BOTTOM
      let flow = 0
      for (const [pos] of water.holes) flow += Math.sqrt(19.6 * Math.max(0, leak.top - room.origin[1] - pos[1]))
      water.level = Math.max(.02, water.level - flow * .0032 * dt / Math.min(1.6, water.area) / height)
      leak.top = leak.low + water.level * height
      leak.slosh = Math.max(flow > .3 ? .1 : 0, leak.slosh * Math.exp(-dt * .9))
      leak.fear *= Math.exp(-dt * .7)
      leak.fish += dt * (1 + 4 * leak.fear) * Math.min(1, Math.max(0, (water.level - .06) / .12))
      if (room.mesh.visible) tanks.push(leak)
    }
    this.renderer.env.tanks = tanks
  }

  // Computers and wall screens. The first bullet leaves a hole, one time in three it cracks at once; the next one
  // cracks it all over. The bar only ever cracks it.
  // save.glass['c:' + room + place] = the marks on it: [x, y, z, normal, seed, how far the cracks run, 1 = the bar]
  screen(hit, v, bar) {
    const game = this.game
    const loaded = hit.loaded
    const pos = hit.pos.map((x, i) => x - loaded.origin[i])
    const frag = loaded.frag || []
    let third = pos.map(x => Math.round(x * 3) / 3)
    for (let index = 0; index < frag.length; index += 11) {
      if (frag[index] === hit.layer &&
        [0, 1, 2].every(i => pos[i] > frag[index + 5 + i] - .03 && pos[i] < frag[index + 8 + i] + .03))
      {
        third = [0, 1, 2].map(i => (frag[index + 5 + i] + frag[index + 8 + i]) / 2)
        break
      }
    }
    const holes = this.saved['c:' + loaded.id + ':' + third.map(x => x.toFixed(2))] ||= []
    const was = holes.some(hole => hole[7])
    const radius = was ? bar ? .12 : 0 : bar || holes.length || luck.chance(.35) ? .5 : 0
    if (holes.length < 8) {
      const hole = [...pos.map(x => +x.toFixed(3)), ...hit.normal.map(x => +x.toFixed(3)), luck.random() * 1e6 | 0,
        radius, bar ? 1 : 0]
      holes.push(hole)
      if (!hit.on) this.scratch(loaded, hole, hit.layer)
    }
    this.trim()
    game.audio.clang(hit.pos, radius ? 3.1 : 3.8, .8)
    if (radius > .2) game.audio.noise(hit.pos, .4, .1, 4200, .7, 'highpass', .5, .001)
    game.parts.burst('glass', loaded, hit.pos, hit.normal, radius > .2 ? 6 : 3, .03)
    return { loud: 13 }
  }

  scratch(loaded, hole3, layer = hole3[9] ?? MATERIAL.SCREEN) {
    const sheet = new Sheet()
    const otherHole = hole3.slice(0, 3)
    const thisHole = hole3.slice(3, 6)
    const dice = new Dice(hole3[6])
    if (!hole3[8]) hole(sheet, otherHole, thisHole, dice, this.thin)
    if (hole3[7]) {
      star(sheet, alongRay(otherHole, thisHole, .002), thisHole, dice, hole3[7], this.thin, (from, dir) => {
        const hit = touch(loaded, alongRay(from, dir, .05), dir.map(x => -x), .1, true)
        return hit && hit[2] === layer && dot(hit[1], dir) > .4
          ? [alongRay(alongRay(from, dir, .05), dir, -hit[0] + .002), hit[1]]
          : null
      }, true)
    }
    if (!sheet.corners.length) return
    const normal = sheet.mesh(this.renderer)
    normal.tank = hole3[9] === MATERIAL.WATER
    ;(loaded.scratches ||= []).push(normal)
    this.world.group.add(normal)
    this.set(normal, loaded)
  }

  hull(pos, normal, loaded) {
    const hit = { pos, normal, loaded, layer: 0, flat: 1 }
    this.mark(hit, .3)
    this.game.audio.clang(pos, 1.4, .8)
    if (!this.game.save.felt.hullpane) {
      this.game.save.felt.hullpane = 1
      this.game.ui.say(
        'A star the size of a hand, in the first of seven layers. Whoever built this had thought about somebody like you.',
        8
      )
    }
    return { loud: 15 }
  }

  mark(struck, radius, bar) {
    const loaded = struck.loaded
    const sheet = new Sheet()
    const from = struck.pos.map((x, i) => x - loaded.origin[i])
    const dice = new Dice(luck.random() * 1e9 | 0)
    star(sheet, alongRay(from, struck.normal, .002), struck.normal, dice, radius, this.thin, (from, dir) => {
      if (struck.flat) return [from, dir]
      const hit = touch(loaded, alongRay(from, dir, .05), dir.map(x => -x), .1, true)
      return hit && (hit[2] === struck.layer) && dot(hit[1], dir) > .4
        ? [alongRay(alongRay(from, dir, .05), dir, -hit[0] + .002), hit[1]]
        : null
    }, bar)
    const set = { id: loaded.id, mesh: sheet.mesh(this.renderer) }
    if (this.stars.length > 30) this.world.group.remove(this.stars.shift().mesh)
    this.stars.push(set)
    this.world.group.add(set.mesh)
    this.set(set.mesh, loaded)
  }

  update(dt) {
    this.leaks(dt)
    for (const room of this.world.rooms.values()) {
      if (room.scratches) {
        for (const scratch of room.scratches) this.set(scratch, room)
      }
    }
    for (const star of this.stars) {
      const room = this.world.rooms.get(star.id)
      if (room) this.set(star.mesh, room)
    }
    for (const id of this.world.visible) {
      for (const lid of this.world.rooms.get(id)?.lids || []) {
        if (lid.mesh) this.set(lid.mesh, lid.loaded)
      }
    }
    for (const room of this.world.rooms.values()) {
      if (room.lids && !room.mesh.visible) {
        for (const lid of room.lids) {
          if (lid.mesh) lid.mesh.visible = false
        }
      }
    }
  }
}
