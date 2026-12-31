// What happens where a bullet or the bar arrives. The first thing really drawn on the way decides: metal throws sparks
// and keeps a hole with a bright lip, tile and plaster burst and
// dust, wood splinters, cloth only gets a hole, soil jumps, water splashes, and glass has its own place (panes.js, and
// shards below). Marks stay as long as the room is loaded.
import { Vec3, Mat4 } from '../lib/maths.js'
import { Mesh, Ray } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { MATERIAL } from '../ship/geo.js'
import { scarMat, flyMat } from '../render/scar.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('sparks')
const IRON = 0
const STONE = 1
const WOOD = 2
const SOFT = 3
const SOIL = 4
const WET = 5
const GLASS = 6

const stuff = layer =>
  layer <= MATERIAL.GRATE || layer === MATERIAL.SIGN
    ? IRON
    : layer === MATERIAL.TILE || layer === MATERIAL.CERAMIC || layer === MATERIAL.EYE || layer === MATERIAL.WALLPAPER
    ? STONE
    : layer === MATERIAL.TIMBER || layer === MATERIAL.BARK
    ? WOOD
    : layer === MATERIAL.MOSS || layer === MATERIAL.DIRT || layer === MATERIAL.LEAF
    ? SOIL
    : layer === MATERIAL.WATER
    ? WET
    : layer === MATERIAL.LAMP || layer === MATERIAL.GLOW || layer === MATERIAL.SCREEN
    ? GLASS
    : SOFT

// their holes are small and clean, nothing bursts out round them
const REAL = { iron: IRON, wood: WOOD, soft: SOFT, card: SOFT, china: STONE, plastic: STONE }
const plain = hit => hit.of === 'card' || hit.of === 'plastic'
const HOLE = [.04, .06, .055, .024, .06]
const BLOW = [.075, .075, .085, 0, .07]
const DUST = [[.42, .4, .38], [.8, .77, .7], [.62, .5, .36], [.5, .48, .45], [.3, .24, .16]]
const swing = () => luck.random() * 2 - 1
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2]

const unit = vector => {
  const distance = Math.hypot(...vector) || 1
  return vector.map(v => v / distance)
}

const alongRay = (from, dir, distance) => from.map((v, i) => v + dir[i] * distance)

class Quads { // a handful of loose squares in one mesh
  constructor(renderer, mat, max, order) {
    this.max = max
    const count = max * 4
    const uint16Array = new Uint16Array(max * 6)
    const list = size => new Attribute(new Float32Array(count * size), size)
    const geometry = this.geometry = new Geometry({ position: list(3), normal: list(3), uv: list(2), aux: list(4),
      tone: list(3) }, uint16Array)
    for (let i = 0; i < max; i++) uint16Array.set([0, 1, 2, 0, 2, 3].map(corner => i * 4 + corner), i * 6)
    for (let i = 0; i < count; i++) {
      geometry.attributes.uv.array.set([[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3], i * 2)
    }
    this.mesh = new Mesh(geometry, mat)
    this.mesh.shadowless = true
    this.mesh.renderOrder = order
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    renderer.scene.add(this.mesh)
  }

  put(i, corners, uvs, v, normal, extra, tint) {
    const attributes = this.geometry.attributes
    for (let index = 0; index < 4; index++) {
      const scale = index === 1 || index === 2 ? 1 : -1
      const share = index > 1 ? 1 : -1
      const j = i * 4 + index
      for (let index = 0; index < 3; index++) {
        attributes.position.array[j * 3 + index] = corners[index] + uvs[index] * scale + v[index] * share
        attributes.normal.array[j * 3 + index] = normal[index]
        attributes.tone.array[j * 3 + index] = tint[index]
      }
      attributes.aux.array.set(extra, j * 4)
    }
  }

  done(count) {
    this.mesh.visible = count > 0
    this.geometry.setDrawRange(0, count * 6)
    if (count) {
      for (const name of ['position', 'normal', 'aux', 'tone']) {
        const attribute = this.geometry.attributes[name]
        attribute.touch(0, count * 4 * attribute.size)
      }
    }
  }
}

// seconds a mark stays at least. They cost next to nothing (110 in view: .2 ms), so this is only tidying up
const KEEP = 300

export class Impacts {
  constructor(game) {
    this.game = game
    this.world = game.world
    const renderer = this.renderer = game.renderer
    const low = renderer.tier.low
    this.scars = new Quads(renderer, scarMat(renderer), low ? 60 : 110, 4)
    this.air = new Quads(renderer, flyMat(renderer), low ? 70 : 150, 8)
    this.list = []
    this.fly = []
    this.base = [0, 0]
    this.world.listeners.push((event, loaded) => {
      if (event !== 'load') {
        this.list = this.list.filter(scar => scar.loaded !== loaded)
        this.dirty = true
      }
    })
  }

  // What is drawn first along a line: { pos, normal, layer: its material, distance, color, on: the door or loose
  // piece it belongs to, loaded: the room }
  find(from, v, max) {
    let best = null
    let nearest = max
    const origin = this.renderer.origin
    const rooms = new Set([...this.world.collidersNear(from),
      ...[...this.world.visible].map(id => this.world.rooms.get(id))])
    for (const room of rooms) {
      if (!room?.mesh) continue
      const hit = touch(room, [from[0] - room.origin[0], from[1] - room.origin[1], from[2] - room.origin[2]], v,
        nearest, true)
      if (hit) {
        nearest = hit[0]
        const geometry = room.mesh.geometry
        best = { distance: nearest, normal: hit[1], layer: hit[2], loaded: room, geometry,
          corner: geometry.index.array[hit[3]], at: hit[3] }
      }
    }
    const meshes = []
    for (const part of this.game.parts.live.values()) {
      if (part.mesh.visible) meshes.push([part.mesh, part.loaded, undefined, part.loaded.parts[part.index].ranges[0]])
    }
    for (const door of this.world.doors.values()) {
      if (door.mesh?.visible && door.kind !== 'pane') {
        meshes.push([door.mesh, this.world.rooms.get(door.roomA?.id) || this.world.rooms.get(door.roomB?.id)])
      }
    }
    for (const room of rooms) {
      if (room?.mesh?.visible) {
        for (const paper of room.papers || []) meshes.push([paper, room, MATERIAL.PAPER])
        if (room.water?.visible && room.waterOn) meshes.push([room.water, room, MATERIAL.WATER])
        for (const turn of room.turns) {
          if (turn.look !== 'glass') meshes.push([turn.mesh, room])
        }
      }
    }
    const ray = new Ray(new Vec3(from[0] - origin[0], from[1], from[2] - origin[2]), new Vec3(...v), nearest)
    for (const [mesh, loaded, lamp, amount] of meshes) {
      mesh.updateMatrixWorld()
      const hit = ray.hit(mesh)
      if (hit && hit.distance < nearest) {
        nearest = hit.distance
        const normal = hit.normal.transformDirection(mesh.matrixWorld)
        best = { distance: nearest, normal: [normal.x, normal.y, normal.z],
          layer: lamp ?? Math.round(mesh.geometry.attributes.mat.array[hit.corners[0] * 4]), loaded,
          geometry: mesh.geometry, corner: hit.corners[0], at: amount === undefined ? undefined : amount + hit.index,
          on: lamp ? null : mesh, sheet: lamp === MATERIAL.PAPER ? lamp : undefined }
      }
    }
    if (!best) return null
    if (dot(best.normal, v) > 0) best.normal = best.normal.map(scar => -scar)
    best.pos = alongRay(from, v, nearest)
    const colors = best.geometry.attributes.color.array
    best.color = [0, 1, 2].map(index => colors[best.corner * 4 + index] / 63.75)
    best.kind = stuff(best.layer)
    if (best.layer === MATERIAL.CERAMIC) best.kind = REAL[best.of = this.real(best)]
    return best
  }

  // CERAMIC is only a look: what is it really? What the builder said (ship/made.js), or else moulded plastic
  real(hit) {
    const made = hit.loaded?.made
    if (made && hit.at !== undefined) {
      for (let i = 0; i < made.length; i += 3) {
        if (hit.at >= made[i] && hit.at < made[i + 1]) return made[i + 2]
      }
    }
    return 'plastic'
  }

  // The sound of a blow or a bullet on something that has no ring to it
  dull(of, pos, bar) {
    const audio = this.game.audio
    if (of === 'card') {
      audio.card(pos, bar ? 1 : .7)
    } else {
      audio.plastic(pos, bar ? 1 : .8)
    }
  }

  // bar: a blow and no bullet. Hands back the kind of stuff
  arrive(eye, v, hit, bar) {
    // painted pipes are iron too
    const tube = hit.loaded && !hit.on && !hit.sheet && hit.kind < 2 && this.game.steam.tube(hit.loaded, hit.pos)
    const into = tube && !bar && this.game.steam.pierce(hit.loaded, tube, hit.pos, hit.normal, v, this.game.arms.inHand)
    if (tube) {
      hit.kind = IRON
      hit.solid = 1
      if (bar) this.game.react.knock(hit.loaded, tube, hit.pos)
    }
    const { kind, pos, normal } = hit
    const audio = this.game.audio
    const room = this.world.rooms.get(this.world.current?.id)
    const out = unit(alongRay(normal, alongRay(v, normal, -2 * dot(v, normal)), .55))
    const scar = alongRay(pos, normal, .02)
    const parts = this.game.parts
    const far = hit.distance > 14
    if (kind === IRON) {
      this.sparks(scar, out, bar ? 7 : 16, bar ? .6 : 1)
      if (!bar) this.dust(pos, normal, 1, kind, .5)
    } else if (hit.of === 'plastic') {
      this.dust(pos, normal, 1, kind, .4)
      if (room) parts.burst('pale', room, scar, normal, bar ? 1 : 3, .02)
    } else if (kind === STONE) {
      this.dust(pos, normal, bar ? 2 : 4, kind, bar ? .5 : 1)
      if (room) parts.burst('pale', room, scar, normal, bar ? 2 : 5, .03)
    } else if (kind === WOOD) {
      this.dust(pos, normal, bar ? 1 : 2, kind, .6)
      if (room) parts.burst('sliver', room, scar, normal, bar ? 3 : 7, .03)
    } else if (kind === SOIL) {
      this.dust(pos, normal, 2, kind, .7)
      if (room) parts.burst('clod', room, scar, normal, bar ? 3 : 7, .04)
    } else if (kind === SOFT) this.dust(pos, normal, 1, kind, .5)
    if (!bar) {
      if (plain(hit)) {
        this.dull(hit.of, pos)
      } else if (kind === IRON) {
        audio.ping(pos)
      } else if (kind === STONE) {
        audio.noise(pos, .55, .09, 1500, .6, 'bandpass', .7, .001, 500)
        audio.noise(pos, .16, .3, 3800, .7, 'highpass', .4, .05)
      } else if (kind === WOOD) {
        audio.noise(pos, .6, .05, 900, .8, 'bandpass', .5, .001, 380)
        audio.tone(pos, .3, .08, 190, 90, 'triangle', .4, .001)
      } else if (kind === GLASS) {
        audio.clang(pos, 4, .8)
      } else {
        audio.thud(pos)
      }
    }
    if (kind === WET) {
      this.splash(pos, bar ? 1.3 : 1)
      return kind
    }
    if (kind === GLASS || far && this.renderer.tier.low > 1 || hit.loaded?.room.type === 'tram') return kind
    const scale = plain(hit) ? bar ? .06 : .028 : (bar ? BLOW : HOLE)[kind]
    if (scale) {
      this.mark(hit, plain(hit) && !bar
        ? SOFT
        : bar
        ? kind === IRON ? 5 : 10
        : hit.tank && !hit.tank.in || tube && !into && !bar
        ? 7
        : kind,
        Math.min(scale * (tube && !into && !bar ? .6 : 1) * (.96 + luck.random() * .08), tube ? tube.radius * .8 : 9),
        v)
    }
    return kind
  }

  // Where a line that goes in at hit comes out again: the nearest drawn face on the far side. null: nothing thin
  exit(hit, v) {
    for (const distance of [.03, .07, .15, .3, .5, .72]) {
      const back = this.find(alongRay(hit.pos, v, distance), v.map(scar => -scar), distance - .002)
      if (back && back.distance < distance - .0015) {
        return { ...back, normal: dot(back.normal, v) < 0 ? back.normal.map(scar => -scar) : back.normal,
          thick: distance - back.distance }
      }
    }
    return null
  }

  // out on the other side: the hole is bigger there and most of the dirt flies on with the bullet
  leave(hit, x, v) {
    const { pos, normal, kind } = x
    const parts = this.game.parts
    const loaded = x.loaded
    if (kind === WOOD) {
      this.dust(pos, normal, 2, kind, .7)
      if (loaded) parts.burst('sliver', loaded, alongRay(pos, normal, .02), alongRay(v, [0, .2, 0], 1), 7, .03)
    } else if (kind === STONE) {
      this.dust(pos, normal, plain(x) ? 1 : 2, kind, plain(x) ? .4 : .8)
      if (loaded) parts.burst('pale', loaded, alongRay(pos, normal, .02), v, 3, plain(x) ? .02 : .03)
    } else if (kind === IRON) {
      this.sparks(alongRay(pos, normal, .02), v, 5, .8)
    } else {
      this.dust(pos, normal, 1, kind, .5)
    }
    if (kind < 5) this.mark(x, plain(x) ? SOFT : kind, (plain(x) ? .028 : HOLE[kind] || .03) * 1.35, v)
  }

  // Water struck by something: a crown of drops, a jet out of the middle once the hole closes, rings that run out over
  // it. pow: 1 a bullet, .2 a case, 2 himself
  splash(pos, pow = 1, quiet) {
    const fly = this.fly
    const room = () => fly.length < this.air.max
    const low = this.renderer.tier.low
    const audio = this.game.audio
    const center = [.62, .72, .76]
    const scale = Math.sqrt(pow)
    const count = Math.round((low ? 9 : 18) * Math.min(1.4, scale))
    this.ring(pos, scale)
    if (pow > .5) this.ring(pos, scale * .65, .26)
    for (let i = 0; i < count && room(); i++) {
      const angle = i / count * 6.283 + luck.random() * .3
      const speed = (.35 + luck.random() * .75) * scale
      const u = (1.1 + luck.random() * 1.5) * scale
      this.run([pos[0] + Math.cos(angle) * .03 * scale, pos[1] + .005, pos[2] + Math.sin(angle) * .03 * scale], [
        Math.cos(angle) * speed,
        u,
        Math.sin(angle) * speed
      ], u / 4.9, center, (.005 + luck.random() * .006) * scale, .75)
    }
    if (pow > .5) {
      for (let i = 0; i < (low ? 3 : 6) && room(); i++) {
        const u = (2.6 + i * .28) * scale
        this.run([pos[0] + swing() * .01, pos[1], pos[2] + swing() * .01], [swing() * .12, u, swing() * .12], u / 4.9,
          center, .009 * scale, .62)
      }
      this.mist(alongRay(pos, [0, 1, 0], .07), [0, .5, 0], [.72, .78, .8], .05 * scale, .45, .13, .45)
    }
    // and the drops come down again
    if (quiet) return
    const v = Math.min(1, scale)
    audio.noise(pos, .5 * v, .12 + .1 * scale, 1100, .7, 'bandpass', .6, .002, 420)
    audio.tone(pos, .28 * v, .12, 420 / scale, 170 / scale, 'sine', .5, .002)
    if (pow > .5) {
      after(() => audio.noise(pos, .16 * v, .45, 2600, .8, 'bandpass', .5, .12, 3400), 330)
    }
  }

  // something ripe has burst: drops in its own colour, no light in them any more
  juice(pos, v, tint, pow) {
    const brightest = Math.max(...tint, 1)
    const color = tint.map(x => .08 + .5 * x / brightest)
    for (let i = 0, index = (this.renderer.tier.low ? 8 : 16) * pow | 0; i < index && this.fly.length < this.air.max;
      i++)
    {
      this.run([pos[0] + swing() * .02, pos[1] + swing() * .02, pos[2] + swing() * .02], [v[0] * .9 + swing() * 1.1,
        .5 + luck.random() * 1.5, v[2] * .9 + swing() * 1.1], .4 + luck.random() * .4, color,
        .004 + luck.random() * .006, .8)
    }
    this.mist(pos, [v[0] * .2, .15, v[2] * .2], color, .03 * pow, .5, .16, .25)
  }

  ring(pos, strength, wait = 0) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ kind: 5, pos: [pos[0], pos[1] + .004, pos[2]], velocity: [0, 0, 0], time: -wait,
        lasts: 1.1 + .5 * strength, id: luck.random(), size: .03 * strength, grows: .42 * strength,
        color: [.75, .85, .88], opacity: .34 * Math.min(1, strength) })
    }
  }

  // his own legs in it: rings with every step, spray when he runs, and a proper splash when he drops in
  wade(dt) {
    const player = this.game.player
    const surf = player.surf
    const deep = surf === undefined ? 0 : surf - player.pos[1]
    if (deep > .04) {
      if (this.dry > .25 && (player.velocity[1] < -2 || this.dive > 2)) {
        this.splash([player.pos[0], surf, player.pos[2]], Math.min(2.6, 1 + deep))
      }
      this.dry = 0
      const distance = Math.hypot(player.velocity[0], player.velocity[2])
      if (distance > .35 && (this.leg = (this.leg || 0) - dt * distance) < 0) {
        this.leg = .62
        const damp = player.swim ? .5 : .12
        const scar = [player.pos[0] + player.velocity[0] / distance * damp + swing() * .12, surf,
          player.pos[2] + player.velocity[2] / distance * damp + swing() * .12]
        distance > 2.4 && !player.swim ? this.splash(scar, .5, true) : this.ring(scar, .8)
      }
    } else {
      this.dry = (this.dry || 0) + dt
    }
    this.dive = Math.max(0, -player.velocity[1])
  }

  // one thin wisp
  mist(pos, velocity, color, size, thick, opacity, grows) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ kind: 1, pos: [...pos], velocity, time: 0, lasts: thick * (.7 + luck.random() * .6),
        id: luck.random(), size, grows, color, opacity })
    }
  }

  flame(pos, velocity, size, lasts) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ kind: 4, pos: [...pos], velocity, time: 0, lasts, id: luck.random(), size, grows: size * 1.6 })
    }
  }

  // a bit of something that runs out of a hole
  run(pos, velocity, lasts, color, size, opacity) {
    if (this.fly.length < this.air.max) {
      this.fly.push({ kind: 3, pos, velocity, time: 0, lasts, id: luck.random(), size, color, opacity })
    }
  }

  soot(hit, scale) {
    if (hit && !hit.on && hit.kind < 3) this.mark(hit, 6, scale, [0, 0, 0])
  }

  puff(from, dir, color, many, scale) {
    for (let i = 0; i < many && this.fly.length < this.air.max; i++) {
      this.fly.push({ kind: 1, pos: alongRay(from, dir, .04), velocity: dir.map(scar =>
        scar * (.2 + luck.random() * .5) * scale + swing() * .2
      ), time: 0, lasts: 1.4 + luck.random() * 1.6, id: luck.random(), size: (.06 + luck.random() * .06) * scale,
        grows: .5 * scale, color, opacity: .4 })
    }
  }

  // lies flat on what was hit, a little in front of it. Near an edge it would hang over: a bullet hole keeps its size
  // there and loses what lies round it (`cut`), anything else is drawn smaller
  mark(struck, kind, scale, v) {
    const { pos, normal } = struck
    let u = Math.abs(normal[1]) > .9
      ? unit(cross(normal, [luck.random() + .1, 0, swing()]))
      : unit(cross([0, 1, 0], normal))
    let dir = cross(normal, u)
    if (kind === 5 || kind === 10 || kind === 1 || kind === 0) {
      const angle = kind === 5 || kind === 10 ? .5 + swing() * .4 : luck.random() * 6.3
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      ;[u, dir] = [u.map((x, i) => x * cosine + dir[i] * sine), dir.map((x, i) => x * cosine - u[i] * sine)]
    }
    const flat = kind === 5 || kind === 10 ? .55 : 1
    let cut = 0
    if (struck.loaded && !struck.on && !struck.sheet) {
      for (const [sideA, sideB] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const distance = kind === 8 || kind === 9 ? .3 : .7
        const corner = alongRay(
          alongRay(alongRay(pos, u, scale * sideA * distance), dir, scale * sideB * distance * flat),
          normal,
          .03
        )
        const hit = touch(struck.loaded, corner.map((x, i) => x - struck.loaded.origin[i]), normal.map(x => -x), .06,
          true)
        if (!hit || Math.abs(hit[0] - .03) > .006) {
          scale *= .5
          cut = +(kind < 5 || kind === 7)
          break
        }
      }
    }
    const scar = { pos, normal, across: u.map(x => x * scale), up: dir.map(x => x * scale * flat), kind, cut,
      id: luck.random(), color: struck.color, loaded: struck.loaded, on: struck.on }
    if (struck.on) {
      const matrix = struck.on.matrixWorld.clone().invert()
      const origin = this.renderer.origin
      const localPoint = new Vec3(pos[0] - origin[0], pos[1], pos[2] - origin[2]).applyMatrix4(matrix)
      scar.localPoint = localPoint
      const turn = new Mat4().extractRotation(matrix)
      scar.localNormal = new Vec3(...scar.normal).applyMatrix4(turn)
      scar.localAcross = new Vec3(...scar.across).applyMatrix4(turn)
      scar.localUp = new Vec3(...scar.up).applyMatrix4(turn)
    }
    scar.time = this.lasts || 0
    if (this.list.length >= this.scars.max) {
      const i = this.list.findIndex(corner => !this.seen(corner))
      this.list.splice(Math.max(0, i), 1)
    }
    this.list.push(scar)
    this.dirty = true
  }

  seen(scar) { // could he be looking at this mark?
    if (scar.loaded && !scar.loaded.mesh.visible) return false
    const camera = this.renderer.camera
    const origin = this.renderer.origin
    const elements = camera.matrixWorld.elements
    const v = [scar.pos[0] - origin[0] - elements[12], scar.pos[1] - elements[13],
      scar.pos[2] - origin[2] - elements[14]]
    const distance = Math.hypot(...v)
    return distance < 1 || -(v[0] * elements[8] + v[1] * elements[9] + v[2] * elements[10]) > distance * .3
  }

  // white hot, thrown off the metal, cooling as they fall, and some of them bounce
  sparks(pos, v, count, pow = 1) {
    for (let i = 0; i < count && this.fly.length < this.air.max; i++) {
      const scale = (1.2 + luck.random() ** 2 * 7) * pow
      const dir = unit([v[0] + swing() * .75, v[1] + swing() * .75 + .15, v[2] + swing() * .75])
      this.fly.push({ kind: 0, pos: [...pos], velocity: dir.map(scar => scar * scale), time: 0,
        lasts: .12 + luck.random() ** 2 * .75, id: luck.random(), size: .7 + luck.random() * .8, floor: undefined })
    }
  }

  dust(pos, dir, share, life, scale) {
    for (let i = 0; i < share && this.fly.length < this.air.max; i++) {
      this.fly.push({ kind: 1, pos: alongRay(pos, dir, .03 + i * .03 * scale), velocity: dir.map(scar =>
        scar * (.15 + luck.random() * .7) * scale + swing() * .16
      ), time: 0, lasts: (.6 + luck.random() * .9) * (.6 + scale * .4), id: luck.random(),
        size: (.05 + luck.random() * .05) * scale, grows: .3 * scale, color: DUST[life],
        opacity: life === SOFT ? .25 : life === IRON ? .16 : .42 })
    }
  }

  muzzle(pos, dir, scale) {
    this.fly.push({ kind: 2, pos: alongRay(pos, dir, .05 * scale), velocity: [0, 0, 0], time: 0, lasts: .045,
      id: luck.random(), size: .13 * scale }, { kind: 2, pos: alongRay(pos, dir, .16 * scale), velocity: [0, 0, 0],
      time: 0, lasts: .035, id: luck.random(), size: .085 * scale })
    if (this.fly.length < this.air.max - 2) {
      this.fly.push({ kind: 1, pos: alongRay(pos, dir, .06), velocity: alongRay(dir.map(v => v * .8), [0, .22, 0], 1),
        time: 0, lasts: .9 + luck.random() * .5, id: luck.random(), size: .02, grows: .22, color: [.62, .62, .62],
        opacity: .13 })
    }
  }

  update(dt) {
    this.wade(dt)
    const origin = this.renderer.origin
    const fly = this.fly
    const camera = this.renderer.camera
    for (const puff of fly) {
      puff.time += dt
      if (puff.kind === 3) {
        puff.velocity[1] -= 9.8 * dt
        puff.pos = alongRay(puff.pos, puff.velocity, dt)
      } else if (puff.kind === 0) {
        puff.velocity[1] -= 9.8 * dt
        const damp = Math.exp(-dt * 1.6)
        puff.velocity = puff.velocity.map(v => v * damp)
        puff.pos = alongRay(puff.pos, puff.velocity, dt)
        if (puff.floor === undefined) {
          const [distance] = this.world.ray(puff.pos, [0, -1, 0], 5)
          puff.floor = distance < 4.9 ? puff.pos[1] - distance : -1e9
        }
        if (puff.pos[1] < puff.floor + .004) {
          puff.pos[1] = puff.floor + .004
          puff.velocity = [puff.velocity[0] * .6, Math.abs(puff.velocity[1]) * .35, puff.velocity[2] * .6]
        }
      } else if (puff.kind === 1) {
        const damp = Math.exp(-dt * 3.2)
        puff.velocity = puff.velocity.map(v => v * damp)
        puff.velocity[1] += (puff.color === DUST[1] ? -.05 : .06) * dt
        puff.pos = alongRay(puff.pos, puff.velocity, dt)
      } else if (puff.time > 0) {
        puff.pos = alongRay(puff.pos, puff.velocity, dt)
        if (puff.grows) puff.size += puff.grows * dt
      }
    }
    if (fly.length) this.fly = fly.filter(puff => puff.time < puff.lasts)
    const count = this.fly.length
    if (count || this.air.mesh.visible) {
      const right = new Vec3(1, 0, 0).applyQuaternion(camera.quaternion).toArray()
      const innerUp = new Vec3(0, 1, 0).applyQuaternion(camera.quaternion).toArray()
      const from = [camera.position.x, camera.position.y, camera.position.z]
      this.fly.slice(0, this.air.max).forEach((puff, i) => {
        const dir = [puff.pos[0] - origin[0], puff.pos[1], puff.pos[2] - origin[2]]
        const life = Math.max(0, puff.time / puff.lasts)
        if (puff.kind === 5) {
          this.air.put(i, dir, [puff.size, 0, 0], [0, 0, puff.size], [0, 1, 0], [5, puff.id,
            puff.time > 0 ? puff.opacity * (1 - life) ** 1.3 : 0, life], puff.color)
        } else if (puff.kind === 0) {
          const first = unit(puff.velocity)
          const to = alongRay(from, dir, -1)
          const distance = Math.hypot(...to)
          const halfLong = Math.max(.004, Math.min(.16, Math.hypot(...puff.velocity) * .016))
          const across = unit(cross(first, to))
          const heat = (1 - life) ** 1.3
          const up =
            Math.max(.0013, distance * (this.renderer.tier.low > 1 ? .004 : this.renderer.tier.low ? .0024 : .0017)) *
            puff.size
          this.air.put(i, alongRay(dir, first, -halfLong), first.map(v => v * halfLong), across.map(v => v * up),
            innerUp, [
            0,
            puff.id,
            1,
            0
          ], [24 * heat + .9, 15 * heat ** 1.6 + .12, 8 * heat ** 3])
        } else if (puff.kind === 3) {
          const first = unit(puff.velocity)
          const to = alongRay(from, dir, -1)
          const distance = Math.hypot(...to)
          const halfLong = Math.max(.03, Math.hypot(...puff.velocity) * .03)
          const across = unit(cross(first, to))
          const size = Math.max(puff.size, distance * .0022)
          this.air.put(i, dir, first.map(v => v * halfLong), across.map(v => v * size), innerUp, [1, puff.id,
            puff.opacity, 0], puff.color)
        } else {
          const scale = puff.kind === 1
            ? puff.size + puff.grows * (1 - Math.exp(-puff.time * 2.6))
            : puff.size * (.8 + .4 * life)
          const hit = puff.id * 6.3
          const cosine = Math.cos(hit) * scale
          const sine = Math.sin(hit) * scale
          this.air.put(i, dir, right.map((v, index) => v * cosine + innerUp[index] * sine), innerUp.map((v, index) =>
            v * cosine - right[index] * sine
          ), innerUp, [puff.kind, puff.id, puff.kind === 1
            ? puff.opacity * Math.min(1, puff.time * 14) * (1 - life) ** 1.4
            : puff.kind === 4
            ? (1 - life) ** .7
            : 1, life], puff.color || [1, 1, 1])
        }
      })
      this.air.done(Math.min(count, this.air.max))
    }
    // never before his eyes. Holes in glass are not in here, those stay (owner)
    this.lasts = (this.lasts || 0) + dt
    if ((this.old = (this.old || 0) + dt) > 3) {
      this.old = 0
      const count = this.list.length
      this.list = this.list.filter(scar => this.lasts - scar.time < KEEP || this.seen(scar))
      if (this.list.length < count) this.dirty = true
    }
    let turn = false
    if (!this.list.length && this.scars.mesh.visible) this.dirty = true
    for (const scar of this.list) {
      if (scar.on) {
        const elements = scar.on.matrixWorld.elements
        const sum = elements[12] * 7 + elements[13] * 3 + elements[14] + elements[0] * 5 + elements[8] +
          (scar.on.visible ? 50 : 0) + origin[0] + origin[2]
        if (sum !== scar.sum) {
          scar.sum = sum
          turn = true
        }
      }
    }
    if (this.dirty || turn) {
      this.dirty = false
      this.base = [origin[0], origin[2]]
      let facing = 0
      const point = (v, matrixWorld) => v.clone().transformDirection(matrixWorld).multiplyScalar(v.length()).toArray()
      for (const scar of this.list) {
        let { pos, normal, across, up } = scar
        pos = [pos[0] - origin[0], pos[1], pos[2] - origin[2]]
        if (scar.on) {
          if (!scar.on.visible || !scar.on.parent) continue
          const matrixWorld = scar.on.matrixWorld
          pos = scar.localPoint.clone().applyMatrix4(matrixWorld).toArray()
          normal = point(scar.localNormal, matrixWorld)
          across = point(scar.localAcross, matrixWorld)
          up = point(scar.localUp, matrixWorld)
        }
        this.scars.put(facing++, alongRay(pos, normal, .0016), across, up, normal, [scar.kind, scar.id, 1, scar.cut],
          scar.color)
      }
      this.scars.done(facing)
    }
    this.scars.mesh.position.set(this.base[0] - origin[0], 0, this.base[1] - origin[2])
  }
}
