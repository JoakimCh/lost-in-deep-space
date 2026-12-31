// Wind-up toys: a tin man and a duck. He turns the key and off they go, ticking, until the spring is done. One that he
// has wound and walked away from
// is found walking again, once in the whole game, and it comes to him. Never explained.
import { pose } from '../render/poses.js'
import { MATERIAL } from '../ship/geo.js'
import { inst, start } from './insects.js'
import { Herd } from './fauna.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('toys')

// rig.x: 1 left leg, 2 right leg, 3 the key, 0 the rest. a: step phase, how wound (0-1), size, -
const POSE = pose(`
  fn posew(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
    var q = p;
    let on = a.y;
    let sw = sin(a.x) * on;
    let pv = select(0., 1., isN < .5);
    if (r.x > 2.5) {
      let k = a.x * .35;
      let o = vec2f(q.x, q.y - r.y * pv);
      q = vec3f(o.x * cos(k) - o.y * sin(k), o.x * sin(k) + o.y * cos(k) + r.y * pv, q.z);
    } else if (r.x > .5) {
      let t = sw * select(.5, -.5, r.x > 1.5);
      let y = q.y - r.y * pv;
      q = vec3f(q.x, y * cos(t) - q.z * sin(t) + r.y * pv, y * sin(t) + q.z * cos(t));
      q.y += max(sw * select(-1., 1., r.x > 1.5), 0.) * .006 * pv;
    }
    let e = sw * .09;
    q = vec3f(q.x * cos(e) - q.y * sin(e), q.x * sin(e) + q.y * cos(e), q.z);
    let c = cos(ip.w);
    let s = sin(ip.w);
    q = vec3f(q.x * c + q.z * s, q.y, -q.x * s + q.z * c) * mix(a.z, 1., isN);
    return select(q + ip.xyz, q, isN > .5);
  }
`)

const SMOOTH = { rust: 0, grow: .06, variant: 2 }
const TIN = { rust: .25, grow: .05 }

const rigged = (geo, build) => {
  const rig = []
  const part = (id, y, draw) => {
    const vertexStart = geo.vertexCount
    draw()
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++) {
      rig[firstVertex * 4] = id
      rig[firstVertex * 4 + 1] = y
    }
  }
  build(part)
  return inst(geo, rig)
}

const key = (geo, y, z) => {
  geo.set(MATERIAL.STEEL, [1.7, 1.45, .8], TIN).cyl([0, y, z], [0, y, z - .018], .003, .003, 8)
  for (const side of [-1, 1]) {
    geo.tube(
      Array.from({ length: 11 },
        (_, i) => [side * (.0095 + Math.cos(i * .628) * .0085), y + Math.sin(i * .628) * .0085, z - .02]),
      .0022,
      5
    )
  }
}

function man() {
  const geo = start(381)
  return rigged(geo, part => {
    part(0, 0, () => {
      geo.set(MATERIAL.CERAMIC, [.16, .42, .44], SMOOTH).slab(-.036, .062, -.022, .036, .132, .022, .005).slab(-.024,
        .14, -.019, .024, .182, .019, .006)
      geo.set(MATERIAL.CERAMIC, [.72, .14, .09], SMOOTH).slab(-.024, .078, .021, .024, .118, .0245, .002).slab(-.028,
        .056, -.018, .028, .064, .018, .002)
      geo.set(MATERIAL.STEEL, [1.6, 1.6, 1.55], TIN).cyl([0, .13, 0], [0, .142, 0], .011, .011, 10).cyl([0, .182, 0], [
        0,
        .204,
        0
      ], .0016, .0016, 5).blob(0, .206, 0, .0045, .0045, .0045, 8, 0).slab(-.015, .148, .018, .015, .153, .0205, .001)
      for (const side of [-1, 1]) geo.cyl([side * .0245, .163, 0], [side * .029, .163, 0], .008, .007, 10)
      for (const side of [-1, 1]) {
        geo.set(MATERIAL.CERAMIC, [.95, .82, .4], SMOOTH).cyl([side * .0105, .167, .0185], [side * .0105, .167, .0215],
          .0065, .006, 12)
        geo.set(MATERIAL.CERAMIC, [.03, .03, .03], SMOOTH).cyl([side * .0105, .167, .0212], [side * .0105, .167, .0222],
          .003, .003, 8)
        geo.set(MATERIAL.CERAMIC, [.95, .9, .75], SMOOTH).cyl([side * .012, .098, .0243], [side * .012, .098, .0262],
          .006, .006, 12)
      }
      for (const side of [-1, 1]) {
        geo.set(MATERIAL.CERAMIC, [.16, .42, .44], SMOOTH).cyl([side * .036, .12, 0], [side * .046, .12, 0], .009, .009,
          10).slab(
            side * .046 - .0055,
            .078,
            -.007,
            side * .046 + .0055,
            .126,
            .007,
            .003
          )
        geo.set(MATERIAL.CERAMIC, [.72, .14, .09], SMOOTH).slab(side * .046 - .006, .066, -.006, side * .046 + .006,
          .08, .012, .003)
      }
    })
    for (const [i, side] of [[1, -1], [2, 1]]) {
      part(i, .06, () => {
        geo.set(MATERIAL.CERAMIC, [.16, .42, .44], SMOOTH).slab(side * .017 - .01, .012, -.011, side * .017 + .01, .062,
          .011, .003)
        geo.set(MATERIAL.CERAMIC, [.72, .14, .09], SMOOTH).slab(side * .017 - .0125, 0, -.018, side * .017 + .0125,
          .014, .028, .003)
      })
    }
    part(3, .1, () => key(geo, .1, -.022))
  })
}

function duck() {
  const geo = start(382)
  const up = [.95, .72, .16]
  return rigged(geo, part => {
    part(0, 0, () => {
      geo.set(MATERIAL.CERAMIC, up, SMOOTH).blob(0, .062, -.004, .038, .034, .054, 18, 0).blob(0, .116, .03, .025, .026,
        .026, 16, 0)
        .cyl([0, .075, .022], [0, .105, .029], .021, .017, 14).cyl([0, .078, -.045], [0, .094, -.072], .02, .005, 10)
      geo.set(MATERIAL.CERAMIC, [.85, .32, .08], SMOOTH).blob(0, .11, .06, .014, .004, .016, 10, 0).blob(0, .1145, .057,
        .011, .005, .012, 10, 0)
      for (const side of [-1, 1]) {
        geo.set(MATERIAL.CERAMIC, [.03, .03, .03], SMOOTH).blob(side * .019, .123, .046, .0042, .005, .004, 8, 0)
        geo.set(MATERIAL.CERAMIC, [.18, .4, .5], SMOOTH).blob(side * .036, .066, -.01, .006, .019, .032, 12, 0)
      }
      geo.set(MATERIAL.CERAMIC, [.72, .14, .09], SMOOTH).cyl([0, .094, .026], [0, .098, .0275], .0205, .0195, 14)
    })
    for (const [i, side] of [[1, -1], [2, 1]]) {
      part(i, .038, () => {
        geo.set(MATERIAL.CERAMIC, [.85, .32, .08], SMOOTH).cyl([side * .017, .036, 0], [side * .017, .006, 0], .004,
          .004, 6).slab(
            side * .018 - .013,
            0,
            -.012,
            side * .018 + .013,
            .006,
            .03,
            .002
          )
      })
    }
    part(3, .072, () => key(geo, .072, -.056))
  })
}

const RUN = 14
const WHAT = { tin: 'tin man', duck: 'tin duck' }

export class Windups {
  constructor(game) {
    this.game = game
    this.herds = { tin: new Herd(game.renderer, 'x', 6, man(), POSE),
      duck: new Herd(game.renderer, 'x', 6, duck(), POSE) }
    this.buffer = []
    game.world.listeners.push((event, loaded) => {
      if (event === 'load') {
        this.load(loaded)
      } else if (event === 'unload') {
        for (const herd of Object.values(this.herds)) herd.list = herd.list.filter(toy => toy.loaded !== loaded)
      }
    })
  }

  load(loaded) {
    for (const toy of loaded.balls || []) {
      const herd = this.herds[toy.kind]
      if (!herd || herd.list.length >= herd.max) continue
      const wound = this.game.save.wound ||= {}
      for (const spot of toy.spots) {
        const pos = [loaded.origin[0] + spot[0], loaded.origin[1] + .012, loaded.origin[2] + spot[1]]
        if (this.game.world.solid(pos, .2, pos[1] + .03, pos[1] + .5, this.buffer, loaded.room).length) continue
        herd.list.push({ loaded, kind: toy.kind, pos, yaw: toy.size % 6.28, phase: 0, speed: 0, size: 1, id: 0,
          luck: luckOf('toy', loaded.room.seed, toy.size), left: 0, away: wound[loaded.id] ? 99 : 0,
          his: !!wound[loaded.id] })
        break
      }
    }
  }

  see(see) {
    const pos = this.game.player.pos
    for (const key in this.herds) {
      for (const toy of this.herds[key].list) {
        if (Math.hypot(toy.pos[0] - pos[0], toy.pos[2] - pos[2]) < 2.4 && Math.abs(toy.pos[1] - pos[1]) < 1) {
          see([toy.pos[0], toy.pos[1] + .08, toy.pos[2]], 2.6, .3, () =>
            toy.back === 2
              ? { label: 'The ' + WHAT[key], act: () => {
                toy.back = 3
                this.game.ui.say(
                  `The ${
                    WHAT[key]
                  } has stopped in front of you. The key gives one more small click.\nThe spring lasts a quarter of a minute. You have been gone a good deal longer than that.`,
                  10
                )
              } }
              : { label: `Wind the ${WHAT[key]}`, sub: toy.left > 1 ? 'It is walking' : '', act: () => this.wind(toy) })
        }
      }
    }
  }

  wind(toy) {
    const game = this.game
    const pos = game.player.pos
    const audio = game.audio
    for (let i = 0; i < 5; i++) {
      after(() => audio.noise(toy.pos, .1, .03, 2600 + i * 160, 2, 'bandpass', .2, .001), i * 130)
    }
    toy.wait = .8
    toy.left = RUN
    toy.his = true
    toy.away = 0
    toy.yaw = Math.atan2(toy.pos[0] - pos[0], toy.pos[2] - pos[2]) + (toy.luck.random() - .5) * .5
    ;(game.save.wound ||= {})[toy.loaded.id] = 1
    game.save.felt.wind = (game.save.felt.wind || 0) + 1
  }

  update(dt) {
    const game = this.game
    const pos = game.player.pos
    const world = game.world
    for (const herd of Object.values(this.herds)) {
      if (!herd.list.length && !herd.mesh.visible) continue
      for (const toy of herd.list) {
        const dx = pos[0] - toy.pos[0]
        const dz = pos[2] - toy.pos[2]
        const distance = Math.hypot(dx, dz)
        const seen = world.visible.has(toy.loaded.id) && distance < 14
        if (toy.his && !seen && toy.left <= 0) toy.away += dt
        if (!toy.back && toy.his && toy.away > 45 && seen && distance < 6.5 && distance > 2.2 && !game.save.felt.toy &&
          world.current?.id === toy.loaded.id)
        {
          toy.back = 1
          toy.left = 40
          game.save.felt.toy = 1
          game.save.hints++
        }
        if (seen && toy.away && !toy.back && distance < 5) toy.away = Math.max(0, toy.away - dt * 4)
        if ((toy.wait = (toy.wait || 0) - dt) > 0) continue
        if (toy.left > 0) {
          toy.left -= dt
          const slack = Math.min(1, toy.left / 3)
          const v = .17 * (.25 + .75 * slack)
          toy.speed = .5 * (.4 + .6 * slack)
          toy.phase += dt * 11 * (.3 + .7 * slack)
          if (toy.back === 1) {
            const toHim = Math.atan2(dx, dz)
            const angle = Math.atan2(Math.sin(toHim - toy.yaw), Math.cos(toHim - toy.yaw))
            toy.yaw += Math.max(-dt * 1.6, Math.min(dt * 1.6, angle))
            if (distance < .85) {
              toy.back = 2
              toy.left = 0
            }
          }
          if (toy.turn) {
            const time = Math.sign(toy.turn) * Math.min(Math.abs(toy.turn), dt * 1.8)
            toy.yaw += time
            toy.turn -= time
            if (Math.abs(toy.turn) < .01) toy.turn = 0
          } else {
            const pos = [toy.pos[0] + Math.sin(toy.yaw) * v * dt, toy.pos[1], toy.pos[2] + Math.cos(toy.yaw) * v * dt]
            const from = [pos[0] + Math.sin(toy.yaw) * .04, pos[1], pos[2] + Math.cos(toy.yaw) * .04]
            const room = world.roomAtPos(pos[0], pos[1], pos[2])
            if (room?.id !== toy.loaded.id ||
              world.solid(from, .045, pos[1] + .03, pos[1] + .16, this.buffer, toy.loaded.room).length)
            {
              toy.turn = (luck.chance(.5) ? -1 : 1) * (.7 + luck.random() * 1.3)
            } else if (distance > .3) toy.pos = pos
          }
          if (Math.floor(toy.phase / 3.1416) !== toy.tickIn) {
            toy.tickIn = Math.floor(toy.phase / 3.1416)
            game.audio.noise(toy.pos, .045, .018, toy.tickIn & 1 ? 3100 : 2500, 3, 'bandpass', .25, .001)
          }
        } else {
          toy.speed = 0
        }
      }
      herd.sync(game.renderer.origin)
    }
  }
}
