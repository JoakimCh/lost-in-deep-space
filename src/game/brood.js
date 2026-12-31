// The brood: egg layers and their young. They keep to infested sections, hear better than they see, and cannot work a
// door.

import { Geo, MATERIAL, curve } from '../ship/geo.js'
import { roomById } from '../ship/layout.js'
import { eggshell } from '../ship/props.js'
import { wetRoom, sectionName } from '../ship/plan.js'
import { toGeometry } from '../render/shape.js'
import { Herd } from './fauna.js'
import { Dice, luckOf } from '../lib/chance.js'

const luck = luckOf('spiders')

const inst = (geo, rig) => toGeometry(geo.finish(), new Float32Array(geo.vertexCount * 4).map((_, i) => rig[i] || 0))

// One body plan at two ages. Pale, eyeless, six legs, a mouth that opens sideways. Built one metre long, scaled per
// animal.
function beast(matron) {
  const dice = new Dice(matron ? 21 : 20)
  const geo = new Geo(dice)
  const rig = []
  const put = (vertexStart, place) => {
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      const v = place(firstVertex)
      for (let index = 0; index < 4; index++) rig[firstVertex * 4 + index] = v[index]
    }
  }
  const clean = { rust: 0, grow: 0 }
  const pale = [2.1, 2.5, 2.5]
  const raw = [1.5, .7, .6]
  geo.solid = false
  geo.dirt = 26
  const y = matron ? .44 : .3
  geo.set(MATERIAL.FLESH, pale, clean).tube(
    curve([[0, y, -.36], [0, y + .07, -.16], [0, y + .1, .06], [0, y + .05, .26], [0, y + .02, .4]], 18),
    time => .13 * Math.pow(Math.sin(Math.PI * (.1 + time * .82)), .7) + .02,
    14
  )
  // ridge of plates
  for (let i = 0; i < 9; i++) {
    const time = i / 8
    const z = -.3 + time * .62
    geo.set(MATERIAL.CERAMIC, [.75, .6, .48], clean).blob(0, y + .1 + .1 * Math.sin(time * 3), z, .05, .035, .045, 7,
      .1)
  }
  if (matron) {
    geo.set(MATERIAL.FLESH, [2.3, 2.5, 2.1], clean).blob(0, y + .02, -.52, .27, .24, .36, 18, .06)
    for (let i = 0; i < 14; i++) {
      const angle = dice.between(0, 6.28)
      const depth = dice.between(-.8, .6)
      geo.set(MATERIAL.GLOW, [.6, .22, .05], { ...clean, variant: 1 }).blob(Math.cos(angle) * .24 * Math.cos(depth),
        y + .02 + Math.sin(angle) * .21 * Math.cos(depth), -.54 + depth * .3, .035, .035, .035, 7, .05)
    }
  }
  let firstVertex = geo.vertexCount
  for (const side of [-1, 1]) {
    geo.set(MATERIAL.FLESH, pale, clean).tube(
      curve([[side * .03, y + .03, .36], [side * .085, y + .03, .46], [side * .05, y, .57]], 7),
      time => .05 * (1.1 - time * .8),
      9
    )
    geo.set(MATERIAL.FLESH, raw, clean).blob(side * .02, y + .01, .43, .03, .035, .05, 8, .1)
    for (let i = 0; i < 6; i++) {
      geo.set(MATERIAL.CERAMIC, [1.5, 1.4, 1.1], clean).cyl([side * (.075 - i * .004), y + .03 - (i % 2) * .03,
        .43 + i * .024], [
        side * .012,
        y + .012,
        .45 + i * .022
      ], .006, .001, 5, false)
    }
  }
  put(firstVertex, () => [0, 0, 0, 1.6])
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) { // jointed legs, knees above the back
      const z = .22 - i * .24
      const out = matron ? .42 : .36
      const dz = (1 - i) * .16
      const phase = (i % 2 ? 0 : 3.14) + (side > 0 ? 3.14 : 0)
      firstVertex = geo.vertexCount
      geo.set(MATERIAL.FLESH, pale, clean).tube([[side * .08, y + .02, z], [side * out * .62, y + .2, z + dz * .5], [
        side * out,
        y * .5,
        z + dz
      ], [side * (out + .03), .0, z + dz * 1.2]], time => .034 * (1.12 - time * .85), 7)
      geo.set(MATERIAL.CERAMIC, [.6, .45, .36], clean).cyl([side * out, y * .5, z + dz], [side * (out + .04), 0,
        z + dz * 1.2], .016, .002, 6, false)
      put(firstVertex, i2 => [1 - Math.min(1, geo.pos[i2 * 3 + 1] / y), 0, phase, 0])
    }
  }
  // feelers
  for (const side of [-1, 1]) {
    firstVertex = geo.vertexCount
    geo.set(MATERIAL.FLESH, raw, clean).tube(
      curve([[side * .04, y + .08, .38], [side * .16, y + .2, .52], [side * .22, y + .16, .74]], 9),
      time => .011 * (1.1 - time),
      5
    )
    put(firstVertex, () => [0, .8, 0, 2.2])
  }
  return inst(geo, rig)
}

function egg() {
  const geo = new Geo(new Dice(31))
  geo.dirt = 20
  eggshell(geo, new Dice(4), 0, 0, 0, .3, false)
  geo.solid = false
  geo.set(MATERIAL.GLOW, [.42, .12, .03], { rust: 0, grow: 0, variant: 1 })
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.4
    const time = .22 + (i * .618 % 1) * .42
    const thick = time * Math.PI
    const width = Math.sin(thick) * .186 * (1 + .12 * Math.cos(thick)) - .006
    const z = .012 + (i % 4) * .005
    geo.blob(Math.cos(angle) * width, (1 - Math.cos(thick)) * .255 - .02, Math.sin(angle) * width, z, z * 1.3, z, 6, .1)
  }
  geo.set(MATERIAL.FLESH, [1, .6, .5], { rust: 0, grow: 0 })
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05
    geo.tube(
      curve([[Math.cos(angle) * .34, 0, Math.sin(angle) * .34], [Math.cos(angle) * .22, .05, Math.sin(angle) * .22], [
        Math.cos(angle) * .18,
        .22,
        Math.sin(angle) * .18
      ]], 6),
      time => .024 * (1.2 - time),
      6
    )
  }
  return inst(geo, [])
}

function shell() {
  const geo = new Geo(new Dice(33))
  geo.dirt = 20
  eggshell(geo, new Dice(9), 0, 0, 0, .27, true)
  return inst(geo, [])
}

export class Brood {
  constructor(renderer, world, player, audio, game) {
    Object.assign(this, { renderer, world, player, audio, game })
    const low = renderer.tier.low
    this.small = new Herd(renderer, 'x', 14, beast(false))
    this.big = new Herd(renderer, 'x', 2, beast(true))
    this.eggs = new Herd(renderer, 'x', low ? 26 : 40, egg())
    this.shells = new Herd(renderer, 'x', 24, shell())
    this.id = 0
    this.buffer = []
    this.scratch = 0
    world.listeners.push((event, loaded) => {
      if (event === 'load') {
        this.populate(loaded)
      } else if (event === 'unload') {
        for (const herd of this.all()) {
          herd.list = herd.list.filter(creature => creature.home !== loaded.id || creature.state === 'hunt')
        }
      }
    })
  }

  all() {
    return [this.small, this.big, this.eggs, this.shells]
  }
  get live() {
    return [...this.small.list, ...this.big.list]
  }
  // which nest it belongs to
  section(id) {
    return roomById(id)?.hive || id.split(',').slice(0, 3).join()
  }
  cleared(id) {
    return !!this.game.save.cleared[this.section(id)]
  }

  populate(loaded) {
    if (!loaded.brood) return
    const save = this.game.save
    const inShip = pos => [pos[0] + loaded.origin[0], loaded.origin[1], pos[2] + loaded.origin[2]]
    if (!this.cleared(loaded.id)) {
      loaded.eggs.forEach((egg, i) => {
        const key = loaded.id + ':e' + i
        if (this.eggs.list.length < this.eggs.max && !save.taken[key] &&
          !this.eggs.list.some(creature => creature.key === key))
        {
          this.eggs.list.push({ key, home: loaded.id, nest: loaded.nest, pos: inShip(egg.pos), yaw: i * 2.1, phase: 0,
            speed: 0, fullSize: egg.size, size: egg.size, id: i, time: 0 })
        }
      })
    }
    if (loaded.nest) this.check(loaded.id)
    if (this.cleared(loaded.id) || !loaded.spots.length) return
    const count = loaded.nest ? 3 : (loaded.id.charCodeAt(loaded.id.length - 1) * 7 + loaded.id.length) % 10 < 3 ? 1 : 0
    for (let i = 0; i < count; i++) {
      const big = loaded.nest && i === 0
      const key = loaded.id + ':b' + i
      if (save.taken[key] || this.live.some(creature => creature.key === key)) continue
      this.add(big, inShip(loaded.spots[i % loaded.spots.length]), loaded.id, key)
    }
  }

  add(big, pos, home, key, size) {
    const herd = big ? this.big : this.small
    if (herd.list.length >= herd.max) return
    const creature = { big, key, home, pos: [...pos], yaw: luck.random() * 6.28, phase: luck.random() * 6, speed: 0,
      size: size || (big ? 1.75 : .72 + luck.random() * .2), id: this.id++ % 97, health: big ? 260 : size ? 20 : 46,
      state: 'lurk', time: luck.random() * 4, aware: 0, cooldown: 0, lay: 25 + luck.random() * 30, luck: luck.split() }
    herd.list.push(creature)
    return creature
  }

  room(pos) {
    return this.world.roomAtPos(pos[0], pos[1], pos[2])
  }

  pass(doorKey, creature) {
    const door = this.world.doors.get(doorKey)
    return door &&
        (!door.leaf || door.opening > .5 && !((door.kind === 'stuck' || door.kind === 'vent') && creature.big))
      ? door
      : null
  }

  // First doorway on the way to the player, through open doors only. null: no way in.
  path(creature, from, to, deep = 6) {
    if (from.id === to.id) return []
    const queue = [[from, null, 0]]
    const seen = new Set([from.id])
    while (queue.length) {
      const [nearRoom, first, steps] = queue.shift()
      if (steps >= deep) continue
      for (const [doorKey, room] of this.world.others(nearRoom)) {
        if (!doorKey || !room || seen.has(room.id) || wetRoom(room)) continue /* they do not go into water */
        const opening = this.pass(doorKey, creature)
        if (!opening) continue
        seen.add(room.id)
        const firstDoor = first || opening
        if (room.id === to.id) return [firstDoor, steps + 1]
        queue.push([room, firstDoor, steps + 1])
      }
    }
    return null
  }

  // five times a second is plenty
  route(creature, room, here, near, dt) {
    if (!near) return creature.way = null
    if ((creature.pathWait = (creature.pathWait || 0) - dt) > 0 && creature.pathRoom === room.id &&
      creature.pathFrom === here.id) return creature.way
    creature.pathWait = .2
    creature.pathRoom = room.id
    creature.pathFrom = here.id
    return creature.way = this.path(creature, room, here)
  }

  walk(creature, dt, speed, target, room) {
    const dx = target[0] - creature.pos[0]
    const dz = target[2] - creature.pos[2]
    const distance = Math.hypot(dx, dz)
    let angle = Math.atan2(dx, dz)
    if (creature.avoid > 0) {
      angle += creature.side * 1.25
      creature.avoid -= dt
    }
    let turn = angle - creature.yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    creature.yaw += turn * Math.min(1, dt * (creature.big ? 5 : 9))
    creature.speed += (speed * (1 - Math.min(.7, Math.abs(turn) * .5)) - creature.speed) * Math.min(1, dt * 6)
    const radius = creature.big ? .42 : .22
    const spot = [...creature.pos]
    let hit = 0
    for (const index of [0, 2]) {
      spot[index] = creature.pos[index] +
        (index ? Math.cos(creature.yaw) : Math.sin(creature.yaw)) * creature.speed * dt
      this.world.solid(spot, radius, creature.pos[1] + (creature.big ? .3 : .16), creature.pos[1] + creature.size * .5,
        this.buffer, room)
      if (this.buffer.length) {
        spot[index] = creature.pos[index]
        hit++
      }
    }
    creature.pos[0] = spot[0]
    creature.pos[2] = spot[2]
    if (hit && !(creature.avoid > 0) && (hit > 1 || creature.luck.chance(dt * 2))) {
      creature.avoid = .45
      creature.side = creature.luck.chance(.5) ? 1 : -1
    }
    creature.phase += creature.speed * dt * (creature.big ? 5.5 : 13) / creature.size
    return distance
  }

  hear(pos, range) {
    this.game.walkers?.hear(pos, range)
    for (const creature of this.live) {
      if (Math.hypot(creature.pos[0] - pos[0], creature.pos[2] - pos[2]) < range &&
        Math.abs(creature.pos[1] - pos[1]) < 2)
      {
        creature.aware = Math.max(creature.aware, 1.2)
        creature.last = [...pos]
      }
    }
  }

  hurt(creature, dmg, from) {
    creature.health -= dmg
    creature.aware = 2
    creature.last = [...from]
    creature.flinch = creature.big ? .12 : .3
    const distance = Math.hypot(creature.pos[0] - from[0], creature.pos[2] - from[2]) || 1
    if (!creature.big) {
      const pos = [creature.pos[0] + (creature.pos[0] - from[0]) / distance * dmg * .006, creature.pos[1],
        creature.pos[2] + (creature.pos[2] - from[2]) / distance * dmg * .006]
      if (!this.world.solid(pos, .2, pos[1] + .16, pos[1] + .5, this.buffer, this.room(creature.pos)).length)
        creature.pos = pos
    }
    if (creature.health > 0) return this.audio.screech(creature.pos, creature.big)
    creature.state = 'dead'
    creature.time = 0
    this.audio.screech(creature.pos, creature.big, true)
    if (creature.key) this.game.save.taken[creature.key] = 1
    if (creature.big) this.game.tally('nests')
    if (creature.big) {
      this.game.ui.say('It folds up like a chair. The eggs around it go on breathing.', 7)
    }
    this.check(creature.home)
  }

  pop(egg) {
    this.eggs.list = this.eggs.list.filter(x => x !== egg)
    if (egg.key) this.game.save.taken[egg.key] = 1
    this.audio.squelch(egg.pos)
    this.leave(egg)
    this.check(egg.home)
  }

  leave(egg) {
    if (this.shells.list.length >= this.shells.max) this.shells.list.shift()
    this.shells.list.push({ ...egg, size: egg.fullSize, home: egg.home })
  }

  check(id) { // the section is safe once the layer is dead and its own room holds no live eggs
    const save = this.game.save
    const sec = this.section(id)
    const nestRoom = [...this.world.rooms.values()].find(loaded => loaded.nest && this.section(loaded.id) === sec)
    if (!nestRoom || save.cleared[sec] || !save.taken[nestRoom.id + ':b0'] ||
      this.eggs.list.some(egg => egg.home === nestRoom.id))
    {
      return
    }
    save.cleared[sec] = 1
    this.eggs.list = this.eggs.list.filter(egg => this.section(egg.home) !== sec)
    this.game.ui.say(
      `Quiet. Then, somewhere, a rat. ${sectionName(...sec.split(',').map(Number))} is yours to walk through.`,
      9
    )
    this.game.store()
  }

  attack(creature) {
    const game = this.game
    this.audio.bite(creature.pos, creature.big)
    game.hurt(creature.big ? 24 : 9, creature.pos, creature.big ? 'mother' : 'brood')
  }

  update(dt, noise) {
    const pos = this.player.pos
    const here = this.world.current
    const game = this.game
    const save = game.save
    let danger = 0
    if (!here) return
    for (const egg of [...this.eggs.list]) { // eggs breathe; stand too close and they answer
      const distance = Math.hypot(pos[0] - egg.pos[0], pos[2] - egg.pos[2], (pos[1] - egg.pos[1]) * 2)
      egg.age = Math.min(1, (egg.age ?? 1) + dt * .02)
      const near = distance < (this.player.crouch ? 1.1 : 2.5)
      egg.time = Math.max(0, egg.time + (near && egg.age >= 1 ? dt : -dt * .5))
      const x = egg.time / 2.4
      egg.size = egg.fullSize * (.35 + .65 * egg.age) *
        (1 + Math.sin(this.renderer.time * (2 + x * 16) + egg.id) * (.012 + .05 * x))
      if (near && !egg.warn) {
        egg.warn = 1
        this.audio.squelch(egg.pos, .4)
      }
      if (egg.time > 2.4) {
        this.pop(egg)
        const hatchling = this.add(false, egg.pos, egg.home, null, .5)
        if (hatchling) {
          hatchling.aware = 2
          hatchling.last = [...pos]
          this.audio.screech(hatchling.pos)
        }
        if (!save.felt.hatch) {
          save.felt.hatch = 1
          game.ui.say('It was waiting for something warm to stand next to it.', 6)
        }
      }
    }
    for (const herd of [this.small, this.big]) {
      herd.list = herd.list.filter(creature => {
        const dx = pos[0] - creature.pos[0]
        const dz = pos[2] - creature.pos[2]
        const distance = Math.hypot(dx, dz)
        const level = Math.abs(pos[1] - creature.pos[1]) < 1.6
        if (distance > 60 || Math.abs(pos[1] - creature.pos[1]) > 12) return false
        if (creature.state === 'dead') {
          creature.time += dt
          creature.speed = 0
          creature.pos[1] -= creature.time < .5 ? dt * creature.size * .3 : 0
          return creature.time < 70 && !(creature.time > 50 && distance > 8)
        }
        const room = this.room(creature.pos) || here
        const way = this.route(creature, room, here, level && distance < 34, dt)
        creature.cooldown -= dt
        creature.time -= dt
        creature.flinch = Math.max(0, (creature.flinch || 0) - dt)
        // hearing, then sight; both need an open way through
        if (way && !game.paused) {
          const same = !way.length || way[1] < 2
          const radius = noise * (same ? 8 : 5)
          if (distance < radius) creature.aware += dt * (1.4 - distance / radius) * 1.6
          if (same && distance < (game.lampOn ? 11 : 5) * (this.player.crouch ? .6 : 1)) creature.aware += dt * .8
        }
        creature.aware = Math.max(0, Math.min(2.5, creature.aware - dt * (way ? .16 : .5)))
        if (creature.state !== 'hunt' && creature.aware > 1) {
          creature.state = 'hunt'
          this.audio.screech(creature.pos, creature.big)
          if (!save.felt.brood) {
            save.felt.brood = 1
            game.ui.say(save.gun ? 'It has heard you.' : 'It has heard you. Get a door between you.', 5)
          }
        } else if (creature.state === 'hunt' && creature.aware < .3) {
          creature.state = 'lurk'
          creature.time = 1
          creature.target = null
        }
        if (creature.state === 'hunt') {
          danger = Math.max(danger, 1 - distance / 22)
          if (way) creature.last = [...pos]
          const reach = creature.big ? 1.75 : 1.05
          if (creature.flinch > 0) {
            creature.speed *= .8
            return true
          }
          if (level && way && distance < reach) {
            creature.speed *= 1 - Math.min(1, dt * 8)
            let turn = Math.atan2(dx, dz) - creature.yaw
            creature.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 8)
            if (creature.wind > 0) {
              if ((creature.wind -= dt) <= 0) {
                creature.cooldown = creature.big ? 1.5 : 1
                if (distance < reach * 1.1 && !game.paused) this.attack(creature)
              }
            } else if (creature.cooldown < 0) {
              creature.wind = creature.big ? .5 : .32
              this.audio.hiss(creature.pos)
            }
            return true
          }
          creature.wind = 0
          const pace = creature.big ? 2.5 : 3.05 + creature.id % 4 * .1
          if (way && way.length) {
            const opening = way[0]
            const axis = opening.axis === 'x' ? 0 : 2
            const sgn = Math.sign(
              opening.pos[axis] -
                (room.id === opening.roomA?.id ? (opening.from[axis] + .5) : (opening.to[axis] + .5)) * 4
            ) || 1
            const off = opening.kind === 'stuck' ? -opening.width * .25 : 0
            const target = [opening.pos[0] + (axis ? off : 0), 0, opening.pos[2] + (axis ? 0 : off)]
            const lat = axis ? creature.pos[0] - target[0] : creature.pos[2] - target[2]
            if (Math.abs(lat) < .3) {
              target[axis] += sgn * .9
            } else {
              target[axis] -= sgn * .55
            }
            this.walk(creature, dt, pace, target, room)
          } // shut out: it tries the door for a while
          else if (way) {
            this.walk(creature, dt, pace, pos, room)
          } else {
            if (creature.last && this.walk(creature, dt, 1.4, creature.last, room) < 1.2) creature.speed = 0
            if (level && distance < 9 && (this.scratch -= dt) < 0) {
              this.scratch = 1.6 + creature.luck.random() * 2
              this.audio.scratch(creature.pos)
            }
          }
          return true
        }
        if (creature.big && creature.state === 'lurk' && (creature.lay -= dt) < 0) {
          creature.lay = 70 + creature.luck.random() * 60
          if (this.eggs.list.filter(egg => egg.home === creature.home).length < 12 &&
            this.eggs.list.length < this.eggs.max)
          {
            const pos = [creature.pos[0] - Math.sin(creature.yaw) * 1.5, creature.pos[1],
              creature.pos[2] - Math.cos(creature.yaw) * 1.5]
            if (!this.world.solid(pos, .25, pos[1] + .1, pos[1] + .4, this.buffer, room).length) {
              this.eggs.list.push({ home: creature.home, nest: true, pos, yaw: 0, phase: 0, speed: 0, fullSize: 1,
                size: .3, id: this.id++ % 97, time: 0, age: 0 })
              this.audio.squelch(pos, .6)
            }
          }
        }
        if (creature.time < 0 ||
          creature.target && this.walk(creature, dt, creature.big ? .5 : .7, creature.target, room) < .5)
        {
          creature.time = 3 + creature.luck.random() * 7
          creature.target = creature.luck.chance(.4)
            ? null
            : [(room.cx + .25 + creature.luck.random() * (room.width - .5)) * 4, 0,
              (room.cz + .25 + creature.luck.random() * (room.depth - .5)) * 4]
          if (creature.luck.chance(.3) && distance < 26) this.audio.click(creature.pos, creature.big)
        }
        if (!creature.target) creature.speed *= 1 - Math.min(1, dt * 5)
        return true
      })
    }
    this.danger = danger
    for (const herd of this.all()) herd.sync(this.renderer.origin)
  }

  // Nearest thing along a shot. assist: extra radius in radians, for thumbs.
  aim(eye, dir, max, assist = 0) {
    let best = null
    let nearest = max
    const test = (animal, point, radius, kind) => {
      const v = [point[0] - eye[0], point[1] - eye[1], point[2] - eye[2]]
      const distance = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]
      if (distance < .1 || distance > nearest) return
      const off = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - distance * distance))
      if (off < radius + distance * assist) {
        nearest = distance
        best = { animal, distance, kind }
      }
    }
    for (const animal of this.live) {
      if (animal.state !== 'dead') {
        test(animal, [animal.pos[0], animal.pos[1] + animal.size * (animal.big ? .46 : .34), animal.pos[2]],
          animal.size * .3, 'beast')
        if (animal.big) {
          test(animal, [animal.pos[0] - Math.sin(animal.yaw) * .9, animal.pos[1] + .8,
            animal.pos[2] - Math.cos(animal.yaw) * .9], .45, 'beast')
        }
      }
    }
    for (const animal of this.eggs.list) {
      test(animal, [animal.pos[0], animal.pos[1] + animal.size * .24, animal.pos[2]], animal.size * .22, 'egg')
    }
    return best
  }
}
