// The walkers (shape in ship/walker.js, where they are in walkersAt() of plan.js). Each keeps to its few sections and
// goes round them, through doors it opens
// and does not close. It listens and looks: what makes it stop is worth one long look, what it is sure of it comes for.
// Hurt badly it runs, hides and mends, but
// never quite all the way. Killed is killed. They move by the plan of the ship, so they are somewhere also while their
// rooms are not loaded.
import { MATERIAL } from '../ship/geo.js'
import { CELL, DECK, secX, secZ } from '../ship/core.js'
import { beatOf, walkersAt, wetRoom, sectionName } from '../ship/plan.js'
import { roomAt, doorsOf, layout } from '../ship/layout.js'
import { KINDS, poseFor, walkerGeo } from '../ship/walker.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { luckOf } from '../lib/chance.js'
import { crowd, four } from '../lib/geometry.js'

const luck = luckOf('walkers')
const NEVER = ['ladder', 'lift', 'tram', 'duct', 'fanroom', 'drift', 'pool']
const THROUGH = ['open', 'door', 'gate']
const turned = angle => Math.atan2(Math.sin(angle), Math.cos(angle))
const pick = list => luck.pick(list)

const doorAt = key => {
  const axis = key.from[0] !== key.to[0]
  return { axis: axis ? 0 : 2,
    pos: [axis ? Math.max(key.from[0], key.to[0]) * CELL : (key.from[0] + .5) * CELL, key.from[1] * DECK,
      axis ? (key.from[2] + .5) * CELL : Math.max(key.from[2], key.to[2]) * CELL] }
}

export class Walkers {
  constructor(game) {
    Object.assign(this, { game, renderer: game.renderer, world: game.world, list: [], herds: {}, time: 0, buffer: [] })
    const theGame = start(409)
    theGame.set(MATERIAL.FLESH, [.3, .05, .04], { rust: 0, grow: 0 }).blob(0, 0, 0, .05, .004, .042, 9, .25)
    this.drips = new Herd(this.renderer, 'i', 40, inst(theGame, []))
  }

  herd(kind) {
    return this.herds[kind] ||= new Herd(this.renderer, 'w', 2, walkerGeo(kind, this.renderer.tier.low), poseFor(kind))
  }
  get saved() {
    return this.game.save.walk ||= {}
  }
  // ---- which rooms it goes to, and how it gets there
  ready(sx, sy, sz) {
    return true
  }

  mine(walker, room) {
    if (!room || NEVER.includes(room.type) || room.odd || room.den || room.sealed || room.nest || room.lair ||
      room.start ||
      room.id === this.game.save.home?.id || wetRoom(room))
    {
      return false
    }
    const section = [secX(room.cx), room.cy, secZ(room.cz)]
    return this.ready(...section) && beatOf(...section).join() === walker.beat
  }

  next(walker, innerRoom) {
    const out = []
    for (const door of doorsOf(innerRoom)) {
      if (!THROUGH.includes(door.kind) || door.lock) continue
      const nextRoom = roomAt(...door.from)
      const nearRoom = roomAt(...door.to)
      const room = nextRoom?.id === innerRoom.id ? nearRoom : nextRoom
      if (room && this.mine(walker, room)) out.push([door, room])
    }
    return out
  }

  route(walker, ok, far = 60) { // breadth first: the doors to go through to the first room that will do
    const queue = [[walker.room, null, 0]]
    const seen = new Set([walker.room.id])
    for (let i = 0; i < queue.length; i++) {
      const entry = queue[i]
      if (ok(entry[0], entry[2])) {
        const found = []
        for (let next = entry; next[1]; next = next[3]) found.unshift({ door: next[1], to: next[0] })
        return found
      }
      if (entry[2] < far) {
        for (const [neighbour, next] of this.next(walker, entry[0])) {
          if (!seen.has(next.id)) {
            seen.add(next.id)
            queue.push([next, neighbour, entry[2] + 1, entry])
          }
        }
      }
    }
    return null
  }

  reach(walker) {
    const out = []
    this.route(walker, room => (out.push(room), false))
    return out
  }

  middle(room) {
    return [(room.cx + .5 + luck.random() * (room.width - 1)) * CELL, room.cy * DECK,
      (room.cz + .5 + luck.random() * (room.depth - 1)) * CELL]
  }

  send(walker, room, pos) {
    if (!room) return false
    const legs = this.route(walker, here => here.id === room.id)
    if (!legs) return false
    walker.legs = legs
    walker.to = pos || this.middle(room)
    walker.path = null
    return true
  }

  // where to next: mostly along the corridors, now and then into a room, and every so often past wherever he happens to
  // be
  rounds(walker) {
    const reachable = this.reach(walker).filter(room => room.id !== walker.room.id)
    if (!reachable.length) return
    const corridors = reachable.filter(room => room.type === 'corridor')
    const pos = this.game.player.pos
    const near = room =>
      Math.hypot((room.cx + room.width / 2) * CELL - pos[0], (room.cz + room.depth / 2) * CELL - pos[2])
    if (this.time > (walker.pass || 0) && this.time > 60 && corridors.length && walker.luck.chance(.5)) {
      walker.pass = this.time + 110 + walker.luck.random() * 90
      return this.send(walker, corridors.sort((a, b) => near(a) - near(b))[0])
    }
    this.send(walker, pick(corridors.length && walker.luck.chance(.72) ? corridors : reachable))
  }

  // ---- coming and going
  look() { // who should be about
    const current = this.world.current
    if (!current || this.renderer.ride || !this.world.workers) return
    const thisSection = [secX(current.cx), current.cy, secZ(current.cz)]
    const claimed = new Set()
    for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (this.ready(thisSection[0] + x, thisSection[1], thisSection[2] + z))
        claimed.add(beatOf(thisSection[0] + x, thisSection[1], thisSection[2] + z).join())
    }
    for (const section of claimed) {
      walkersAt(...section.split(',').map(Number)).forEach((kind, i) => {
        const key = section + ':' + i
        if (this.saved[key] === 0 || this.list.some(walker => walker.key === key)) return
        const sectionKey = thisSection.join()
        const [x, y, z] = thisSection
        const secs = []
        for (let sx = x - 1; sx <= x + 1; sx++) {
          for (let sz = z - 1; sz <= z + 1; sz++) {
            if (beatOf(sx, y, sz).join() === section && this.ready(sx, y, sz)) secs.push([sx, y, sz])
          }
        }
        this.wake(key, section, kind, secs)
      })
    }
  }

  wake(key, beat, kind, secs, near = 26) {
    const pos = this.game.player.pos
    const walker = { key, beat, luck }
    const corridors = secs.flatMap(sec => layout(...sec).rooms).filter(room =>
      room.type === 'corridor' && this.mine(walker, room)
    )
    for (let i = 0; i < 12 && corridors.length; i++) {
      const room = pick(corridors)
      const there = this.middle(room)
      const distance = Math.hypot(there[0] - pos[0], there[2] - pos[2])
      if (distance > near && distance < 85 && !this.world.visible.has(room.id)) {
        return this.add(key, beat, kind, room, there)
      }
    }
  }

  add(key, beat, kind, room, there) {
    const thisKind = KINDS[kind]
    const v = this.saved[key]
    const walker = { key, beat, kind, nature: thisKind, room, pos: [...there], yaw: luck.random() * 6.28,
      health: thisKind.health, cap: thisKind.health, state: 'walk', time: 0, legs: [], to: null, path: null, speed: 0,
      gait: 0, phase: 0, head: 0, turn: 0, stoop: 0, up: 0, suspicion: 0, lost: 99, cooldown: 0, size: 1, breathIn: 0,
      show: 0, plan: 0, wait: 0, luck: luckOf('walker', key) }
    if (v) {
      walker.cap = v[1]
      walker.health = Math.min(v[1], v[0] + (this.game.save.hours - v[2]) * thisKind.health * .1)
    }
    this.list.push(walker)
    return walker
  }

  keep(walker) {
    this.saved[walker.key] = walker.state === 'dead'
      ? 0
      : [Math.round(walker.health), Math.round(walker.cap), +this.game.save.hours.toFixed(2)]
  }
  leave(walker) {
    if (walker.health < walker.nature.health && walker.state !== 'dead') this.keep(walker)
  }

  // ---- what it notices
  open(from, to) { // is there an open way from room to room, at most three doors long
    if (from.id === to.id) return 1
    const queue = [[from, 0]]
    const seen = new Set([from.id])
    for (const [room, amount] of queue) {
      if (amount > 2) continue
      for (const nextDoor of doorsOf(room)) {
        const door = this.world.doors.get(nextDoor.key)
        if (!door || door.leaf && door.opening < .4) continue
        const farthest = door.roomA?.id === room.id ? door.roomB : door.roomA
        if (!farthest || seen.has(farthest.id)) continue
        if (farthest.id === to.id) return amount + 2
        seen.add(farthest.id)
        queue.push([farthest, amount + 1])
      }
    }
    return 0
  }

  clear(walker) {
    const pos = this.game.player.pos
    const from = [pos[0], pos[1] + this.game.player.height - .1, pos[2]]
    const y = walker.pos[1] + (1.75 - walker.stoop * .7) * walker.nature.size
    const v = [walker.pos[0] - from[0], y - from[1], walker.pos[2] - from[2]]
    const away = Math.hypot(...v)
    if (this.game.react.hides(from, [walker.pos[0], y, walker.pos[2]])) return false
    const [distance, normal] = this.world.ray(from, v.map(here => here / away), away)
    return !normal || distance > away - .35
  }

  sense(walker, dt, noise) {
    const game = this.game
    const pos = game.player.pos
    const hid = game.sit?.hide
    const dx = pos[0] - walker.pos[0]
    const dz = pos[2] - walker.pos[2]
    const distance = Math.hypot(dx, dz)
    const here = this.world.current
    const keen = walker.nature.keen
    walker.seen = false
    walker.distance = distance
    walker.level = Math.abs(pos[1] - walker.pos[1]) < 1.8
    if ((walker.look = (walker.look || 0) - dt) < 0) {
      walker.look = .15
      walker.way = walker.level && distance < 34 ? this.open(walker.room, here) : 0
      walker.los = walker.way > 0 && distance < 30 && (hid?.known && distance < 14 || this.clear(walker))
    }
    walker.lost += dt
    if (game.paused || !walker.level || walker.state === 'dead') return
    const lamp = game.lampOn && game.save.lamp > 0
    const ahead = (Math.sin(walker.yaw + walker.head) * dx + Math.cos(walker.yaw + walker.head) * dz) / (distance || 1)
    const quiet = hid && !hid.known
    if (walker.los && !quiet) {
      const far = (lamp ? 19 : game.player.crouch ? 5 : 9) * keen
      if (distance < far && (ahead > .25 || distance < 2.2)) {
        walker.suspicion += dt * (2.6 * (1.15 - distance / far)) * (walker.state === 'walk' ? 1 : 1.6)
        walker.seen = walker.suspicion > .5
        if (walker.suspicion > .5) this.at(walker, pos)
      }
      if (lamp && distance < 15 && game.beamHits([walker.pos[0], walker.pos[1] + 1.5, walker.pos[2]])) {
        walker.suspicion += dt * 1.7
        this.at(walker, pos, walker.suspicion > .8 ? 0 : 1)
      }
    }
    if (walker.way && !(hid && !lamp)) {
      const radius = noise * 6.2 * keen / Math.max(1, walker.way * .75)
      if (distance < radius) {
        walker.suspicion += dt * (.35 + 1.1 * (1 - distance / radius))
        this.at(walker, pos, 1)
      }
    }
    walker.suspicion = Math.max(0, Math.min(2, walker.suspicion - dt * (walker.state === 'hunt' ? .1 : .16)))
  }

  at(walker, there, heard) {
    const sit = this.game.sit
    if (sit?.hide && there === this.game.player.pos) there = sit.back /* where he crawled in, not inside the wall */
    walker.last = [...there]
    walker.lastRoom = this.world.roomAtPos(...there) || walker.lastRoom
    if (!heard) walker.lost = 0
  }

  hear(there, range) {
    for (const walker of this.list) {
      if (walker.state !== 'dead' && Math.abs(walker.pos[1] - there[1]) < 2) {
        const distance = Math.hypot(walker.pos[0] - there[0], walker.pos[2] - there[2])
        if (distance < range * 1.15) {
          walker.suspicion = Math.max(walker.suspicion, distance < range * .5 ? 1.2 : .8)
          this.at(walker, there, 1)
          if (walker.state === 'walk' || walker.state === 'notice') this.search(walker)
        }
      }
    }
  }

  search(walker) {
    walker.state = 'search'
    walker.left = 2 + (walker.luck.random() * 2 | 0)
    walker.time = 0
    if (!this.send(walker, walker.lastRoom, walker.last)) this.toward(walker)
  }

  toward(walker) { // as near as it can come to where he was
    const reachable = this.reach(walker)
    const last = walker.last
    const wayOff = room =>
      Math.hypot(Math.max(room.cx * CELL - last[0], 0, last[0] - (room.cx + room.width) * CELL),
        Math.max(room.cz * CELL - last[2], 0, last[2] - (room.cz + room.depth) * CELL))
    let nearRoom = null
    let farthest = 1e9
    for (const room of reachable) {
      const distance = wayOff(room)
      if (distance < farthest) {
        farthest = distance
        nearRoom = room
      }
    }
    if (nearRoom) {
      this.send(walker, nearRoom, [
        Math.max(nearRoom.cx * CELL + .7, Math.min((nearRoom.cx + nearRoom.width) * CELL - .7, last[0])),
        0,
        Math.max(nearRoom.cz * CELL + .7, Math.min((nearRoom.cz + nearRoom.depth) * CELL - .7, last[2]))
      ])
    }
  }

  // ---- one step along the way. True when it has arrived
  go(walker, dt, speed) {
    const leg = walker.legs[0]
    const room = this.world.rooms.get(walker.room.id)
    const fullDoor = leg && (leg.at ||= doorAt(leg.door))
    let target = walker.to
    let arrive = .25
    if (leg) {
      const axis = fullDoor.axis
      const middle = axis
        ? (walker.room.cz + walker.room.depth / 2) * CELL
        : (walker.room.cx + walker.room.width / 2) * CELL
      const side = leg.side ||= Math.sign(fullDoor.pos[axis] - middle) || 1
      target = [...fullDoor.pos]
      target[axis] += leg.in ? side * .75 : -side * .6
    }
    if (!target) return true
    if (leg?.in) {
      walker.path = [target]
    } else if (!walker.path || room && !walker.neat) {
      walker.path = room ? this.game.robots.way(room, walker.pos, target) || [target] : [target]
      walker.neat = !!room
    }
    if (leg) {
      const door = this.world.doors.get(leg.door.key)
      const distance = Math.hypot(fullDoor.pos[0] - walker.pos[0], fullDoor.pos[2] - walker.pos[2])
      if (door?.leaf && distance < 1.35 && door.opening < .8) {
        if (door.target < .5) {
          if (this.world.locked(door) || !this.world.toggle(door)) {
            walker.legs = []
            walker.to = null
            return true
          }
          this.game.audio.door(door.pos)
        }
        if (door.opening < .7) speed = 0
      }
      walker.duck = distance < 1.3 ? 1 : 0
    } else {
      walker.duck = 0
    }
    const here = walker.path[0]
    const dx = here[0] - walker.pos[0]
    const dz = here[2] - walker.pos[2]
    const away = Math.hypot(dx, dz)
    if (away < (walker.path.length > 1 ? .22 : arrive)) {
      walker.path.shift()
      if (!walker.path.length) {
        walker.path = null
        if (!leg) return true
        if (!leg.in) {
          leg.in = 1
        } else {
          walker.legs.shift()
          walker.room = leg.to
          walker.neat = false
        }
      }
      return false
    }
    const bearing = turned(Math.atan2(dx, dz) - walker.yaw)
    walker.yaw += bearing * Math.min(1, dt * (4 + speed * 1.6))
    walker.speed += (speed * Math.max(.15, 1 - Math.abs(bearing) * .8) - walker.speed) * Math.min(1, dt * 5)
    const distance = Math.min(away, walker.speed * dt)
    walker.pos[0] += dx / away * distance
    walker.pos[2] += dz / away * distance
    return false
  }

  face(walker, there, dt, pace = 4) {
    walker.speed *= Math.max(0, 1 - dt * 6)
    const bearing = turned(Math.atan2(there[0] - walker.pos[0], there[2] - walker.pos[2]) - walker.yaw)
    walker.yaw += bearing * Math.min(1, dt * pace)
    return Math.abs(bearing)
  }

  // ---- what it does
  act(walker, dt) {
    const game = this.game
    const pos = game.player.pos
    const audio = game.audio
    const nature = walker.nature
    const hid = game.sit?.hide
    const weak = walker.health < nature.health * .3
    walker.time -= dt
    walker.cooldown -= dt
    walker.flinch = Math.max(0, (walker.flinch || 0) - dt)
    walker.low = 0
    const hunt = () => {
      if (weak && walker.distance > 3.2) return this.flee(walker)
      walker.state = 'hunt'
      walker.plan = 0
      audio.roar(walker.pos)
      if (!game.save.felt.walker) {
        game.save.felt.walker = 1
        game.ui.say('It has seen you.', 4)
      }
    }
    if (walker.state === 'walk') { // on its rounds
      if (walker.suspicion > .45) {
        walker.state = 'notice'
        walker.doubt = 0
        walker.time = 2.6 + walker.luck.random() * 1.8
        audio.croak(walker.pos)
        return
      }
      if (walker.wait > 0) {
        walker.wait -= dt
        walker.speed *= 1 - Math.min(1, dt * 5)
        walker.turn = Math.sin(this.time * .9 + walker.phase) * .95
        return
      }
      walker.turn = Math.sin(this.time * .37) * .35
      if (!walker.to || this.go(walker, dt, nature.walk * (weak ? .75 : 1))) {
        walker.to = null
        walker.wait = 2 + walker.luck.random() * 4
        this.rounds(walker)
      } else if (hid && walker.distance < 3.4 && walker.los && this.time > (walker.sniffed || 0)) {
        walker.sniffed = this.time + 60
        if (walker.luck.chance(.6)) {
          walker.state = 'sniff'
          walker.time = 3 + walker.luck.random() * 2.5
        }
      }
      return
    }
    if (walker.state === 'notice') {
      walker.turn = 0
      if (walker.last) this.face(walker, walker.last, dt, 3)
      walker.doubt = (walker.doubt || 0) + dt
      if (walker.suspicion > 1.05 && walker.doubt > 1.1) {
        walker.doubt = 0
        return walker.seen ? hunt() : this.search(walker)
      }
      if (walker.time < 0) {
        walker.state = 'walk'
        walker.suspicion *= .5
      }
      return
    }
    if (walker.state === 'sniff') {
      walker.turn = Math.sin(this.time * 1.7) * .25
      this.face(walker, pos, dt, 2.5)
      if (!hid || hid.known) return walker.suspicion > .6 || !hid ? hunt() : 0
      if (walker.time < 0) {
        walker.state = 'walk'
        walker.to = null
        this.rounds(walker)
      }
      return
    }
    // to where it heard or lost him, a long look, a room or two more, and on
    if (walker.state === 'search') {
      if (walker.suspicion > 1 && walker.seen) return hunt()
      if (walker.wait > 0) {
        walker.wait -= dt
        walker.speed *= 1 - Math.min(1, dt * 5)
        walker.turn = Math.sin(this.time * 1.5) * 1.05
        if (hid && !hid.known && walker.distance < 7 && walker.los) this.face(walker, pos, dt, 1.5)
        return
      }
      walker.turn = Math.sin(this.time * 1.1) * .5
      if (!walker.to || this.go(walker, dt, nature.walk * 1.65)) {
        walker.wait = 2.4 + walker.luck.random() * 2.4
        if (walker.left-- < 0) {
          walker.state = 'walk'
          walker.suspicion = 0
          return this.rounds(walker)
        }
        const list = this.next(walker, walker.room).map(here => here[1])
        if (list.length) {
          this.send(walker, pick(list))
        } else {
          walker.to = null
        }
      }
      return
    }
    if (walker.state === 'hunt') {
      walker.turn = 0
      if (weak && walker.distance > 3.2 && !walker.cornered) return this.flee(walker)
      if (walker.los && !(hid && !hid.known)) {
        this.at(walker, pos)
      } else if (walker.lost < 1.3 && !(hid && !hid.known)) {
        walker.last = [...(hid ? game.sit.back : pos)]
        walker.lastRoom = this.world.current
      }
      if (walker.lost > 5 || hid && !hid.known && walker.lost > 1) return this.search(walker)
      const arm = hid ? .75 : 0
      if (walker.level && walker.distance < 1.75 + arm && walker.los) {
        this.face(walker, pos, dt, 7)
        if (walker.wind > 0) {
          walker.wind -= dt
          walker.reach = 1
          if (walker.wind <= 0) {
            walker.cooldown = 1.15
            walker.reach = 0
            audio.swipe(walker.pos)
            if (walker.distance < 2 + arm && !game.paused) {
              game.hurt(nature.damage, walker.pos, 'walker')
              if (hid) game.hideouts.out(true)
            }
          }
        } else if (walker.cooldown < 0) {
          walker.wind = .42
          audio.croak(walker.pos, 1)
        }
        return
      }
      walker.wind = 0
      walker.reach = 0
      if (walker.flinch > 0) {
        walker.speed *= Math.max(0, 1 - dt * 5)
        return
      }
      if ((walker.plan -= dt) < 0 && !(walker.legs[0]?.in)) {
        walker.plan = .3
        if (!this.send(walker, walker.lastRoom, walker.last)) this.toward(walker)
      }
      if (this.go(walker, dt, nature.run)) {
        walker.speed *= 1 - Math.min(1, dt * 6)
        if (walker.last) this.face(walker, walker.last, dt)
      }
      return
    }
    if (walker.state === 'flee') {
      if (this.go(walker, dt, nature.run * 1.18)) {
        walker.state = 'rest'
        walker.time = 150 + walker.luck.random() * 120
        walker.suspicion = 0
      }
      return
    }
    if (walker.state === 'rest') {
      walker.speed *= 1 - Math.min(1, dt * 5)
      walker.low = 1
      walker.turn = Math.sin(this.time * .5) * .2
      if (walker.suspicion > .6) {
        walker.suspicion = 0
        if (walker.distance < 3) {
          walker.cornered = 1
          return hunt()
        }
        return this.flee(walker)
      }
      if (walker.time < 0 && walker.health > nature.health * .4) {
        walker.state = 'walk'
        walker.to = null
        walker.cornered = 0
      }
    }
  }

  flee(walker) { // the room it can get to that is furthest from him, not past him
    const pos = this.game.player.pos
    const here = this.world.current
    const choices = (this.mine, this.reach(walker))
    const far = room =>
      Math.hypot((room.cx + room.width / 2) * CELL - pos[0], (room.cz + room.depth / 2) * CELL - pos[2])
    walker.state = 'flee'
    walker.wind = walker.reach = 0
    if (!walker.fled || this.time - walker.fled > 20) this.game.audio.roar(walker.pos, 1)
    walker.fled = this.time
    walker.cap = Math.max(walker.nature.health * .5,
      Math.min(walker.cap, walker.health + (walker.nature.health - walker.health) * .55))
    this.keep(walker)
    // nowhere to go
    for (const room of choices.sort((one, other) =>
      far(other) - far(one) + (one.type === 'corridor') * 9 - (other.type === 'corridor') * 9
    ).slice(
      0,
      14
    )) {
      const legs = this.route(walker, here => here.id === room.id)
      if (legs && !legs.some(leg => leg.to.id === here?.id && here.id !== walker.room.id) && room.id !== here?.id) {
        walker.legs = legs
        walker.to = this.middle(room)
        walker.path = null
        return
      }
    }
    walker.state = 'hunt'
    walker.cornered = 1
    walker.plan = 0
  }

  hurt(thisWalker, dmg, from, head) {
    if (thisWalker.state === 'dead') return
    const game = this.game
    const audio = game.audio
    thisWalker.health -= dmg
    thisWalker.show = this.time + 5
    thisWalker.flinch = Math.min(.5, dmg * .006)
    game.ui.foe(thisWalker.health / thisWalker.nature.health)
    if (head) audio.thud(thisWalker.pos)
    if (thisWalker.health <= 0) {
      thisWalker.state = 'dead'
      thisWalker.time = 0
      thisWalker.health = 0
      audio.fall(thisWalker.pos)
      game.save.walked = (game.save.walked || 0) + 1
      this.keep(thisWalker)
      const beat = thisWalker.beat.split(',').map(Number)
      const left = walkersAt(...beat).some((walker, i) => this.saved[thisWalker.beat + ':' + i] !== 0)
      game.ui.say(
        left
          ? 'It lies down slowly, the way a tired person would. Its eyes take a while to go out.'
          : `It lies down slowly, the way a tired person would. Its eyes take a while to go out.\nNothing else walks in ${
            sectionName(secX(thisWalker.room.cx), thisWalker.room.cy, secZ(thisWalker.room.cz))
          }, or in the sections beside it.`,
        9
      )
      game.store()
      return
    }
    this.keep(thisWalker)
    thisWalker.suspicion = 2
    this.at(thisWalker, from)
    if (thisWalker.health < thisWalker.nature.health * .3 && thisWalker.distance > 2 &&
      !thisWalker.cornered)
    {
      if (thisWalker.state !== 'flee') this.flee(thisWalker)
    } else if (thisWalker.state !== 'hunt') {
      thisWalker.state = 'hunt'
      thisWalker.plan = 0
      audio.roar(thisWalker.pos)
    } else if (dmg > 25 || thisWalker.luck.chance(.3)) audio.croak(thisWalker.pos, 1)
  }

  aim(eye, dir, max, assist = 0) { // head, chest, belly, legs. The head counts for more
    let best = null
    let nearest = max
    for (const animal of this.list) {
      if (animal.state === 'dead' || !this.world.visible.has(animal.room.id)) continue
      const size = animal.nature.size
      const stoop = animal.stoop
      const lean = .2 + animal.gait * .22 + stoop * .85
      const faces = [Math.sin(animal.yaw), Math.cos(animal.yaw)]
      const hip = (1.1 - (1 - Math.cos(.1 + stoop * .8)) * 1.05) * size
      const alongBody =
        distance => [animal.pos[0] + faces[0] * Math.sin(lean) * distance * size,
          animal.pos[1] + hip + Math.cos(lean) * distance * size,
          animal.pos[2] + faces[1] * Math.sin(lean) * distance * size]
      const test = (middle, radius, head) => {
        const v = middle.map((here, i) => here - eye[i])
        const distance = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]
        if (distance < .1 || distance > nearest) return
        if (Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - distance * distance)) <
          radius + distance * assist)
        {
          nearest = distance
          best = { animal, distance, kind: 'walker', head }
        }
      }
      const heading = alongBody(.86)
      heading[0] += faces[0] * .12
      heading[2] += faces[1] * .12
      for (const [share, amount] of [[.12, .17], [.34, .16], [.55, .2]]) test(alongBody(share), amount * size)
      for (const y of [.2, .5, .8]) test([animal.pos[0], animal.pos[1] + hip * y, animal.pos[2]], .15 * size)
      nearest += .12
      test(heading, .125 * size, 1)
      if (best && !best.head) {
        nearest -= .12
      } else if (best) best.distance = Math.min(best.distance, nearest)
    }
    return best
  }

  update(dt, noise) {
    const game = this.game
    const audio = game.audio
    this.time += dt
    if ((this.lookIn = (this.lookIn || 0) - dt) < 0) {
      this.lookIn = 1
      this.look()
    }
    let danger = 0
    const save = game.save
    this.list = this.list.filter(walker => {
      const pos = game.player.pos
      const sec = [secX(walker.room.cx), walker.room.cy, secZ(walker.room.cz)]
      if (this.renderer.ride || !this.ready(...sec) || walker.distance > 110) {
        this.leave(walker)
        return false
      }
      if (walker.state === 'dead') {
        walker.time += dt
        walker.up = -Math.min(1, walker.time / 1.15)
        walker.speed = 0
        walker.gait *= .9
        if (!walker.lay && walker.time > 1) {
          walker.lay = 1
          audio.thud(walker.pos)
          game.shake = Math.max(game.shake, .12)
        }
        return walker.time < 240 ||
          walker.distance < 25 && (walker.distance = Math.hypot(pos[0] - walker.pos[0], pos[2] - walker.pos[2]))
      }
      walker.health = Math.min(walker.cap, walker.health + dt / 150 * walker.nature.health * .1)
      this.sense(walker, dt, noise)
      this.act(walker, dt)
      walker.gait += (Math.min(1, walker.speed / 3) - walker.gait) * Math.min(1, dt * 6)
      if (walker.speed > .1 && walker.gait < .3) walker.gait += (.3 - walker.gait) * Math.min(1, dt * 6)
      const was = Math.floor(walker.phase / Math.PI)
      walker.phase += walker.speed * dt * (walker.speed > 2 ? 2.1 : 2.7) / walker.nature.size
      const near = walker.level && walker.distance < 40
      if (near && Math.floor(walker.phase / Math.PI) !== was) {
        audio.tread(walker.pos, walker.speed > 2 ? 1 : .6, walker.way ? 1 : .55)
        if (walker.distance < 7) game.shake = Math.max(game.shake, .09)
      }
      if (near && (walker.breathIn -= dt) < 0) {
        walker.breathIn = walker.speed > 2 ? 1.1 : 3.4 + walker.luck.random()
        if (walker.distance < 13 && walker.way) audio.breath(walker.pos, walker.state === 'rest' ? 1.4 : 1)
      }
      if (walker.health < walker.nature.health * .45 && walker.speed > .3 &&
        (walker.drip = (walker.drip || 0) - dt * walker.speed) < 0)
      {
        walker.drip = .7 + walker.luck.random() * 1.6
        if (this.drips.list.length >= 40) this.drips.list.shift()
        this.drips.list.push({
          pos: [walker.pos[0] + walker.luck.random() * .3 - .15, walker.pos[1] + .012,
            walker.pos[2] + walker.luck.random() * .3 - .15],
          yaw: walker.luck.random() * 6,
          phase: 0,
          speed: 0,
          size: .5 + walker.luck.random() * .8,
          id: 0
        })
      }
      const low = this.world.rooms.get(walker.room.id)?.size[1] < 2.6 ? .3 : 0
      const stoop = walker.low
        ? 1
        : Math.max(low,
          walker.duck ? .42 : walker.state === 'sniff' ? .5 : walker.state === 'hunt' && walker.distance < 3 ? .22 : 0)
      walker.stoop += (stoop - walker.stoop) * Math.min(1, dt * 4)
      walker.head += (Math.max(-1.1, Math.min(1.1, walker.turn)) - walker.head) * Math.min(1, dt * 3)
      walker.up += ((walker.reach || 0) - walker.up) * Math.min(1, dt * (walker.reach ? 9 : 5))
      if (walker.state === 'hunt' && walker.level) danger = Math.max(danger, 1 - walker.distance / 28)
      return true
    })
    if (danger > 0) game.brood.danger = Math.max(game.brood.danger, danger)
    const top = this.list.filter(walker => walker.show > this.time).sort((a, b) => b.show - a.show)[0]
    game.ui.foe(top ? top.health / top.nature.health : -1)
    this.danger = danger
    for (const key in this.herds) this.herds[key].list = []
    for (const walker of this.list) {
      if (this.world.visible.has(walker.room.id) ||
        walker.legs[0]?.in && this.world.visible.has(walker.legs[0].to.id))
      {
        this.herd(walker.kind).list.push(walker)
      } else {
        this.herd(walker.kind)
      }
    }
    for (const key in this.herds) this.sync(this.herds[key])
    if (this.drips.list.length || this.drips.geometry.instanceCount) this.drips.sync(this.renderer.origin)
  }

  sync(herd) {
    const origin = this.renderer.origin
    crowd(herd, herd.list, (one, places, poses, i) => {
      four(places, i, one.pos[0] - origin[0], one.pos[1] + .005, one.pos[2] - origin[2], one.yaw)
      four(poses, i, one.phase % 6.28318, one.gait, one.head + 4 * Math.round(one.stoop * 16), one.up)
    })
  }

  near(radius = 60) {
    return this.list.some(walker => walker.state !== 'dead' && walker.level && walker.distance < radius)
  }
}
