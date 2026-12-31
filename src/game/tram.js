// The tram ride. The car stands still in the ship and everything outside goes past it: he is moved to the stop he is
// going to as soon as the door has closed, and
// from then on only the tunnel (src/ship/tram.js) and two passing lamps follow the line. It is one straight line with
// all stops on it (line() in sections.js).
import { Mesh, Group } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { Geo } from '../ship/geo.js'
import { CELL, secX, secZ } from '../ship/core.js'
import { doorsOf } from '../ship/layout.js'
import { sectionName } from '../ship/plan.js'
import { line } from '../ship/sections.js'
import { tube, rail, hatch, stopGate, lampsAlong, PANES } from '../ship/tram.js'
import { toGeometry } from '../render/shape.js'
import { cap } from './dev.js'
import { Dice, numberOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('tram')

const GLASS = `
  fn pane(p: vec3f, cam: vec3f, n: vec3f, u: vec2f, on: f32) -> vec4f {
    let V = normalize(p - cam);
    let c = abs(dot(V, n));
    let fr = .04 + .96 * pow(1. - c, 5.);
    let R = reflect(V, n);
    var l = 0.;
    if (R.y > .02) {
      let h = p + R * ((2.54 - p.y) / R.y);
      l = smoothstep(.07, .025, abs(abs(h.z - 2.54) - .57)) * step(2.62, h.x) * step(h.x, 17.38);
    }
    let q = p.xy + p.zy;
    let s = fract(sin(dot(floor(q * vec2f(260., 90.)), vec2f(12.99, 78.2))) * 43758.5);
    let e = min(min(u.x, 1. - u.x) * 6., min(u.y * 3., (1. - u.y) * 9.));
    let grime = smoothstep(1., 0., e) * (.42 + .05 * s) + .01 * s;
    let run = smoothstep(.93, 1., fract(sin(floor(q.x * 34.) * 12.99) * 43758.5)) * .1 * u.y;
    let a = clamp(fr * .55 + grime * .4 + run, 0., .9);
    return vec4f(vec3f(.92, 1., .97) * l * fr * 1.6 * on + vec3f(.05, .05, .042) * (grime + run) * (.15 + on), a);
  }
`

const LINES = ['A voice, warm and slightly worn: "Please hold on. The car leans here. It always has."',
  '"This tram stops at every station. If it does not stop, it is not a station."',
  '"This seat may be needed by somebody more tired than you."',
  '"The line is one hundred and eleven years older than its conductor. Both are in good health."',
  '"Passengers are reminded that waving is free."',
  'The voice begins to say something, and only breathes. Then: "Thank you."',
  '"If you have left something on a tram, it is still there."', '"We are running on time." It does not say whose.',
  '"There is no smoking, and no hurry."']

export class Trams {
  constructor(game) {
    this.game = game
    this.on = null
    this.items = []
    this.live = 0
    this.lit = 1
  }

  make(draw) {
    const geo = new Geo(new Dice(draw.length + 71))
    geo.solid = false
    geo.low = this.game.renderer.tier.low
    geo.place({ rust: 1, grow: .8, grime: .75 })
    draw(geo, geo.dice)
    return toGeometry(geo.finish())
  }

  // once, the first time a car comes near: the whole tunnel, a piece round every stop and a plain one between two
  build() {
    this.group = new Group()
    this.game.renderer.scene.add(this.group)
    this.geo = {}
    this.items = []
    this.lamps = []
    const stops = line()
    const placeOf = stop => stop.car.cx * CELL
    const put = (key, x, draw, more) => {
      const mesh = this.mesh(key, draw)
      this.items.push({ mesh, x, ...more })
    }
    stops.forEach((stop, i) => {
      const x = placeOf(stop)
      const next = stops[i + 1] && placeOf(stops[i + 1])
      const name = nameOf(stop.station)
      put('dock', x, (geo, room) => {
        tube(geo, room)
        rail(geo, -10, 30)
      })
      put('gate' + i, x, geo => stopGate(geo, name), { gate: 1 })
      this.lamps.push(...lampsAlong(-10, 30).map(point => [point[0] + x, point[1], point[2]]))
      if (next) {
        const lamps = next - x - 40
        if (lamps > 0) {
          put('link' + lamps, x + 30, (geo, room) => {
            tube(geo, room, 0, lamps, false)
            rail(geo, 0, lamps)
          })
          this.lamps.push(...lampsAlong(0, lamps).map(point => [point[0] + x + 30, point[1], point[2]]))
        }
      }
    })
    put('hatch', placeOf(stops[0]) - 10, hatch)
    put('hatch', placeOf(stops.at(-1)) + 30, hatch)
    const material = this.game.renderer.material({
      name: 'tram window',
      attributes: { position: 'float32x3', normal: 'float32x3', uv: 'float32x2' },
      sees: 'back first',
      blend: 'over',
      code: [GLASS],
      gives: { at: 'vec3f', nrm: 'vec3f', uv: 'vec2f' },
      corner: 'o.at = v.position; o.nrm = v.normal; o.uv = v.uv;',
      dot: 'return pane(o.at, eye.at.xyz - me.world[3].xyz, o.nrm, o.uv, me.number.x);'
    })
    const places = []
    const directions = []
    const uvs = []
    const corners = []
    for (const [center, portion, index, x] of PANES) {
      const nearest = places.length / 3
      for (const [first, amount] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        places.push(center[0] + (x ? 0 : first * portion / 2), center[1] + amount * index / 2,
          center[2] + (x ? first * portion / 2 : 0))
        directions.push(x, 0, 1 - x)
        uvs.push((first + 1) / 2, (amount + 1) / 2)
      }
      corners.push(nearest, nearest + 1, nearest + 2, nearest, nearest + 2, nearest + 3)
    }
    const attributeOf = (numbers, size) => new Attribute(new Float32Array(numbers), size)
    this.glass = new Mesh(
      new Geometry({ position: attributeOf(places, 3), normal: attributeOf(directions, 3), uv: attributeOf(uvs, 2) },
        corners),
      material
    )
    this.glass.renderOrder = 9
    this.group.add(this.glass)
  }

  mesh(kind, draw) {
    const mesh = new Mesh(this.geo[kind] ||= this.make(draw), this.game.renderer.surface)
    mesh.rest = [numberOf('carriage', this.group.children.length) % 97, 60, 100]
    this.group.add(mesh)
    return mesh
  }

  start(from, to, name) { // from, to: the rooms the car stands in
    const world = this.game.world
    const dx = (to.cx - from.cx) * CELL
    const long = Math.abs(dx)
    const key = from => doorsOf(from)[0].key
    this.on = { from, to, name, long, dir: Math.sign(dx), gone: 0, speed: 0, time: 0, V: 14.5, said: 0, clack: 0,
      hum: 0, lines: new Dice(luck.random() * 1e9).shuffle([...LINES]) }
    const door = world.doors.get(key(from))
    if (door && door.target > .5) {
      world.toggle(door)
      this.game.audio.door(door.pos)
    }
    delete this.game.save.doors[key(from)]
    this.game.save.doors[key(to)] = 0
    world.hold = to.id
  }

  hurry() {
    const ride = this.on
    if (ride && !ride.skip && ride.go) {
      ride.skip = 1
      this.game.fadeTo = 1
      this.game.ui.say('You close your eyes. The rails sing.', 3)
    }
  }

  get busy() {
    return !!this.on
  }

  // before the picture is drawn: the shift between where the car stands and where it is on the line
  update(dt) {
    const game = this.game
    const world = game.world
    const renderer = game.renderer
    const audio = game.audio
    let ride = this.on
    let here = ride ? world.rooms.get((ride.moved ? ride.to : ride.from).id) : null
    if (!here) {
      let nearest = 60
      for (const room of world.rooms.values()) {
        if (room.room.type === 'tram') {
          const distance =
            Math.hypot(room.origin[0] + 10 - game.player.pos[0], room.origin[2] + 2 - game.player.pos[2]) +
            Math.abs(room.origin[1] - game.player.pos[1]) * 4
          if (distance < nearest) {
            nearest = distance
            here = room
          }
        }
      }
    }
    if (!here) {
      if (this.group) this.group.visible = false
      return
    }
    if (!this.group) this.build()
    if (ride) ride = this.ride(ride, dt, here) || (this.on = null)
    const origin = renderer.origin
    const group = this.group
    const going = ride?.go ? ride : null
    const farX = going
      ? going.from.cx * CELL + going.dir * going.gone
      : here.room.cx * CELL /* where on the line the car is */
    group.visible = here.mesh.visible
    group.position.set(here.origin[0] - origin[0], here.origin[1] - origin[1], here.origin[2] - origin[2])
    const dim = ride?.dark ?? 1
    this.glass.number = dim * renderer.env.power
    for (const { mesh, x, gate } of this.items) {
      const ahead = x - farX
      mesh.visible = ahead > -190 && ahead < 210 && !(gate && !going)
      if (mesh.visible) mesh.position.set(ahead, 0, 0)
    }
    if (!here.tramlit) {
      here.tramlit = here.lampsW.map(lamp => [...lamp.color])
      const y = here.origin[1]
      for (const lamp of here.lampsW) {
        lamp.min = [lamp.pos[0] - 7, y - 1.5, here.origin[2] - 1.2]
        lamp.max = [lamp.pos[0] + 7, y + 4, here.origin[2] + 5.2]
      }
      here.mover = [0, 1].map(() => ({ pos: [0, -99, 0], color: [2.1, 1.35, .7], burns: 1, reach: 9, min: [0, 0, 0],
        max: [0, 0, 0], brightness: 0, moving: 1 })
      )
      here.lampsW.push(...here.mover)
    }
    here.tramlit.forEach((tint, i) => {
      for (let j = 0; j < 3; j++) here.lampsW[i].color[j] = tint[j] * dim
    })
    const lamps = this.lamps.map(lamp => [lamp[0] - farX, lamp[1], lamp[2]]).sort((one, other) =>
      Math.abs(one[0] - 10) - Math.abs(other[0] - 10)
    )
    here.mover.forEach((lamp, i) => {
      const stop = lamps[i]
      const y = here.origin[1]
      if (!stop || Math.abs(stop[0] - 10) > 26) {
        lamp.pos[1] = -99
        return
      }
      lamp.pos = [here.origin[0] + stop[0], y + stop[1], here.origin[2] + stop[2]]
      lamp.min = [lamp.pos[0] - 9, y - 3, lamp.pos[2] - 7]
      lamp.max = [lamp.pos[0] + 9, y + 6, lamp.pos[2] + 7]
    })
    renderer.ride = !!going // nothing of the ship outside the car is there now
  }

  ride(trip, dt, here) { // returns the ride, or nothing when it is over
    const game = this.game
    const world = game.world
    const audio = game.audio
    const pos = game.player.pos
    trip.time += dt
    if (!trip.go) { // the door closes, the lamps drop out for a moment, and in the dark he is moved
      const door = world.doors.get(doorsOf(trip.moved ? trip.to : trip.from)[0].key)
      if (!trip.moved) {
        if (door && door.opening > .01) return trip
        if (world.current?.id !== trip.from.id) {
          world.hold = null
          delete game.save.doors[doorsOf(trip.to)[0].key]
          return
        }
        if (!world.rooms.has(trip.to.id)) {
          if (trip.time > 40) {
            world.hold = null
            game.ui.say('The motors hum, and think better of it.')
            return
          }
          return trip
        }
        const dx = (trip.to.cx - trip.from.cx) * CELL
        pos[0] += dx
        if (game.sit) { game.sit.back[0] += dx }
        trip.moved = 1
        trip.wait = 0
        trip.dark = .02
        world.current = trip.to
        world.hold = null
        audio.clunk(null)
        return trip
      }
      trip.wait += dt
      trip.dark = trip.wait < 1.1 ? .02 : trip.wait < 1.6 ? Math.sin(trip.wait * 60) > 0 ? .7 : .1 : 1
      if (trip.wait > 1.8) {
        trip.go = 1
        game.renderer.light.solo(here, world.rooms.values())
        audio.clunk(null)
        audio.tone(null, .06, 5, 48, 120, 'sawtooth', .4, 1.4)
        game.ui.say(`"Next stop: ${trip.name}."`, 5)
      }
      return trip
    }
    if (trip.skip === 1 && game.fade > .97) {
      trip.skip = 2
      trip.gone = Math.max(trip.gone, trip.long - 9)
      trip.speed = 3
      game.fadeTo = 0
    }
    const accel = 1.25
    const left = trip.long - trip.gone
    trip.speed = Math.min(trip.speed + accel * .85 * dt, trip.V, Math.sqrt(2 * accel * Math.max(0, left)) + .12)
    trip.gone = Math.min(trip.long, trip.gone + trip.speed * dt)
    const volume = trip.speed / 21
    if ((trip.hum -= dt) < 0) {
      trip.hum = .45
      audio.noise(null, .035 + .11 * volume, 1.1, 120 + 260 * volume, .6, 'lowpass', .3, .35)
      audio.tone(null, .012 + .018 * volume, .9, 62 + 190 * volume, 62 + 190 * volume, 'sawtooth', .3, .3)
    }
    if ((trip.clack += trip.speed * dt) > 8) {
      trip.clack -= 8
      audio.noise(null, .05 + .06 * volume, .05, 480, 1, 'lowpass', .4)
      after(() => audio.noise(null, .04 + .05 * volume, .05, 400, 1, 'lowpass', .4), 130)
    }
    const say = (trip.gone / trip.long > .3 && !trip.said) ||
      (trip.said === 1 && trip.long > 200 && trip.gone / trip.long > .62)
    if (say && !trip.skip) {
      game.ui.say(trip.lines[trip.said++], 7)
      audio.tone(null, .02, .3, 520, 500, 'sine', .5, .05)
    }
    game.shake = Math.max(game.shake, .05 + .1 * volume)
    game.lean = this.lean = Math.sin(trip.gone / 23) * .008 * volume + Math.sin(game.elapsed * 2.1) * .0025 * volume
    if (left < 9 && game.renderer.light.alone) {
      game.renderer.light.solo(null, world.rooms.values())
      for (const door of world.doors.values()) world.stamp(door)
    }
    if (left > .02) return trip
    game.lean = 0
    const door = world.doors.get(doorsOf(trip.to)[0].key)
    game.save.doors[doorsOf(trip.to)[0].key] = 0
    if (door && door.target < .5) {
      world.toggle(door)
      audio.door(door.pos)
    }
    audio.clunk(null)
    const section = trip.to.id.split(',').map(Number)
    game.ui.say(`${cap(trip.name)}. Deck ${trip.to.cy}.`, 5)
    game.store()
  }
}

const nameOf = station => sectionName(secX(station.cx), station.cy, secZ(station.cz))
