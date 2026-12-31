// The stream, when he pees. Every bit of it is thrown with a speed, falls, and lands on whatever is really drawn there:
// in the bowl, in the funnel of the recycler, on the rim, on the wall, on his boots.
// He aims with his eyes: it is thrown so that it comes down where he looks, as far as the pressure goes. The pressure
// falls towards the end. Sober his aim sways a little, drunk a lot.
import { pose } from '../render/poses.js'
import { Mesh } from '../lib/things.js'
import { MATERIAL } from '../ship/geo.js'
import { Herd } from './fauna.js'
import { Bits } from './drips.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { touch } from './crawl.js'
import { luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('stream')
const TINT = [.95, .66, .08]
const SMOOTH = { rust: 0, grow: 0, variant: 2 }
const EVERY = 1 / 45
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value))
const pick = list => luck.pick(list)
// ip: from where, how thick. a: to where
const POSE = pose(
  `
    fn posestream(p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f {
      let L = max(length(a.xyz), .0001);
      let y = a.xyz / L;
      let u = select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), abs(y.z) > .8);
      let x = normalize(cross(y, u));
      let z = cross(x, y);
      return mix(ip.xyz + (x * p.x + z * p.z) * ip.w + y * p.y * L, x * p.x + y * p.y + z * p.z, isN);
    }
  `
)
const inst = geo => toGeometry(geo.finish(), new Float32Array(geo.vertexCount * 4))
const HERE = ['Ah.', 'The deck slopes a little here. You learn that now.', 'You write half your name.',
  'You write your whole name. Somebody will want to know who that was.']

const BOWL = [[.97, ['Every drop. Nobody saw it. That is how it always goes.',
  'Not a drop beside it. Your mother would be proud.']], [.75, [
  'Nearly all of it. The rest is between you and the floor.',
  'Good enough for a ship with no inspections.'
]], [.35, ['About half. You look for something to wipe with, and then you stop looking.',
  'The toilet got some of it. The room got the rest.']], [.03, ['Some of it went in. You will take that.',
  'You blame the ship for moving.']], [-1, ['Not a drop went in. The toilet is now the cleanest thing in here.',
  'You missed a toilet. It was standing still.']]]

export class Stream {
  constructor(game) {
    this.game = game
    this.on = null
    this.list = []
    this.fly = []
    this.checkWait = 0
    this.soundWait = 0
    const theGame = start(356)
    theGame.set(MATERIAL.CERAMIC, TINT, SMOOTH).lathe(0, 0, 0, [[0, -.08], [.75, -.02], [1, .14], [1, .86], [.75, 1.02],
      [0, 1.08]], 8)
    this.herd = new Herd(game.renderer, 'd', 70, inst(theGame), POSE)
    this.drops = new Bits(game.renderer, 90,
      drop => drop.set(MATERIAL.CERAMIC, TINT, SMOOTH).blob(0, 0, 0, 1, 1, 1, 8, 0))
  }

  // aim: { kind: 'bowl' | 'funnel', at, reach, use or part }, or nothing at all
  start(aim) {
    const save = this.game.save
    if (this.on) return
    this.on = { aim, time: 0, drops: 0, in: 0, last: null, seen: -9, health: save.health, speed: 1,
      wobble: luck.random() * 9 }
    this.game.audio.noise(null, .07, .16, 3200, 2.2, 'bandpass', .05, .02, 5200)
  }

  get button() {
    const stream = this.on
    const aim = stream.aim
    return { label: 'Stop', sub: aim?.kind === 'funnel' ? `In the glass, ${Math.round(stream.in)}%` : '',
      act: () => this.stop() }
  }

  stop(cut) {
    const game = this.game
    const save = game.save
    const stream = this.on
    const aim = stream.aim
    const acc = stream.drops ? stream.in / stream.drops : 0
    const say = text => game.ui.say(text, 6)
    this.on = null
    if (save.pee < 1.5) save.pee = 0
    if (stream.drops > 5) game.tally('pee')
    if (aim?.kind === 'funnel') {
      game.recycle.caught(aim.use, stream.in / 100, acc)
    } else if (cut) {
      say('You are interrupted.')
    } else if (stream.drops < 5) {
      return
    } else if (aim) {
      if (stream.in > 1) {
        aim.part.left = 0
        aim.part.used = 1
      }
      if (stream.drops > 20 && acc > .97) {
        game.tally('sharp')
        if (save.drunk > 60) game.tally('odds')
      }
      say(pick(BOWL.find(row => acc >= row[0])[1]))
    } else {
      say(pick(HERE))
    }
  }

  room(pos) {
    let room = null
    for (const loaded of this.game.world.collidersNear(this.game.player.pos)) {
      if (loaded.mesh &&
        [0, 1, 2].every(i => pos[i] > loaded.origin[i] - .06 && pos[i] < loaded.origin[i] + loaded.size[i] + .06))
      {
        if (loaded.id === this.game.world.current?.id) return loaded
        room ||= loaded
      }
    }
    return room
  }

  throwIt(dt) { // where he looks, and how hard it must go to come down there
    const game = this.game
    const player = game.player
    const stream = this.on
    const save = game.save
    const press = clamp(save.pee / 32) ** .55 * clamp((stream.time - .55) * 3)
    const drunk = clamp(((save.drunk || 0) - 12) / 70 + game.booze.shake * .35)
    const time = game.elapsed * (1 + drunk * .3) + stream.wobble
    const point = [player.pos[0], player.pos[1] + player.height, player.pos[2]]
    let dir = player.dir()
    const room = this.room(point) || this.room([point[0], player.pos[1] + .5, point[2]])
    const hit = room && touch(room, point.map((v, i) => v - room.origin[i]), dir, 4)
    const length = hit ? hit[0] : dir[1] < -.05 ? Math.min(4, player.height / -dir[1]) : 4
    const to = point.map((v, i) => v + dir[i] * length)
    const cosine = Math.cos(player.yaw)
    const sine = Math.sin(player.yaw)
    const drop = player.height * .5
    const low = -player.pitch + (game.renderer.camera.fov / 2 + 5) / 57.3
    const forward = low > .05 ? Math.max(-.62, Math.min(.17, drop / Math.tan(low))) : .17
    const from = [player.pos[0] - sine * forward, player.pos[1] + player.height - drop,
      player.pos[2] - cosine * forward]
    const x = Math.max(.12, Math.hypot(to[0] - from[0], to[2] - from[2]) *
      ((to[0] - from[0]) * -sine + (to[2] - from[2]) * -cosine > 0 ? 1 : 0))
    const y = to[1] - from[1]
    const element = clamp(Math.max(.12, Math.atan2(y, x) + .42), 0, 1.25)
    const under = x * Math.tan(element) - y
    const need = under > .01 ? Math.sqrt(9.8 * x * x / (2 * Math.cos(element) ** 2 * under)) : 9
    const max = 3.7 * press
    stream.speed += (Math.min(need, max) - stream.speed) * Math.min(1, dt * 11)
    stream.lift = (stream.lift ?? element) + (element - (stream.lift ?? element)) * Math.min(1, dt * 11)
    const wob = .034 + .28 * drunk + (player.moving > .5 ? .04 : 0)
    const yaw = player.yaw + wob * (Math.sin(time * 1.7) * .55 + Math.sin(time * 2.9 + 1) * .4) +
      .028 * (Math.sin(time * 17) * .6 + Math.sin(time * 26 + Math.sin(time * 5)) * .5) /* nobody holds it still */
    const v = stream.speed * (1 + wob * 1.5 * (Math.sin(time * 2.2 + 2) * .6 + Math.sin(time * 3.7) * .4)) *
      (1 + Math.sin(time * 21 + 1) * .022 + Math.sin(time * 34) * .014)
    const level = Math.cos(stream.lift) * v
    return { from,
      speed: [-Math.sin(yaw) * level + player.velocity[0] * .8, Math.sin(stream.lift) * v,
        -Math.cos(yaw) * level + player.velocity[2] * .8], press }
  }

  bowls() { // the water in a toilet turns, a little at a time, until somebody flushes
    const game = this.game
    const origin = game.renderer.origin
    const wet = this.width ||= new Map()
    for (const [bowl, spot] of wet) {
      if (game.world.rooms.get(spot.loaded.id) !== spot.loaded || !bowl.yellow) {
        game.renderer.scene.remove(spot.mix)
        wet.delete(bowl)
      }
    }
    const aim = this.on?.aim
    if (aim?.part?.yellow > .03 && !wet.has(aim.part)) {
      const loaded = this.room([aim.at[0], aim.at[1] + .1, aim.at[2]])
      if (loaded) {
        const mesh = new Mesh(this.water(0), game.renderer.surface)
        mesh.rest = aim.at
        mesh.scale.setScalar(aim.part.wide || 1)
        game.renderer.scene.add(mesh)
        wet.set(aim.part, { loaded, mix: mesh, at: aim.at })
      }
    }
    for (const [bowl, spot] of wet) {
      bowl.show = (bowl.show || 0) + (bowl.yellow - (bowl.show || 0)) * .03
      spot.mix.geometry = this.water(Math.round(bowl.show * 14))
      spot.mix.visible = game.world.visible.has(spot.loaded.id)
      spot.mix.position.set(spot.at[0] - bowl.slide[0] * (bowl.back || 0) - origin[0],
        spot.loaded.origin[1] + (bowl.sea || .2735), spot.at[2] - bowl.slide[2] * (bowl.back || 0) - origin[2])
    }
  }

  water(shade) {
    const shades = this.shades ||= []
    if (shades[shade]) return shades[shade]
    const spread = (shade / 14) ** .8
    const geo = start(357)
    geo.set(MATERIAL.CERAMIC, [.12 + spread * .34, .16 + spread * .19, .15 - spread * .12], SMOOTH).sheet(20, 1,
      (u, v) => {
        const time = -u * 6.28319
        return [Math.sin(time) * v * .0905, 0, Math.cos(time) * v * .0905]
      })
    for (let j = 0; j < geo.vertexCount; j++) {
      geo.nor[j * 4] = geo.nor[j * 4 + 2] = 0
      geo.nor[j * 4 + 1] = 127
    }
    return shades[shade] = toGeometry(geo.finish())
  }

  splash(pos, normal, count) {
    for (let i = 0; i < count && this.fly.length < 44; i++) {
      const angle = luck.random() * 6.3
      const v = .15 + luck.random() * .45
      this.fly.push([pos[0] + normal[0] * .006, pos[1] + normal[1] * .006, pos[2] + normal[2] * .006,
        Math.cos(angle) * v + normal[0] * .5, (.25 + luck.random() * .8) * (normal[1] > .5 ? 1 : .4),
        Math.sin(angle) * v + normal[2] * .5, .3])
    }
  }

  land(drop, pos, normal, loaded, wet) { // one bit of it has hit something
    const stream = this.on
    const aim = drop.aim
    const game = this.game
    const distance = aim ? Math.hypot(pos[0] - aim.at[0], pos[2] - aim.at[2]) : 9
    const got = aim && distance < aim.reach && pos[1] < aim.at[1] + .03 && pos[1] > aim.at[1] - .4
    if (stream && !drop.gen) stream.where = pos
    if (got) {
      if (aim.part && !drop.gen) aim.part.yellow = Math.min(1, (aim.part.yellow || 0) + drop.mix / 55)
      if (stream && stream.aim === aim) {
        stream.in += drop.mix
        stream.seen = game.elapsed
        stream.last = aim.kind
      }
      if (luck.chance(.25)) this.splash([pos[0], pos[1] + .01, pos[2]], [0, 1, 0], 1)
      return
    }
    if (!drop.gen && !wet && loaded && this.live(loaded, pos)) return
    if (stream && !drop.gen) stream.last = wet ? 'water' : normal[1] > .6 ? 'floor' : 'wall'
    if (wet) return luck.chance(.5) && this.splash(pos, [0, 1, 0], 1)
    if (luck.chance(.6)) this.splash(pos, normal, 1)
    const low = loaded ? pos[1] - loaded.origin[1] < .1 : true
    // it runs down, and off
    if (normal[1] > .6 && low) {
      if (loaded) this.wet(pos, drop.mix, loaded)
      return
    }
    if (drop.gen < 2 && this.list.length < 110) {
      this.list.push({ pos: pos.map((v, i) => v + normal[i] * .012),
        velocity: [normal[0] * .22 + (luck.random() - .5) * .12, normal[1] > .6 ? .15 : -.1,
          normal[2] * .22 + (luck.random() - .5) * .12], mix: drop.mix, aim, gen: drop.gen + 1, time: 0, loaded })
    }
  }

  near(spot) {
    const pos = this.game.player.pos
    return Math.hypot(spot[0] - pos[0], spot[2] - pos[2]) < 1.1
  }

  live(loaded, pos) { // torn walls have wires in them. Where the lights are on, so are they
    const save = this.game.save
    if (save.ship.power < 3 || !(loaded.live || loaded.lampsW.some(lamp => lamp.burns && lamp.reach >= 4))) return false
    const tear = loaded.tears?.find(tear => {
      const x = pos[0] - loaded.origin[0] - tear.pos[0]
      const y = pos[1] - loaded.origin[1]
      const z = pos[2] - loaded.origin[2] - tear.pos[2]
      return Math.abs(x * tear.normal[1] - z * tear.normal[0]) < tear.width / 2 &&
        Math.abs(x * tear.normal[0] + z * tear.normal[1]) < .22 && y > tear.y0 &&
        y < tear.y1
    })
    if (!tear) return false
    this.zap(pos, loaded, this.near(pos) ? 200 : 38, 'wire',
      'The stream breaks up just before it gets there. It is the only reason you are still standing.')
    return true
  }

  // whole near him, in drops further off: the closer he stands, the more of it comes back
  zap(spot, loaded, count, who, say) {
    const game = this.game
    const audio = game.audio
    const pos = game.player.pos
    if (game.elapsed < (this.numb || 0)) return false
    this.numb = game.elapsed + 4
    if (this.on) {
      const stream = this.on
      this.on = null
      if (stream.aim?.use) game.recycle.caught(stream.aim.use, stream.in / 100, 0)
    }
    for (let i = 0; i < 6; i++) {
      after(() => {
        audio.noise(spot, .4, .07, 3400 + luck.random() * 2500, 1.4, 'bandpass', .3, .001)
        audio.tone(spot, .16, .09, 100, 96, 'sawtooth', .3, .001)
      }, i * 62 + luck.random() * 30)
    }
    game.parts.burst('spark', loaded, spot, [0, 1, 0], 16, 1)
    game.shake = Math.max(game.shake, 1.2)
    if (who === 'wire' && count > 99) game.tally('wired')
    game.hurt(count, [spot[0], pos[1], spot[2]], who)
    if (game.save.health > .5) game.ui.say(say, 7)
    return true
  }

  bots(drop, to) { // the ship's robots mind it, and so does he, a moment later
    const robots = this.game.robots
    for (const [foes, y, low, amount] of [[robots.crew, 0, .36, .27], [robots.weld.seen, -.15, .3, .24]]) {
      for (const robot of foes) {
        const pos = robot.center ? robot.center.map((v, i) => v + robot.loaded.origin[i]) : robot.pos
        if (pos && Math.hypot(pos[0] - to[0], pos[2] - to[2]) < amount && to[1] > pos[1] + y &&
          to[1] < pos[1] + (robot.kind === 'water' ? 1.1 : low))
        {
          return pos
        }
      }
    }
  }

  wet(pos, amount, loaded) { // it spreads where it lands
    const body = this.game.body
    let best = null
    let length = .22
    for (const wetSpot of body.list) {
      if (wetSpot.vol !== undefined && wetSpot.loaded === loaded) {
        const radius = Math.hypot(wetSpot.worldPos[0] - pos[0], wetSpot.worldPos[2] - pos[2]) -
          .1 * Math.sqrt(Math.min(1, wetSpot.vol / 20))
        if (radius < length) {
          length = radius
          best = wetSpot
        }
      }
    }
    best ||= body.drop('puddle', pos, .3, loaded)
    if (best) {
      best.vol = (best.vol || 0) + amount
      best.time = Math.min(best.time, 5)
    }
  }

  update(dt) {
    const game = this.game
    const save = game.save
    const player = game.player
    const origin = game.renderer.origin
    const stream = this.on
    const audio = game.audio
    if (stream && dt) {
      stream.time += dt
      const aim = stream.aim
      if (aim && stream.time < .65) {
        const point = [player.pos[0], player.pos[1] + player.height, player.pos[2]]
        const x = aim.at[0] - point[0]
        const y = aim.at[1] - point[1]
        const z = aim.at[2] - point[2]
        const ease = Math.min(1, dt * 7)
        const angle = Math.atan2(-x, -z) - player.yaw
        player.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * ease
        player.pitch += (Math.atan2(y, Math.hypot(x, z)) - player.pitch) * ease
      }
      if (stream.time > .55) {
        const { from, speed, press } = this.throwIt(dt)
        const out = Math.min(save.pee, (1.2 + 11.5 * press) * dt)
        save.pee -= out
        stream.drops += out
        stream.missed = (stream.missed || 0) + out
        stream.from = from
        this.checkWait += dt
        while (this.checkWait > EVERY) {
          this.checkWait -= EVERY
          if (press > .16 || luck.chance(.5)) {
            this.list.push({ pos: [...from], velocity: speed, mix: stream.missed, aim, gen: 0, time: 0,
              id: this.id = (this.id || 0) + 1, thin: .55 + .45 * press })
            stream.missed = 0
          }
        }
        if ((this.soundWait -= dt) < 0 && stream.where) {
          this.soundWait = .13
          const [forward, turn, vol, kind] =
            { bowl: [620, 1.4, .1, 'bandpass'], funnel: [2100, 3, .055, 'bandpass'], water: [760, 1.2, .1, 'bandpass'],
              floor: [2700, .7, .05, 'bandpass'], wall: [1500, .8, .04, 'lowpass'] }[stream.last] ||
            [2300, .7, .04, 'bandpass']
          audio.noise(stream.where, vol * (.6 + .5 * press) * (.8 + luck.random() * .4), .3,
            forward * (.9 + luck.random() * .2), turn, kind, .25, .06)
          if ((stream.last === 'bowl' || stream.last === 'water') && luck.chance(.7)) {
            audio.tone(stream.where, .035 * press, .07, 330 + luck.random() * 260, 640 + luck.random() * 300, 'sine',
              .3, .004)
          }
        }
      }
      if (player.swim || player.onLadder || game.sit || game.dead || save.health < stream.health - 1) {
        this.stop(1)
      } else if (save.pee < .4) this.stop()
    }
    const keep = []
    for (const drop of dt ? this.list.splice(0) : []) {
      drop.time += dt
      drop.velocity = [drop.velocity[0], drop.velocity[1] - 9.8 * dt, drop.velocity[2]]
      const step = drop.velocity.map(v => v * dt)
      const distance = Math.hypot(...step) || 1e-6
      const dir = step.map(v => v / distance)
      const loaded = this.room(drop.pos)
      const pos = drop.pos.map((v, i) => v + step[i])
      if (drop.time > 2.5) continue
      const bot = !drop.gen && this.bots(drop, pos)
      if (bot && loaded) {
        if (this.zap(pos, loaded, this.near(pos) ? 24 : 12, 'bot',
          pick(['It was switched on. So, for a moment, were you.',
            'It turns its lamp towards you. You both know what you did.',
            'All your teeth ring. The robot dries itself, slowly, looking at you.'])))
        {
          this.game.audio.chirp(bot)
          this.game.tally('botted')
        }
        continue
      }
      const hit = loaded && touch(loaded, drop.pos.map((v, i) => v - loaded.origin[i]), dir, distance + .004)
      const sea = loaded?.wet ? loaded.origin[1] + game.world.level(loaded) : -1e9
      if (sea > pos[1]) {
        this.land(drop, [pos[0], sea, pos[2]], [0, 1, 0], loaded, 1)
        continue
      }
      if (hit) {
        this.land(drop, drop.pos.map((v, i) => v + dir[i] * hit[0]), hit[1], loaded)
        continue
      }
      // a shut door
      if (drop.loaded !== undefined && loaded !== drop.loaded &&
        game.world.solid(pos, .01, pos[1] - .01, pos[1] + .01, this.buffer ||= []).length)
      {
        this.land(drop, drop.pos, dir.map((v, i) => i === 1 ? 0 : -v), drop.loaded)
        continue
      }
      drop.loaded = loaded
      if (!loaded && pos[1] < player.pos[1] - 1.5) continue
      drop.pos = pos
      keep.push(drop)
    }
    if (dt) this.list.push(...keep.concat(this.list.splice(0)))
    this.bowls()
    // drawn: whole near him, in drops further down
    const herd = this.herd
    const points = []
    const line = this.list.filter(drop => !drop.gen).sort((one, other) => other.id - one.id)
    line.forEach((drop, i) => {
      const before = i ? line[i - 1] : stream?.from ? { pos: stream.from, id: drop.id + 1 } : null
      let to = before && before.id - drop.id === 1
        ? before.pos
        : drop.pos.map((v, index) => v - drop.velocity[index] * .008)
      let toDrop = [0, 1, 2].map(share => to[share] - drop.pos[share])
      if (Math.hypot(...toDrop) > .25) toDrop = drop.velocity.map(v => v * -.008)
      const broke = clamp((drop.time - .2) / .16)
      const thin = 1 - .45 * broke
      if (points.length < 70) {
        points.push([drop.pos, toDrop.map(v => v * thin), (.0034 + .0008 * broke) * (drop.thin || 1)])
      }
    })
    points.forEach(([pos, toDrop, thick], i) => {
      herd.ip.array.set([pos[0] - origin[0], pos[1], pos[2] - origin[2], thick], i * 4)
      herd.ia.array.set([...toDrop, 0], i * 4)
    })
    herd.geometry.instanceCount = points.length
    herd.mesh.visible = points.length > 0
    if (points.length) {
      herd.ip.touch()
      herd.ia.touch()
    }
    if (dt) {
      this.fly = this.fly.filter(spread => {
        spread[4] -= 9.8 * dt
        for (let i = 0; i < 3; i++) spread[i] += spread[3 + i] * dt
        return (spread[6] -= dt) > 0 && spread[1] > player.pos[1] - .5
      })
    }
    const drops = this.drops
    drops.list.length = 0
    for (const spread of this.fly) drops.list.push([spread[0], spread[1], spread[2], .0017, .0017])
    for (const drop of this.list) {
      if (drop.gen && drops.list.length < 88) drops.list.push([...drop.pos, .003, .0045])
    }
    if (drops.list.length || drops.geometry.instanceCount) drops.sync(origin)
  }
}
