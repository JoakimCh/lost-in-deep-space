// The weaver: one big spider to a tunnel deck, in a funnel of silk in the wall, and a smaller one in some of the ducts
// above the corridors (ship/lair.js; ship/webs.js says where).
// It feels him walk, sooner through a sheet of
// silk, and comes along the wall and the ceiling. It cannot stand the lamp: held on it, it backs into its hole for a
// while. It never crosses a fan or leaves the tunnel.
// Position: metres along the tube (x) and the angle round it (-PI/2 is the floor), as in ship/tunnels.js. A duct above
// a corridor is square: the angle is the same, and LOFT says how far its walls are.
import { pose } from '../render/poses.js'
import { MATERIAL, curve } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { inst, start } from './insects.js'
import { TUBE } from '../ship/tunnels.js'
import { HOME, HOLE } from '../ship/lair.js'
import { LOFT } from '../ship/loft.js'
import { chanceOf, luckOf } from '../lib/chance.js'

const luck = luckOf('weaver')
const MOST = 6 // in all the rooms that are loaded. Only those in sight are drawn
// the turn of a that lies closest to `to`
const PI = Math.PI
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle))
const near = (angle, to) => to + wrap(angle - to)

// ip: place, heading. ia.x step, ia.y 0-1 walking, 2-3 rearing up, below 0 curled up dead; ia.z size, ia.w angle round
// the tube. rig: swing, lift, step offset, how far out on a leg (front pair below 0)
const POSE = pose(
  `
    fn posew(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      var q = p;
      let rear = clamp(a.y - 2., 0., 1.);
      let walk = select(clamp(a.y, 0., 1.), 0., a.y > 1.5);
      let curl = clamp(-a.y, 0., 1.);
      let k = abs(r.w);
      if (isN < .5) {
        let c = sin(a.x + r.z);
        q.z += c * r.x * walk;
        q.y += max(0., cos(a.x + r.z)) * r.y * walk;
        if (r.w < 0.) {
          q.y += k * k * .62 * rear;
          q.z -= k * .1 * rear;
        }
        if (k < .01) { q.y += (p.z * .55 + .05) * rear; }
        q = mix(q, vec3f(p.x * (1. - .74 * k), p.y + .12 * sin(k * 3.) - .1 * k, p.z * (1. - .7 * k)), curl);
        q *= a.z;
      }
      let n = vec3f(0., -sin(a.w), -cos(a.w));
      let e2 = vec3f(0., n.z, -n.y);
      let f = vec3f(cos(ip.w), 0., 0.) + e2 * sin(ip.w);
      let s = cross(n, f);
      var o = s * q.x + n * q.y + f * q.z;
      if (isN < .5) {
        let t = dot(o, e2);
        o += n * t * t / (3.2 * a.z) * smoothstep(.15, .7, 1. + sin(a.w)) * (1. - curl) + ip.xyz;
      }
      return o;
    }
  `
)

function body() {
  const clean = { rust: 0, grow: 0 }
  const geo = start(301)
  const rig = []
  const put = (vertexStart, pose) => {
    for (let firstVertex = vertexStart; firstVertex < geo.vertexCount; firstVertex++)
      pose(firstVertex).forEach((v, index) => {
        rig[firstVertex * 4 + index] = v
      })
  }
  const dark = [.5, .37, .28]
  const pale = [1.45, 1.05, .62]
  // chevrons
  geo.set(MATERIAL.FUR, dark, clean).blob(0, .2, -.24, .125, .115, .185, 20, .02).blob(0, .165, .03, .095, .06, .125,
    16, .02)
  geo.set(MATERIAL.FUR, pale, clean)
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1]) {
      geo.tube([[0, .316 - i * i * .0035, -.17 - i * .05], [side * .045, .302 - i * i * .004, -.19 - i * .05], [
        side * (.085 - i * .006),
        .262 - i * i * .003,
        -.18 - i * .05
      ]], time => .0085 * (1.1 - time * .8), 4)
    }
  }
  // bristles
  geo.set(MATERIAL.FUR, [1.6, 1.25, .9], clean)
  for (let i = 0; i < 90; i++) {
    const weaver = i * 2.4
    const lift = -1.1 + (i * .618 % 1) * 2.2
    const dir = [Math.cos(weaver) * Math.cos(lift), Math.abs(Math.sin(weaver)) * Math.cos(lift), Math.sin(lift)]
    geo.cyl([dir[0] * .118, .2 + dir[1] * .11, -.24 + dir[2] * .175], [dir[0] * .152, .2 + dir[1] * .148,
      -.255 + dir[2] * .21], .0022, .0004, 3, false)
  }
  for (const side of [-1, 1]) {
    geo.set(MATERIAL.FUR, dark, clean).cyl([side * .02, .21, -.415], [side * .035, .225, -.475], .012, .004, 6)
  }
  geo.set(MATERIAL.EYE, [1, 1, 1], clean)
  for (const [x, y, z, radiusX] of [[.019, .213, .128, .0145], [.05, .206, .115, .011], [.03, .192, .144, .01], [.062,
    .188, .122, .009]])
  {
    for (const side of [-1, 1]) geo.blob(side * x, y, z, radiusX, radiusX, radiusX, 9, 0)
  }
  for (const side of [-1, 1]) {
    geo.set(MATERIAL.FUR, [.8, .5, .34], clean).tube([[side * .032, .165, .13], [side * .036, .15, .175], [side * .034,
      .11, .19]], time => .03 * (1.05 - time * .35), 9)
    geo.set(MATERIAL.CERAMIC, [.09, .04, .03], clean).tube(
      curve([[side * .034, .108, .19], [side * .03, .07, .2], [side * .018, .04, .178]], 6),
      time => .0115 * (1.05 - time),
      7
    )
  }
  put(0, () => [0, 0, 0, 0])
  // feelers
  for (const side of [-1, 1]) {
    const firstVertex = geo.vertexCount
    geo.set(MATERIAL.FUR, pale, clean).tube(
      curve([[side * .06, .16, .12], [side * .095, .2, .2], [side * .075, .12, .265], [side * .07, .04, .285]], 9),
      time => .0145 * (1.15 - time * .5),
      6
    )
    put(firstVertex, i => [.01, .02, side, 0])
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const angle = [1.02, .36, -.34, -1.0][i]
      const ahead = Math.cos(angle) * side
      const sine = Math.sin(angle)
      const distance = [.74, .64, .62, .76][i]
      const firstVertex = geo.vertexCount
      const strandAt = (share,
        y) => [side * .06 + ahead * distance * share, y, .045 - i * .035 + sine * distance * share]
      const joints = [strandAt(0, .16), strandAt(.17, .24), strandAt(.42, .36), strandAt(.6, .27), strandAt(.82, .1),
        strandAt(1, 0)]
      const WIDTHS = [.03, .031, .024, .019, .014, .006]
      for (let index = 0; index < 5; index++) {
        const start = joints[index]
        const finish = joints[index + 1]
        const end = start.map((v, index) => v + (finish[index] - v) * .72)
        geo.set(MATERIAL.FUR, dark, clean).cyl(start, end, WIDTHS[index], WIDTHS[index] * .4 + WIDTHS[index + 1] * .6,
          9, false)
        geo.set(MATERIAL.FUR, pale, clean).cyl(end, finish, WIDTHS[index] * .3 + WIDTHS[index + 1] * .75,
          WIDTHS[index + 1], 9, false)
        geo.set(MATERIAL.FUR, dark, clean).blob(...finish, WIDTHS[index + 1] * 1.08, WIDTHS[index + 1] * 1.08,
          WIDTHS[index + 1] * 1.08, 8, 0)
        geo.set(MATERIAL.FUR, [1.6, 1.25, .9], clean)
        for (let index = 0; index < 7; index++) {
          const u = (index + .5) / 7
          const beat = index * 2.4
          const x = start.map((v, index) => v + (finish[index] - v) * u)
          geo.cyl(x, [x[0] + Math.cos(beat) * .036, x[1] + Math.abs(Math.sin(beat)) * .034 + .004,
            x[2] + Math.sin(beat) * .03], .0016, .0003, 3, false)
        }
      }
      put(firstVertex, v => {
        const edge = Math.min(1,
          Math.hypot(geo.pos[v * 3] - side * .06, geo.pos[v * 3 + 2] - (.045 - i * .035)) / distance)
        return [edge * .13, edge * .09, ((i + (side > 0)) % 2) * PI + i * .35, i ? edge : -edge]
      })
    }
  }
  return inst(geo, rig)
}

export class Weavers {
  constructor(game) {
    const { renderer, world } = Object.assign(this, { game, renderer: game.renderer, world: game.world })
    this.herd = new Herd(renderer, 'w', MOST, body(), POSE)
    this.numb = 0
    world.listeners.push((event, loaded) => {
      if (event === 'load') {
        this.add(loaded)
      } else if (event === 'unload') this.herd.list = this.herd.list.filter(weaver => weaver.home !== loaded.id)
    })
  }

  get list() {
    return this.herd.list
  }

  add(loaded) {
    const room = loaded.room
    const [originX, originY, originZ] = loaded.origin
    if (this.list.length >= MOST || this.list.some(weaver => weaver.home === loaded.id)) return
    if (room?.lair) {
      this.settle(loaded, { floor: originY, middle: originZ + 2, holeX: originX + HOME })
    } else if (room?.loftLair) {
      const { from, to, z, home } = room.loftLair
      this.settle(loaded, { floor: originY + LOFT.floor, middle: originZ + z, holeX: originX + home,
        min: originX + from + .5, max: originX + to - .5 })
    }
  }

  // floor and middle: the height and the z of the tunnel it lives in; holeX: where its hole is. min and max: the ends of
  // a small duct. In the large tunnels reach() finds them
  settle(loaded, place) {
    const room = loaded.room
    const loft = place.min !== undefined
    const big = !loft && room.big
    const dead = this.game.save.taken[loaded.id + ':w']
    this.list.push({
      ...place,
      loft,
      home: loaded.id,
      room,
      big: +!!big,
      size: big ? 1 : .5,
      x: place.holeX,
      angle: HOLE,
      heading: 2.2,
      roll: HOLE,
      inHole: 0,
      phase: 0,
      speed: 0,
      state: dead ? 'dead' : 'sit',
      time: 0,
      aware: 0,
      lit: 0,
      cooldown: 0,
      wind: 0,
      rear: 0,
      curl: 0,
      health: big ? 90 : 55,
      tries: 0,
      // not in a duct, where he can neither stand up nor run
      mad: !loft && chanceOf('mad', room.seed) < .38,
      away: 0,
      pos: [0, 0, 0]
    })
    const weaver = this.list.at(-1)
    if (weaver.mad) weaver.health *= 1.35
    if (dead) {
      weaver.angle = near(-PI / 2, HOLE)
      weaver.x += 1
      weaver.curl = 1
      weaver.lie = 1
    }
    this.spot(weaver)
  }

  // Where the angle puts it, and which way is up for its feet
  spot(weaver) {
    const sine = Math.sin(weaver.angle)
    const cosine = Math.cos(weaver.angle)
    const back = weaver.inHole * .5 * weaver.size
    let up
    let across
    let wall // the angle its feet push against
    if (weaver.loft) {
      const toSide = LOFT.wide / Math.max(1e-4, Math.abs(cosine))
      const toFloor = LOFT.high / Math.max(1e-4, Math.abs(sine))
      const away = Math.min(toSide, toFloor)
      up = LOFT.middle - LOFT.floor + sine * away
      across = cosine * away
      wall = toFloor < toSide ? Math.sign(sine) * PI / 2 : cosine > 0 ? 0 : PI
    } else {
      const { radius, y: farY } = TUBE[weaver.big]
      const floor = farY + sine * radius < 0
      up = floor ? .005 : farY + sine * radius
      across = cosine * (floor ? farY / -sine : radius)
      wall = floor ? -PI / 2 : weaver.angle
    }
    weaver.want = near(wall, weaver.roll)
    weaver.pos = [weaver.x, weaver.floor + up + sine * back, weaver.middle + across + cosine * back]
    if (weaver.curl > .5) {
      weaver.want = near(PI / 2, weaver.roll)
      weaver.pos[1] = weaver.floor + .34 * weaver.size
    }
  }

  // Is he, or whoever is meant, in the same tunnel or duct
  inside(weaver, pos, here) {
    return Math.abs(pos[1] - weaver.floor) < 1.2 && (weaver.loft
      ? here?.type === 'corridor' && Math.abs(pos[2] - weaver.middle) < LOFT.wide + .2
      : here?.type === 'duct')
  }

  // How far the tunnel goes on without a fan or a shaft
  reach(weaver) {
    if (weaver.loft) return
    let nextRoom = weaver.room
    let nearRoom = weaver.room
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const room = dir < 0 ? nextRoom : nearRoom
        const neighbour = this.world.others(room).find(([doorKey, next]) =>
          doorKey && next?.type === 'duct' && this.world.doors.get(doorKey)?.kind === 'duct' &&
          Math.sign(next.cx - room.cx) === dir
        )?.[1]
        if (!neighbour) break
        dir < 0 ? nextRoom = neighbour : nearRoom = neighbour
      }
    }
    weaver.min = nextRoom.cx * 4 + .9
    weaver.max = (nearRoom.cx + nearRoom.width) * 4 - .9
  }

  wake(weaver, much) {
    if (weaver.state === 'dead') return
    weaver.aware = Math.max(weaver.aware, much)
  }

  hear(pos, range) {
    for (const weaver of this.list) {
      if (Math.hypot(weaver.pos[0] - pos[0], weaver.pos[2] - pos[2]) < range && Math.abs(weaver.pos[1] - pos[1]) < 4 &&
        weaver.state !== 'dead')
      {
        this.wake(weaver, 1.5)
      }
    }
  }

  // as in brood.js. The shell of a tunnel is a box, and the animal may stand outside it
  aim(eye, dir, max, assist = 0) {
    let best = null
    let nearest = max + 1.1
    for (const animal of this.list) {
      // not through the ceiling of the corridor
      if (animal.state === 'dead' || animal.inHole > .7 || animal.loft && eye[1] < animal.floor) continue
      const neighbour = [0, -Math.sin(animal.roll), -Math.cos(animal.roll)]
      const middle = animal.pos.map((v, i) => v + neighbour[i] * .18 * animal.size)
      const v = middle.map((x, i) => x - eye[i])
      const distance = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]
      if (distance < .1 || distance > nearest) continue
      const off = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - distance * distance))
      if (off < .3 * animal.size + .05 + distance * assist) {
        nearest = distance
        best = { animal, distance, kind: 'weaver' }
      }
    }
    return best
  }

  hurt(weaver, dmg) {
    const game = this.game
    if (weaver.state === 'dead') return
    weaver.health -= dmg
    weaver.wind = 0
    game.audio.hiss(weaver.pos)
    this.wake(weaver, 2)
    if (weaver.health > 0) {
      if (!weaver.mad && dmg > 10 && (weaver.sore = (weaver.sore || 0) + dmg) > 40) {
        weaver.sore = 0
        this.flee(weaver, 14)
      }
      return
    }
    weaver.state = 'dead'
    weaver.time = 0
    weaver.angle = near(weaver.angle, 0)
    game.save.taken[weaver.home + ':w'] = 1
    game.audio.screech(weaver.pos, false, true)
    game.ui.say('It lets go of the wall, and folds its legs in like a hand closing.\nThe silk will stay up for years.',
      8)
  }

  kick(weaver) {
    const game = this.game
    if (game.kickWait > 0) return
    game.kickWait = .7
    game.audio.thud(weaver.pos)
    game.shake = Math.max(game.shake, .15)
    this.hurt(weaver, 14)
  }

  see(see) {
    const pos = this.game.player.pos
    for (const weaver of this.list) {
      if (weaver.loft && !this.inside(weaver, pos, this.world.current)) continue
      if (weaver.state !== 'dead' && weaver.inHole < .5) {
        see(weaver.pos, 1.9, .55,
          () => ({ label: 'Kick it',
            sub: weaver.mad && weaver.rage ? 'The lamp only makes it worse' : 'It does not like the lamp either',
            act: () => this.kick(weaver) }))
      } else if (weaver.state === 'dead' && weaver.lie) {
        see(weaver.pos, 2, .5, () => ({ label: 'The weaver', act: () =>
          this.game.ui.say('Dry already. It weighs less than the lamp.', 6) }))
      }
    }
  }

  // it rears up at the light instead of backing away from it. That is the sign: run for a fan or a hatch, or have
  // something to hit it with
  rage(weaver) {
    const game = this.game
    weaver.rage = 1
    weaver.show = 1.1
    weaver.wind = 0
    game.audio.screech(weaver.pos, false)
    game.shake = Math.max(game.shake, .2)
    if (!game.save.felt.weavermad) {
      game.save.felt.weavermad = 1
      game.ui.say('It rises into the light and screams at it. This one is not going back into its hole.', 7)
    }
  }

  flee(weaver, rest) {
    if (weaver.state === 'flee' || weaver.state === 'dead') return
    weaver.state = 'flee'
    weaver.rest = rest
    weaver.wind = 0
    this.game.audio.patter(weaver.pos)
  }

  update(dt, noise) {
    this.numb = Math.max(0, this.numb - dt)
    if (!this.list.length) return this.herd.geometry.instanceCount && this.herd.sync(this.renderer.origin)
    const game = this.game
    const pos = game.player.pos
    const save = game.save
    const point = [pos[0], pos[1] + game.player.height, pos[2]]
    const dir = game.player.dir()
    const here = this.world.current
    const audio = game.audio
    for (const weaver of this.list) {
      const radius = weaver.loft ? .47 : TUBE[weaver.big].radius
      const inTube = this.inside(weaver, pos, here)
      const chest = [pos[0], pos[1] + game.player.height * .62, pos[2]]
      const v = weaver.pos.map((x, i) => x - point[i])
      const away = Math.hypot(...v)
      const distance = Math.hypot(...weaver.pos.map((x, i) => x - chest[i]))
      const dx = Math.abs(pos[0] - weaver.x)
      weaver.time -= dt
      weaver.cooldown -= dt
      if ((weaver.rethink = (weaver.rethink || 0) - dt) < 0) {
        weaver.rethink = .6
        this.reach(weaver)
      }
      const can = inTube && pos[0] > weaver.min - .4 && pos[0] < weaver.max + .4
      if (weaver.state === 'dead') { // it falls, and lies on its back
        if (!weaver.lie) {
          weaver.curl = Math.min(1, weaver.curl + dt * 2.2)
          weaver.vy = (weaver.vy || 0) + dt * 9
          const y = weaver.floor + .34 * weaver.size
          weaver.pos[1] = Math.max(y, weaver.pos[1] - weaver.vy * dt)
          weaver.pos[2] += (weaver.middle - weaver.pos[2]) * dt * 2
          weaver.want = near(PI / 2, weaver.roll)
          if (weaver.pos[1] <= y && weaver.curl >= 1) {
            weaver.lie = 1
            audio.thud(weaver.pos)
          }
        }
        weaver.roll += (weaver.want - weaver.roll) * Math.min(1, dt * 6)
        continue
      }
      const seen = game.lampOn && save.lamp > 0 && weaver.inHole < .6 && away < 8.5 &&
        (v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) / away > .92 && inTube
      if (can) { // what it feels through the floor, and through the silk
        const innerNoise = (game.player.air || weaver.loft
          ? game.player.moving > 2.2 ? 1.1 : game.player.moving > .4 ? .55 : .15
          : noise) *
          (1.5 - dx / 6)
        if (dx < 8 && innerNoise > 0)
          weaver.aware += dt * innerNoise
        if (dx < 1.1) weaver.aware += dt * .3
        weaver.aware -= dt * .3
      } else {
        weaver.aware -= dt * .5
      }
      weaver.aware = Math.max(0, Math.min(2.5, weaver.aware))
      weaver.lit = Math.max(0, weaver.lit + (seen ? dt * (away < 4.5 ? 1.25 : .8) : -dt * .35))
      let go = null
      let pace = 0
      let up = 0
      if (weaver.state === 'in') {
        weaver.inHole = Math.min(1, weaver.inHole + dt * 2.5)
        if (weaver.time < 0) {
          if (can && weaver.aware > 1 && dx > 1.2) {
            weaver.state = 'hunt'
          } else if (!can || dx > 5) {
            weaver.state = 'sit'
            audio.click(weaver.pos)
          } else {
            weaver.time = 1.5
          }
        }
      } else {
        weaver.inHole = Math.max(0, weaver.inHole - dt * 2.5)
      }
      if (weaver.state === 'sit') {
        if (weaver.lit > 2.4 && !weaver.mad) {
          this.flee(weaver, 16)
        } else if (weaver.lit > 1.2 && weaver.mad && can) {
          weaver.state = 'hunt'
          weaver.lost = 0
        } else if (weaver.aware > 1 && can) {
          weaver.state = 'hunt'
          weaver.lost = 0
          audio.patter(weaver.pos)
          audio.hiss(weaver.pos)
          if (!save.felt.weaver) {
            save.felt.weaver = 1
            game.ui.say('It has felt you walk. Something that lives in the dark will not like the lamp.', 7)
          }
        }
      }
      if (weaver.state === 'hunt') {
        if (can) {
          weaver.lost = 0
        } else {
          weaver.lost = (weaver.lost || 0) + dt
        }
        const reach = weaver.big ? 1.5 : .95
        if (weaver.mad && weaver.lit > .9 && !weaver.rage) this.rage(weaver) // some of them are past being afraid
        if (weaver.show > 0) {
          weaver.show -= dt
          up = 1
          go = [pos[0], this.on(weaver, pos)]
          if (luck.chance(dt * 5)) audio.hiss(weaver.pos)
        } else if (!weaver.mad && weaver.lit > (weaver.big ? 2.6 : 2)) {
          this.flee(weaver, 22 + weaver.holeX % 7)
          if (++weaver.tries > 1 && !weaver.loft) {
            weaver.mad = true
            weaver.health += 25
          }
          if (!save.felt.weaverlamp) {
            save.felt.weaverlamp = 1
            game.ui.say('It goes backwards, into its hole. Not for long.', 6)
          }
        } else if (weaver.lost > 3) {
          this.flee(weaver, 5)
        } // after a bite it climbs away
        else if (weaver.off > 0) {
          weaver.off -= dt
          go = [weaver.x + (weaver.x > pos[0] ? 3 : -3), near(weaver.side > 0 ? 1.35 : PI - 1.35, weaver.angle)]
          pace = 2.4
        } else if (weaver.wind > 0) {
          if ((weaver.wind -= dt) <= 0) {
            weaver.cooldown = 1.7
            if (distance < reach * 1.2 && can) {
              audio.bite(weaver.pos, false)
              game.hurt(weaver.big ? 14 : 9, weaver.pos, 'weaver')
              this.numb = 5
              weaver.off = 1.3
              if (!save.felt.numb) {
                save.felt.numb = 1
                game.ui.say('It has bitten you. Your legs go slow and far away. It passes.', 6)
              }
            }
          }
          up = 1
          go = [pos[0], this.on(weaver, pos)]
        } else if (distance < reach && weaver.cooldown < 0) {
          weaver.wind = seen && !weaver.mad ? .8 : .5
          audio.hiss(weaver.pos)
        } else if (can) {
          const where = this.on(weaver, pos)
          weaver.side = Math.cos(where)
          go = [pos[0],
            dx > 2.4 ? near((weaver.side > 0 ? .75 : PI - .75) + Math.sin(weaver.x * .8) * .45, weaver.angle) : where]
          pace = (weaver.big ? 2.7 : 2.05) * (weaver.mad ? weaver.rage ? 1.12 : 1 : seen ? .28 : 1)
          if (distance < reach * .8) pace = 0
        }
      } else if (weaver.state === 'flee') {
        go = [weaver.holeX, near(HOLE, weaver.angle)]
        pace = 3.6
        if (Math.abs(go[0] - weaver.x) < .12 && Math.abs(go[1] - weaver.angle) < .12) {
          weaver.state = 'in'
          weaver.time = weaver.rest
          weaver.lit = 0
          weaver.aware = 0
        }
      }
      if (go && (weaver.inHole < .3 || weaver.state === 'flee')) { // along the skin of the tube
        const goX = Math.max(weaver.min, Math.min(weaver.max, go[0])) - weaver.x
        const goTurn = (go[1] - weaver.angle) * radius
        const away = Math.hypot(goX, goTurn)
        const want = away > .04 ? pace : 0
        weaver.speed += (want - weaver.speed) * Math.min(1, dt * 9)
        if (away > .02) {
          const angle = Math.atan2(-goTurn, goX)
          const distance = Math.min(away, weaver.speed * dt)
          weaver.heading += wrap(angle - weaver.heading) * Math.min(1, dt * 8)
          weaver.x += goX / away * distance
          weaver.angle += goTurn / away * distance / radius
        }
      } else {
        weaver.speed *= 1 - Math.min(1, dt * 9)
      }
      if (weaver.speed > .8 && (weaver.patterWait = (weaver.patterWait || 0) - dt) < 0) {
        weaver.patterWait = .34
        audio.patter(weaver.pos)
      }
      weaver.phase += weaver.speed * dt * 9.5 / weaver.size
      weaver.rear += (up - weaver.rear) * Math.min(1, dt * 11)
      this.spot(weaver)
      weaver.roll += (weaver.want - weaver.roll) * Math.min(1, dt * 9)
      if (weaver.state === 'hunt' && can) game.brood.danger = Math.max(game.brood.danger, 1 - dx / 20)
    }
    this.silk(pos, here)
    this.herd.sync(this.renderer.origin)
    for (let i = 0; i < this.list.length; i++) {
      const weaver = this.list[i]
      this.herd.ip.array.set([weaver.pos[0] - this.renderer.origin[0], weaver.pos[1],
        weaver.pos[2] - this.renderer.origin[2], weaver.heading], i * 4)
      this.herd.ia.array.set([weaver.phase,
        weaver.curl > 0 ? -weaver.curl : weaver.rear > .05 ? 2 + weaver.rear : Math.min(1, weaver.speed / .6),
        weaver.size, weaver.roll], i * 4)
    }
  }

  // The angle that puts it beside him, down on the floor if he keeps to the middle; on the side it is on already
  on(weaver, pos) {
    const across = pos[2] - weaver.middle
    const margin = weaver.loft ? .22 : weaver.big ? .55 : .4
    const room = weaver.loft ? LOFT.wide : TUBE[weaver.big].radius * .9
    const middle = weaver.loft ? LOFT.middle - LOFT.floor : TUBE[weaver.big].y
    const side = Math.abs(Math.cos(weaver.angle)) > .15 && Math.cos(weaver.angle) * across < room - margin
      ? Math.sign(Math.cos(weaver.angle))
      : across > 0
      ? -1
      : 1
    return near(Math.atan2(.22 - middle, across + side * margin), weaver.angle)
  }

  silk(pos, here) { // walking through a sheet: it holds on to him for a moment, and somebody hears
    const room = here?.type === 'duct' && this.world.rooms.get(here.id)
    const was = this.lastX
    this.lastX = pos[0]
    if (!room?.sheets?.length || was === undefined || Math.abs(was - pos[0]) > 1) return
    const tube = TUBE[+!!here.big]
    for (const [x, side, amount] of room.sheets) {
      const farX = room.origin[0] + x
      if ((was - farX) * (pos[0] - farX) > 0 || was === pos[0] ||
        side * (pos[2] - room.origin[2] - 2) < amount - (here.big ? .2 : .08))
      {
        continue
      }
      this.numb = Math.max(this.numb, 1.2)
      this.game.audio.noise(pos, .12, .35, 2600, .7, 'bandpass', .2, .04, 900)
      let any = 0
      for (const weaver of this.list) {
        if (weaver.state !== 'dead' && !weaver.loft && Math.abs(weaver.floor - pos[1]) < 1.2 &&
          Math.abs(weaver.x - pos[0]) < 26)
        {
          this.wake(weaver, 1.6)
          any = 1
        }
      }
      if (!this.game.save.felt.silk) {
        this.game.save.felt.silk = 1
        this.game.ui.say(
          any
            ? 'It clings to your face and hands. Somewhere along the tunnel, the other end of it moves.'
            : 'It clings to your face and hands.',
          7
        )
      }
    }
  }
}
