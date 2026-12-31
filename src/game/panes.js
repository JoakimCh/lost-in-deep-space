// The glass in the windows between a corridor and a room. A window has two panes, left and right of the post, and each
// is whole (0), cracked (1), broken with teeth left in the frame (2) or knocked
// clean (3). How it was found follows from its place and from the state of the two rooms; what he did to it is in
// save.glass[key][half] = [state, x, y, wiped, wiped ...]. Everything here is
// measured in the frame of the window: x along the wall, y up from the deck, z through it.
import { Mesh } from '../lib/things.js'
import { glassMat } from '../render/glass.js'
import { conditionOf, wetRoom } from '../ship/plan.js'
import { panesOf } from '../ship/layout.js'
import { toGeometry } from '../render/shape.js'
import { diceFor, chanceOf, numberOf } from '../lib/chance.js'

const BOTTOM = .95
const TOP = 2.25
const NEAR = .018
const FAR_SIDE = 1.21
const WALL = { kept: 0, worn: 1, green: 2, foul: 3 }
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
// by condition: how dirty, how often cracked, how often gone
const FILM = [[.02, .1], [.15, .45], [.35, .7], [.55, .95]]
const CRACK = [0, .07, .12, .2]
const GONE = [0, .06, .12, .26]
const deep = room => room?.type === 'corridor' ? room.main ? .42 : .6 : .2

class Sheet {
  constructor() {
    this.points = []
    this.normals = []
    this.uvs = []
    this.corners = []
  }

  poly(points, normal, uvs) {
    const first = this.points.length / 3
    points.forEach((pos, index) => {
      this.points.push(...pos)
      this.normals.push(normal[0] * 127, normal[1] * 127, normal[2] * 127, 0)
      this.uvs.push(...uvs[index])
    })
    for (let j = 2; j < points.length; j++) this.corners.push(first, first + j - 1, first + j)
  }

  // a broken edge, or a crack: light catches in it
  line(from, to, width, grime, uvOf, normal) {
    const dx = to[0] - from[0]
    const dy = to[1] - from[1]
    const distance = Math.hypot(dx, dy) || 1
    const x = -dy / distance * width / 2
    const y = dx / distance * width / 2
    this.poly([uvOf([from[0] - x, from[1] - y]), uvOf([to[0] - x, to[1] - y]), uvOf([to[0] + x, to[1] + y]),
      uvOf([from[0] + x, from[1] + y])], normal, Array(4).fill([0, 2 + grime]))
  }

  done() {
    const count = this.points.length / 3
    return toGeometry({ pos: new Float32Array(this.points), nor: new Int8Array(this.normals),
      uv: new Float32Array(this.uvs), col: new Uint8Array(count * 4).fill(255), mat: new Uint8Array(count * 4),
      idx: new Uint32Array(this.corners), rare: [] })
  }
}

export class Panes {
  constructor(game) {
    this.game = game
    this.world = game.world
    this.renderer = game.renderer
    this.time = 0
    this.due = []
    this.world.gaps = new Map()
    this.world.listeners.push((event, loaded) => {
      if (event === 'load') this.load(loaded)
    })
  }

  // ---- how it stands
  worst(pane) {
    return Math.max(...[pane.roomA, pane.roomB].map(room => room ? WALL[conditionOf(room)] ?? 1 : 0))
  }

  // before anybody touched it. A room that was sealed has all its glass, or it would not have been sealed
  first(pane, half) {
    const number = numberOf('pane', ...pane.key.match(/-?\d+/g).map(Number), pane.axis === 'x' ? 1 : 2)
    const state = this.worst(pane)
    const chance = chanceOf('hole', number, half)
    const x = (NEAR + .2 + chanceOf('hole across', number, half) * .8) * (half ? 1 : -1)
    const y = BOTTOM + .25 + chanceOf('hole up', number, half) * .8
    return [
      pane.roomA?.sealed || pane.roomB?.sealed
        ? 0
        : chance < GONE[state]
        ? chanceOf('hole kind', number, half) < .25 ? 3 : 2
        : chance < GONE[state] + CRACK[state]
        ? 1
        : 0,
      x,
      y
    ]
  }

  of(pane, half) {
    return this.game.save.glass?.[pane.key]?.[half] || (pane.was ||= [0, 1].map(end => this.first(pane, end)))[half]
  }

  set(pane, half, v) {
    const glass = this.game.save.glass ||= {}
    ;(glass[pane.key] ||= [0, 0])[half] = v
    const keys = Object.keys(glass)
    if (keys.length > 200) delete glass[keys[0]]
    this.apply(pane)
    this.draw(pane)
  }

  load(loaded) {
    for (const pane of panesOf(loaded.room)) {
      const door = this.world.doors.get(pane.key)
      if (!door) continue
      this.apply(door)
      if (!door.mesh) {
        this.world.soon(loaded, () => {
          if (this.world.doors.get(door.key) === door && !door.mesh) this.draw(door)
        })
      }
    }
  }

  apply(thisPane) { // what is gone stops nothing: not a shot, not a sound
    for (const end of [0, 1]) this.solid(thisPane, end, this.of(thisPane, end)[0] < 2)
    thisPane.out = this.of(thisPane, 0)[0] > 1 || this.of(thisPane, 1)[0] > 1
    if (thisPane.out) {
      for (const nearRoom of [thisPane.roomA, thisPane.roomB]) {
        const room = nearRoom && this.world.rooms.get(nearRoom.id)
        for (const pane of room?.panes || []) {
          if (pane.key === thisPane.key && pane.blind) {
            const index = room.mesh.geometry.index
            index.array.fill(0, ...pane.blind)
            index.touch()
            pane.blind = null
          }
        }
      }
    } /* the blind came down with it */
    if (!thisPane.roomA || !thisPane.roomB) return
    for (const [here, beyond] of [[thisPane.roomA, thisPane.roomB], [thisPane.roomB, thisPane.roomA]]) {
      const gap = this.world.gaps.get(here.id) || []
      if (thisPane.out && !gap.includes(beyond)) this.world.gaps.set(here.id, [...gap, beyond])
    }
  }

  solid(thisPane, half, on) { // the boxes that stand for the glass, one in each of the two rooms
    for (const nearRoom of [thisPane.roomA, thisPane.roomB]) {
      const room = nearRoom && this.world.rooms.get(nearRoom.id)
      if (!room?.panes) continue
      for (const pane of room.panes) {
        if (pane.key === thisPane.key) {
          for (const i of pane.at) {
            const boxes = room.colliders
            const keep = pane.keep ||= {}
            const colliders = keep[i] ||= boxes.slice(i, i + 6)
            const place = this.into(thisPane, [(colliders[0] + colliders[3]) / 2 + room.origin[0], room.origin[1],
              (colliders[2] + colliders[5]) / 2 + room.origin[2]])
            if (place[0] > 0 === !!half) on ? boxes.set(colliders, i) : boxes.fill(-99, i, i + 6)
          }
        }
      }
      if (room.around) room.around.of = null
    }
  }

  into(pane, pos) {
    const x = pos[0] - pane.pos[0]
    const z = pos[2] - pane.pos[2]
    return pane.axis === 'x' ? [-z, pos[1] - pane.pos[1], x] : [x, pos[1] - pane.pos[1], z]
  }

  from(pane, point) {
    return pane.axis === 'x'
      ? [pane.pos[0] + point[2], pane.pos[1] + point[1], pane.pos[2] - point[0]]
      : [pane.pos[0] + point[0], pane.pos[1] + point[1], pane.pos[2] + point[2]]
  }

  // ---- its shape
  draw(pane) {
    const sheet = new Sheet()
    const state = this.worst(pane)
    const number = numberOf('film much', ...pane.key.match(/-?\d+/g).map(Number), 388)
    const film = FILM[state][0] + chanceOf('film', number) * (FILM[state][1] - FILM[state][0])
    const low = this.renderer.tier.low
    for (const end of [0, 1]) {
      this.half(sheet, pane, end, film, state === 2 || state === 3 && chanceOf('film full height', number) < .4 ? 4 : 2,
        low, diceFor('film edge', number, end))
    }
    if (pane.mesh && !sheet.corners.length) {
      pane.mesh.geometry.dispose()
      pane.mesh.removeFromParent()
      pane.mesh = undefined
    } /* both halves knocked clean: nothing left to draw. A shape without corners stopped every picture (builds 266 to 291) */
    if (!sheet.corners.length) return
    if (pane.mesh) {
      pane.mesh.geometry.dispose()
      pane.mesh.geometry = sheet.done()
      return
    }
    const mesh = pane.mesh = new Mesh(sheet.done(), glassMat(this.renderer))
    mesh.shadowless = true
    mesh.renderOrder = 6
    mesh.visible = false
    if (pane.axis === 'x') mesh.rotation.y = Math.PI / 2
    this.world.group.add(mesh)
    this.world.place(pane)
  }

  half(geo, pane, half, film, tint, low, dice) {
    const [stage, cx, cy, ...cracks] = this.of(pane, half)
    const left = half ? NEAR : -FAR_SIDE
    const right = half ? FAR_SIDE : -NEAR
    const normal = [0, 0, 1]
    const flat = pos => [pos[0], pos[1], 0]
    const width = low > 1 ? .007 : low ? .0036 : .0022
    // whole: a net of squares, each corner as dirty as its place, thickest at the rim. Where a sleeve went over it, one
    // can see through
    if (stage < 2) {
      // most of all in the corners, where no cloth gets
      const count = 10
      const innerRows = 11
      const columns = Array.from({ length: count + 1 }, (_, i) => left + (right - left) * (i / count))
      const rows = Array.from({ length: innerRows + 1 }, (_, i) => BOTTOM + (TOP - BOTTOM) * (i / innerRows))
      const grimeAt = (i, j) => {
        const x = columns[i]
        const y = rows[j]
        const edge = Math.min(x - left, right - x, y - BOTTOM, TOP - y)
        const nearEdge = clamp(1 - Math.hypot(Math.min(x - left, right - x), Math.min(y - BOTTOM, TOP - y) * .8) / .42,
          0, 1)
        let grime = film * (.7 + .3 * chanceOf('film on the pane', i, j, half)) * (1.15 - .3 * (y - BOTTOM)) *
          (.82 + .6 * nearEdge * nearEdge)
        for (let index = 0; index < cracks.length; index += 2) {
          grime *= clamp((Math.hypot((x - cracks[index]) * .8, y - cracks[index + 1]) - .1) / .17, .06, 1)
        }
        return [tint + clamp(grime, 0, .98), Math.min(1, edge / .3)]
      }
      for (let j = 0; j < innerRows; j++) {
        for (let i = 0; i < count; i++) {
          geo.poly([flat([columns[i], rows[j]]), flat([columns[i + 1], rows[j]]), flat([columns[i + 1], rows[j + 1]]),
            flat([columns[i], rows[j + 1]])], normal, [
            grimeAt(i, j),
            grimeAt(i + 1, j),
            grimeAt(i + 1, j + 1),
            grimeAt(i, j + 1)
          ])
        }
      }
    }
    if (stage === 3 || !stage) return
    const count = 11
    const angles = Array.from({ length: count }, (_, i) => (i + dice.between(.1, .9)) / count * 2 * Math.PI)
    const rim = angle => {
      const cosine = Math.cos(angle)
      const sine = Math.sin(angle)
      return Math.min(cosine > 0 ? (right - cx) / cosine : (left - cx) / cosine,
        sine > 0 ? (TOP - cy) / sine : (BOTTOM - cy) / sine)
    }
    const around = (angle, radius) => [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]
    // cracks run out from the blow, bend a little on the way, and a few cross over from one to the next
    if (stage === 1) {
      const bend = angles.map(angle => angle + dice.between(-.12, .12))
      const chip = Array.from({ length: 9 }, (_, i) => around(i / 9 * 2 * Math.PI, dice.between(.012, .03)))
      if (Math.round(Math.abs(cx) * 1000) % 10 !== 1) {
        chip.forEach((corner, i) => geo.line(corner, chip[(i + 1) % 9], width * 1.6, .95, flat, normal))
      }
      angles.forEach((time, i) => {
        const rimAt = rim(time)
        const middle = around(bend[i], rim(bend[i]) * .5)
        geo.line(around(time, .01), middle, width * 1.3, .85, flat, normal)
        if (dice.chance(.8)) geo.line(middle, around(time, rimAt), width, .6, flat, normal)
        for (const place of [.16, .42]) {
          if (dice.chance(.7)) {
            const u = angles[(i + 1) % count]
            const crackAt = (time, j) => {
              const outline = rim(time) * place
              return place < .3
                ? around(time * .7 + bend[j] * .3, outline)
                : around(time * .16 + bend[j] * .84, outline)
            }
            geo.line(crackAt(time, i), crackAt(u, (i + 1) % count), width * .9, .6, flat, normal)
          }
        }
      })
      return
    }
    // teeth in the frame: their foot on the rim, corners filled, their points towards where the blow fell
    const edgeTint = grime => [tint + film * .7, grime]
    const corners = [[left, BOTTOM], [right, BOTTOM], [right, TOP], [left, TOP]].map(
      point => [Math.atan2(point[1] - cy, point[0] - cx), point]
    )
    angles.sort((a, b) => a - b)
    for (let i = 0; i < count; i++) {
      const moment = angles[i]
      const u = angles[(i + 1) % count] + (i === count - 1 ? 2 * Math.PI : 0)
      if (dice.chance(.12)) continue
      const time = moment + (u - moment) * dice.between(.25, .75)
      const tip = around(time, Math.max(.05, rim(time) - dice.between(.06, .13) - dice.random() ** 2 * .42))
      const between = corners.map(([x, part]) => [x < moment ? x + 2 * Math.PI : x, part]).filter(([x]) =>
        x > moment && x < u
      ).sort((a, b) => a[0] - b[0]).map(entry => entry[1])
      const outline = [around(moment, rim(moment)), ...between, around(u, rim(u))]
      geo.poly([tip, ...outline].map(flat), normal, [edgeTint(.9), ...outline.map(() => edgeTint(.2))])
      geo.line(outline[0], tip, width * 1.4, .9, flat, normal)
      geo.line(tip, outline[outline.length - 1], width * 1.4, .9, flat, normal)
    }
    if (pane.fall) return // still on its way down
    for (const side of [1, -1]) {
      const room = this.side(pane, side)
      const thick = deep(room)
      const wet = wetRoom(room)
      for (let i = low ? 12 : 20; i--;) {
        const sill = i % 5 === 0
        const x = dice.between(left - .05, right + .05)
        const z = side * (sill ? dice.between(.03, thick) : thick + .06 + dice.random() ** 1.7 * 1.1)
        const y = sill ? BOTTOM + .012 : .024
        const toothWide = dice.between(.018, .06) * (sill ? .7 : 1)
        const angle = dice.between(0, 6.3)
        const point = [0, 2.1 + dice.between(-.5, .5), 4.2 + dice.between(-.5, .5)].map(v => {
          const length = toothWide * dice.between(.5, 1.2)
          return [x + Math.cos(angle + v) * length, z + Math.sin(angle + v) * length]
        })
        const lying = pos => [pos[0], y, pos[1]]
        if (wet && !sill) continue
        geo.poly(point.map(lying), [0, 1, 0], point.map(() => [0, 2.22]))
        if (low < 2) {
          for (let j = 0; j < 3; j++) geo.line(point[j], point[(j + 1) % 3], .0035, .7, lying, [0, 1, 0])
        }
      }
    }
  }

  // the room on the +z side of the window, or on the other
  side(pane, side) {
    const x = pane.axis === 'x' ? 0 : 2
    const mid = roomA => (x ? roomA.cz + roomA.depth / 2 : roomA.cx + roomA.width / 2) * 4
    return mid(pane.roomA) - pane.pos[x] > 0 === side > 0 ? pane.roomA : pane.roomB
  }

  // ---- what he does to it
  meets(pos, dir, max, wall) { // the first whole pane on a line, if it is the glass that stopped it
    let best = null
    for (const door of this.world.doors.values()) {
      if (door.kind !== 'pane' || !door.roomA || !door.roomB) continue
      const from = this.into(door, pos)
      const to = this.into(door, [pos[0] + dir[0], pos[1] + dir[1], pos[2] + dir[2]])
      const v = to.map((x, i) => x - from[i])
      const distance = -from[2] / (v[2] || 1e-9)
      if (distance < 0 || distance > max || best && distance > best.distance ||
        wall !== undefined && Math.abs(distance - wall) * Math.abs(v[2]) > .68)
      {
        continue
      }
      const x = from[0] + v[0] * distance
      const y = from[1] + v[1] * distance
      const half = x > 0 ? 1 : 0
      if (Math.abs(x) < NEAR + .01 || Math.abs(x) > FAR_SIDE || y < BOTTOM || y > TOP || this.of(door, half)[0] > 2) {
        continue
      }
      best = { door, half, distance, x, y }
    }
    return best
  }

  // a blow with the bar: the first cracks it, the next one takes it out, and one more clears the teeth out of the frame
  blow(struck, v) {
    const { door, half } = struck
    const marks = this.of(door, half)
    const game = this.game
    const audio = game.audio
    const pos = this.from(door, [struck.x, struck.y, 0])
    if (marks[0] === 0) {
      this.set(door, half, [1, +(+struck.x.toFixed(2) + (struck.x < 0 ? -.001 : .001)).toFixed(3), +struck.y.toFixed(2),
        ...marks.slice(3)]) /* the odd thousandth says: a blow, not a bullet */
      audio.clang(pos, 3.1, .6)
      audio.noise(pos, .4, .09, 4200, .7, 'highpass', .5, .001)
      this.flakes(pos, v, 4)
      return { loud: 14 }
    }
    if (marks[0] === 2) {
      this.clean(door, half, v, pos)
      return { loud: 9 }
    }
    this.shatter(door, half, v)
    return { loud: 20 }
  }

  // the teeth out of the frame
  clean(pane, half, v, pos) {
    const marks = this.of(pane, half)
    this.set(pane, half, [3, marks[1], marks[2]])
    this.game.audio.smash(pos, false)
    this.flakes(this.from(pane, [half ? .6 : -.6, BOTTOM + .1, 0]), v, 14, 1)
  }

  shatter(pane, half, v) {
    const game = this.game
    const marks = this.of(pane, half)
    const pos = this.from(pane, [marks[1], marks[2], 0])
    pane.fall = 1
    this.set(pane, half, [2, marks[1], marks[2]])
    this.due.push([this.time + .55, () => {
      pane.fall = 0
      if (this.world.doors.get(pane.key) === pane) this.draw(pane)
    }])
    game.audio.shatter(pos)
    for (const y of [1.2, 1.6, 2]) {
      for (const x of [.35, .85]) this.flakes(this.from(pane, [half ? x : -x, y, 0]), v, 7, .5)
    }
    game.uproar = Math.max(game.uproar || 0, .8)
    game.shake = Math.max(game.shake, .12)
    game.tally('panes')
    if (!game.save.felt.pane) {
      game.save.felt.pane = 1
      game.ui.say(
        'It holds, and holds, and then it is all over the floor. Everything on this deck knows where you are.',
        7
      )
    }
  }

  flakes(pos, v, count, size = .1) {
    const room = this.world.rooms.get(this.world.current?.id)
    if (room) this.game.parts.burst('glass', room, pos, v, count, size)
  }

  // a bullet goes through: the first leaves a hole and cracks, the second takes the pane out, and one more the teeth
  // that are left (owner). Hands back how to put up again what still stands
  shot(from, dir) {
    const lids = this.game.shards.aside()
    const up = []
    {
      const struck = this.meets(from, dir, this.world.ray(from, dir, 40)[0])
      if (struck && this.of(struck.door, struck.half)[0] === 2 && !struck.door.fall) {
        this.clean(struck.door, struck.half, dir, this.from(struck.door, [struck.x, struck.y, 0]))
      }
    }
    for (let i = 0; i < 4; i++) {
      const [wall] = this.world.ray(from, dir, 40)
      const struck = this.meets(from, dir, 40, wall)
      if (!struck) break
      const marks = this.of(struck.door, struck.half)
      if (marks[0] > 1) break
      if (marks[0]) {
        this.shatter(struck.door, struck.half, dir)
      } else {
        this.set(struck.door, struck.half, [1, +struck.x.toFixed(2), +struck.y.toFixed(2), ...marks.slice(3)])
        const pos = this.from(struck.door, [struck.x, struck.y, 0])
        this.game.audio.smash(pos, false)
        this.flakes(pos, dir, 5)
        this.solid(struck.door, struck.half, false)
        up.push(struck)
      }
    }
    return () => {
      lids()
      for (const struck of up) this.solid(struck.door, struck.half, true)
    }
  }

  strike(eye, dir, max, wall) {
    const key = this.meets(eye, dir, max, wall)
    return key && this.blow(key, dir)
  }

  // ---- climbing through, and wiping it with a sleeve
  see(see, eye, dir) {
    const pos = this.game.player.pos
    for (const door of this.world.doors.values()) {
      if (door.kind !== 'pane' || !door.roomA || !door.roomB || Math.abs(door.pos[1] - pos[1]) > 1.5 ||
        Math.hypot(door.pos[0] - pos[0], door.pos[2] - pos[2]) > 3)
      {
        continue
      }
      for (const end of [0, 1]) {
        const marks = this.of(door, end)
        const hisPlace = this.into(door, pos)
        if (marks[0] > 1) {
          see(this.from(door, [end ? .6 : -.6, 1.4, 0]), 1.9, .55, () => this.way(door, end))
        } else {
          const eyeAt = this.into(door, eye)
          const ahead = this.into(door, eye.map((v, i) => v + dir[i]))
          const angle = -eyeAt[2] / (ahead[2] - eyeAt[2] || 1e-9)
          const x = eyeAt[0] + (ahead[0] - eyeAt[0]) * angle
          const y = eyeAt[1] + (ahead[1] - eyeAt[1]) * angle
          if (angle < 0 || angle > 1.35 || y < BOTTOM + .1 || y > TOP - .1 || Math.abs(x) > FAR_SIDE - .1 ||
            x > 0 !== !!end ||
            marks.length > 12 || marks.slice(3).some((v, i, outline) =>
              i % 2 === 0 && Math.hypot(v - x, outline[i + 1] - y) < .22
            ) ||
            !this.dull(door))
          {
            continue
          }
          see(this.from(door, [x, y, 0]), 1.5, .3, () => ({ label: 'Wipe the glass', act: () =>
            this.wipe(door, end, x, y) }))
        }
      }
    }
  }

  dull(pane) {
    const state = this.worst(pane)
    const number = numberOf('film much', ...pane.key.match(/-?\d+/g).map(Number), 388)
    return FILM[state][0] + chanceOf('film', number) * (FILM[state][1] - FILM[state][0]) > .4
  }

  wipe(pane, half, x, y) {
    const game = this.game
    const marks = this.of(pane, half)
    this.set(pane, half, [...marks, +x.toFixed(2), +y.toFixed(2)])
    game.audio.noise(this.from(pane, [x, y, 0]), .1, .45, 1500, 2.2, 'bandpass', .1, .1, 900)
    if (!game.save.felt.wipe) {
      game.save.felt.wipe = 1
      game.ui.say('Your sleeve comes away black. There is a room behind it.', 5)
    }
  }

  way(pane, half) {
    const game = this.game
    const teeth = this.of(pane, half)[0] === 2
    return { label: 'Climb through', sub: teeth ? 'Glass in the frame. It will cut' : '', act: () => {
      const player = game.player
      const his = this.into(pane, player.pos)
      const side = his[2] > 0 ? -1 : 1
      const room = this.side(pane, side)
      const thick = deep(room)
      if (player.climb || player.swim || !this.world.rooms.has(room.id)) return
      for (const far of [.36, .6]) {
        for (const x of [.6, .4, .85]) {
          const pos = this.from(pane, [half ? x : -x, 0, side * (thick + far)])
          pos[1] += .02
          if (this.world.solid(pos, .25, pos[1] + .1, pos[1] + 1.6, [], room).length) continue
          player.climb = { time: 0, from: [...player.pos], to: pos, middle: this.from(pane, [half ? .6 : -.6, 0, 0]),
            sill: pane.pos[1] + BOTTOM + .04, eye: player.pos[1] + player.height }
          game.audio.noise(pos, .12, .5, 500, .7, 'lowpass', .1, .1)
          if (teeth) {
            this.due.push([this.time + .6, () => {
              game.hurt(5, player.pos)
              game.audio.smash(this.from(pane, [his[0], BOTTOM, 0]), false)
            }])
          }
          game.tally('climbed')
          return
        }
      }
      game.ui.say('Something stands right behind it. No way through here.', 4)
    } }
  }

  // glass under his feet
  near(pos) {
    let normal = 0
    for (const door of this.world.doors.values()) {
      if (door.kind === 'pane' && door.out && Math.abs(door.pos[1] - pos[1]) < 1) {
        const his = this.into(door, pos)
        for (const end of [0, 1]) {
          if (this.of(door, end)[0] > 1 && Math.abs(his[0] - (end ? .6 : -.6)) < .75 && Math.abs(his[2]) < 1.6) {
            normal = 1
          }
        }
      }
    }
    return normal
  }

  update(dt) {
    this.time += dt
    if (this.due.length) {
      const due = this.due.filter(entry => entry[0] <= this.time)
      if (due.length) {
        this.due = this.due.filter(entry => entry[0] > this.time)
        for (const entry of due) entry[1]()
      }
    }
  }
}
