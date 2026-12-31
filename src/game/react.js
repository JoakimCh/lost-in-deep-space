// What a hit sets off besides a mark. A room notes where something is kept (`site.hold` in rooms.js: water, grain, gas,
// books, spores), and what happens follows from that:
// a drum runs until the level is down at the hole, a sack trickles, a bottle of gas empties itself. How low things
// stand is kept in save.low, so what has run out has run out.
// Also: feathers, pages and leaves, things that make a sound of their own when struck, and what a bullet can go
// through.
import { MATERIAL } from '../ship/geo.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('things that react')
const POWER = { mp7: 1.5, colt: 1.05, beretta: .9, mac: .55 }
const IRON = 0
const STONE = 1
const WOOD = 2
const SOFT = 3
const SOIL = 4
const NONE = 9
const alongRay = (pos, normal, time) => pos.map((v, i) => v + normal[i] * time)
const swing = () => luck.random() * 2 - 1

const wipe = (index, start, end) => {
  index.array.fill(0, start, end)
  index.touch()
}

// how often a square hit goes into a gas bottle
const STEEL = { mp7: .62, colt: .52, beretta: .46, mac: .32 }
// straight: 1 is square on. Never when it lands at more than 45 degrees. Bottles and pipes alike
export const enters = (gun, straight) => straight > .71 && luck.chance(STEEL[gun] || 0)

export class React {
  constructor(game) {
    Object.assign(this, { game, world: game.world, runs: [], jets: [], clouds: [], lamps: [], lit: [], knocks: [],
      soundWait: 0, tick: 0 })
    game.world.listeners.push((event, loaded) => event === 'load' && this.load(loaded))
  }

  // ---- through and through
  // What it costs a bullet to go through this much of something, where 1 is all a big pistol round has. NO: it stays in
  // there
  cost(hit, out) {
    // watertight doors, and the ship's own walls and decks
    const thick = out.thick
    const door = hit.on && [...this.world.doors.values()].find(thing => thing.mesh === hit.on)
    if (door
      ? door.lock || door.big || door.kind === 'fan' || thick > .13
      : this.world.roomAtPos(...hit.pos) !== this.world.roomAtPos(...out.pos))
    {
      return NONE
    }
    if (hit.kind === WOOD) return thick > .55 ? NONE : 5 * Math.min(thick, .09) + (thick > .1 ? .25 : 0)
    if (hit.kind === SOFT || hit.sheet) return .04 + Math.min(thick, .8) * .8
    if (hit.kind === SOIL) return .1 + thick * 3
    // a sheet, or a cupboard made of sheets. Solid iron stops it
    if (hit.kind === IRON) {
      return hit.layer === MATERIAL.STEEL
        ? thick < .016 ? .4 : thick < .05 ? 1.2 : NONE
        : thick < .08
        ? .45
        : thick < .7
        ? .8
        : NONE
    }
    return hit.kind !== STONE || hit.layer === MATERIAL.TILE || hit.layer === MATERIAL.WALLPAPER && thick > .1 ||
        thick > .7
      ? NONE
      : thick < .07
      ? .4
      : .75
  }

  // A bullet has just arrived at hit. If it comes out on the other side it flies on, a little slower and a little off.
  // Hands back { eye, toward, power, strength } or null
  through(hit, heading, gun, power = POWER[gun]) {
    if (!hit || hit.solid || hit.kind > SOIL) return null
    const x = this.game.impacts.exit(hit, heading)
    if (!x) return null
    const left = power - this.cost(hit, x)
    if (left < .05) return null
    this.game.impacts.leave(hit, x, heading)
    const strength = .05 * (1 - left / POWER[gun])
    const dir = heading.map(v => v + swing() * strength)
    const distance = Math.hypot(...dir)
    return { eye: alongRay(x.pos, heading, .015), toward: dir.map(v => v / distance), power: left,
      strength: Math.max(.35, left / POWER[gun]) }
  }

  // ---- what is kept in things
  kept(loaded, pos) {
    const tank = pos.map((v, i) => v - loaded.origin[i])
    return (loaded.holds || []).findIndex(hold =>
      tank.every((v, i) => v > hold.from[i] - .035 && v < hold.to[i] + .035)
    )
  }

  low(loaded, i, v) {
    const low = this.game.save.low ||= {}
    const ratio = low[loaded.id] ||= {}
    if (v !== undefined) ratio[i] = +v.toFixed(3)
    return ratio[i]
  }

  hit(hit, v, bar) { // hit: from Impacts.find
    const { loaded, pos, normal, layer, kind } = hit
    if (!loaded) return
    const game = this.game
    const audio = game.audio
    const index = this.kept(loaded, pos)
    const hold = loaded.holds?.[index]
    const big = bar ? .6 : 1
    if (hold) {
      const y = pos[1] - loaded.origin[1]
      if (hold.kind === 'foam') return this.foam(loaded, index, alongRay(pos, normal, .05), alongRay(normal, v, -.4))
      if (hold.kind === 'volts') return this.arc(loaded, index, pos, normal)
      if (hold.kind === 'books') {
        this.shed('page', loaded, pos, normal, bar ? 3 : 6)
      } else if (hold.kind === 'spores') {
        game.impacts.puff(pos, normal, [.55, .5, .36], 5, 1)
        this.shed('page', loaded, pos, normal, 0)
      } else if (!bar) {
        hit.solid = hold.kind !== 'grain'
        const full = chanceOf('full', loaded.room.seed, index)
        const top = this.low(loaded, index) ??
          (hold.kind === 'gas'
            ? full < .45 ? 0 : 1
            : hold.from[1] +
              (hold.to[1] - hold.from[1]) * (hold.kind === 'grain' ? .95 : hold.full ? 1 : .25 + full * .7))
        if (hold.kind === 'gas') { this.bottle(loaded, index, hold, pos, normal, top, full, hit.tank) }
        else if (top > y + .01) {
          this.runs.push({ loaded, index, holder: hold, pos: alongRay(pos, normal, .006), normal, y, top, time: 0,
            ticks: 0 })
          if (this.runs.length > 6) this.runs.shift()
          if (hold.kind === 'water') this.once('leak', 'It will run until it is down to the hole.')
        } else if (hold.kind === 'water') audio.clang(pos, .5, .1)
      }
    }
    if (layer === MATERIAL.LEAF) this.shed('leaf', loaded, pos, normal, bar ? 3 : 5)
    if (hit.on) {
      const turn = loaded.turns.find(turn => turn.mesh === hit.on)
      if (turn?.look === 'swing') {
        turn.look = 0
        audio.clang(pos, 3, .6)
        this.once('clock', 'It stops. You look at your wrist, where there has never been a watch.')
      }
    }
    const u = this.near(loaded, pos)
    if (!u) return
    if (u.type === 'bed' && kind === SOFT) {
      this.shed('feather', loaded, pos, normal, 10 * big | 0)
      game.impacts.puff(pos, normal, [.7, .68, .64], 2, .7)
    } else if (u.type === 'piano') {
      for (let index = 0; index < (bar ? 5 : 7); index++) {
        const freq = 55 * 2 ** ((luck.random() * 40 | 0) / 12)
        for (const [first, amount] of [[1, .13], [2.01, .06], [3.02, .03]]) {
          audio.tone(pos, amount * big, 3.2 / first, freq * first, freq * first * .994, 'triangle', 1.2, .002,
            luck.random() * .05)
        }
      }
      this.once('piano', 'Every string in it answers.')
    } else if (u.type === 'organ') {
      for (const pitch of [98, 104, 147]) audio.tone(pos, .07, 1.1, pitch, pitch * .82, 'sawtooth', .8, .06)
    } else if (u.type === 'radio' && bar && !(game.elapsed < game.radioT)) {
      game.radioT = game.elapsed + 21
      after(() => audio.radio(u.worldPos), 350)
      this.once('thump', 'That is how you mend a radio.')
    } else if (u.type === 'water' && bar && game.deadTap(u)) {
      const thump = game.save.thump ||= {}
      const key = loaded.id + ':' + u.number
      thump[key] = (thump[key] || 0) + 1
      if (game.deadTap(u)) {
        audio.noise(pos, .1, .5, 300, 1)
      } else {
        audio.pump?.(pos)
        game.ui.say('Something in it lets go, and the little light comes on.', 5)
      }
    }
  }

  // A bottle of gas is thick steel and round. Whether a bullet goes in depends on the gun and on how squarely it lands:
  // along the sides it glances off and leaves a dent.
  // Asked before the hole is drawn. null: not a bottle
  bottled(hit, v, gun) {
    const index = hit.loaded && !hit.on ? this.kept(hit.loaded, hit.pos) : -1
    const hold = hit.loaded?.holds?.[index]
    if (hold?.kind !== 'gas') return null
    const square = Math.abs(hit.normal[0] * v[0] + hit.normal[1] * v[1] + hit.normal[2] * v[2])
    return { index, square, in: enters(gun, square) }
  }

  // Every hole lets out a jet of its own, burning or not, and all of them empty the same bottle. Only a hit right
  // beside a hole, while there is still pressure behind it, tears it open
  bottle(loaded, index, holder, pos, normal, top, full, tank = { in: 1, square: 1 }) {
    const game = this.game
    let jet = this.jets.find(jet => jet.loaded === loaded && jet.index === index)
    if (jet && tank.in && jet.line.left > jet.line.all * .2 &&
      jet.holes.some(hole => Math.hypot(...hole.pos.map((x, index) => x - pos[index])) < .06))
    {
      return this.burst(jet)
    }
    if (!tank.in || !jet && top <= 0) return
    const lasts = 14 + full * 14
    if (!jet) {
      jet = { loaded, index, holder, normal, line: { left: lasts, all: lasts }, holes: [] }
      this.jets.push(jet)
      this.low(loaded, index, 0)
    }
    if (jet.holes.length > 5) return
    const lit = holder.fuel && (jet.holes.some(hole => hole.lit) || luck.chance(.55)) ? 1 : 0
    const spray = { pos: alongRay(pos, normal, .02), normal, lit, puffWait: 0 }
    if (lit) {
      for (const hole of jet.holes) hole.lit = 1
    }
    jet.holes.push(spray)
    spray.jet = game.steam.vent(loaded, pos, normal, jet.line, lit)
    game.shake = Math.max(game.shake, .12)
    if (lit) {
      game.audio.noise(spray.pos, .8, .5, 500, .5, 'lowpass', .8, .01, 1600)
      this.once('fire', 'It burns like a torch. It would not take much more.')
    } else {
      this.once('gas', 'It empties itself in one long breath. Cold comes off it.')
    }
  }

  burst(tank) { // with fire if there was fuel in it; otherwise only the steel and the cold
    const game = this.game
    const { loaded, index: step, holder } = tank
    const impacts = game.impacts
    const player = game.player
    const hot = holder.fuel
    const spot = [0, 1, 2].map(axis => (holder.from[axis] + holder.to[axis]) / 2 + loaded.origin[axis])
    this.jets = this.jets.filter(jet => jet !== tank)
    if (tank.line) tank.line.left = 0
    this.low(loaded, step, -1)
    this.gone(loaded, holder)
    game.audio.blast(spot)
    game.tally('blasts')
    const big = hot ? 1 : .5
    if (hot) {
      for (let index = 0; index < 18; index++) {
        const v = [swing(), swing() * .7 + .35, swing()]
        const distance = Math.hypot(...v)
        const strength = 1 + luck.random() * 3.5
        impacts.flame(alongRay(spot, v, .15), v.map(x => x / distance * strength), .2 + luck.random() * .3,
          .2 + luck.random() * .35)
      }
      this.lamps.push({ pos: alongRay(spot, [0, .5, 0], 1), time: 0 })
    }
    impacts.sparks(spot, [0, .5, 0], (game.renderer.tier.low ? 14 : 34) * big | 0, 1.8)
    for (let index = 0; index < (hot ? 3 : 6); index++) {
      impacts.puff(alongRay(spot, [swing(), swing(), swing()], .3), [swing() * .5, .8, swing() * .5],
        hot ? [.07, .065, .06] : [.62, .65, .68], 4, 2.4)
    }
    if (hot) {
      for (const v of [[0, -1, 0], tank.normal.map(x => -x), [tank.normal[2], 0, -tank.normal[0]], [-tank.normal[2], 0,
        tank.normal[0]]])
      {
        impacts.soot(impacts.find(alongRay(spot, [0, v[1] ? .2 : 0, 0], 1), v, 1.8), v[1] ? .9 : .7)
      }
    }
    game.parts.burst('dark', loaded, spot, [0, 1, 0], 14, .3)
    game.wicks.snuff(spot, 5, 99)
    for (const robot of [...game.robots.crew, ...game.robots.weld.list]) {
      const v = robot.pos.map((x, index) => x - spot[index])
      const distance = Math.hypot(...v)
      if (distance < 4 * big + .5)
        game.robots.hit(robot, v.map(x => x / distance), alongRay(robot.pos, [0, 1, 0], .2), 2)
    }
    game.balls.blast(spot, 5 * big)
    const see = (pos, up) => {
      const eye = [pos[0], pos[1] + up, pos[2]]
      const v = eye.map((x, index) => x - spot[index])
      const distance = Math.hypot(...v) || 1
      return distance < 6
        ? (this.world.ray(alongRay(spot, v, .3 / distance), v.map(x => x / distance), distance)[0] < distance - .5
          ? .25
          : 1) * (1 - distance / 6) ** 1.2 * big
        : 0
    }
    const share = see(player.pos, player.height * .7)
    if (share) game.hurt(110 * share, spot, 'blast')
    const distance = Math.hypot(...spot.map((v, index) => v - player.pos[index]))
    game.shake = Math.max(game.shake, Math.min(1.6, 9 * big / (distance + 2)))
    for (const herd of [game.walkers, game.brood, game.weavers]) {
      for (const creature of [...(herd.list || [])]) {
        if (creature.pos) {
          const harm = see(creature.pos, .5)
          if (harm > .02) herd.hurt(creature, 190 * harm, spot)
        }
      }
    }
    for (const herd of [game.brood, game.weavers]) herd.hear(spot, 60)
    game.uproar = 1
    // glass and china round about, windows, and the next bottle
    const frag = loaded.frag
    const losses = []
    for (let key = 0; key < frag.length; key += 11) {
      if (!loaded.gone.has(key)) {
        const ratio = [0, 1, 2].map(axis => (frag[key + 5 + axis] + frag[key + 8 + axis]) / 2 + loaded.origin[axis])
        const distance = Math.hypot(...ratio.map((v, index) => v - spot[index]))
        if (distance < 3.6 * big) losses.push([distance, ratio])
      }
    }
    losses.sort((one, other) => one[0] - other[0])
    for (const [step, ratio] of losses.slice(0, 14)) {
      game.parts.hit(spot, ratio.map((v, index) => (v - spot[index]) / step), step + .1, .04)
    }
    for (const door of this.world.doors.values()) {
      if (door.kind === 'pane' &&
        Math.hypot(...door.pos.map((v, index) => v - spot[index] + (index === 1 ? 1.4 : 0))) < 5)
      {
        for (const end of [0, 1]) {
          if (game.panes.of(door, end)[0] < 2) {
            game.panes.shatter(door, end, door.axis === 'x'
              ? [Math.sign(door.pos[0] - spot[0]) || 1, 0, 0]
              : [0, 0, Math.sign(door.pos[2] - spot[2]) || 1])
          }
        }
      }
    }
    if (hot) {
      loaded.holds.forEach((hold, index) => {
        if (index === step || hold.kind !== 'gas' || !hold.fuel ||
          (this.low(loaded, index) ?? (chanceOf('full', loaded.room.seed, index) < .45 ? 0 : 1)) <= 0)
        {
          return
        }
        const ratio = [0, 1, 2].map(axis => (hold.from[axis] + hold.to[axis]) / 2 + loaded.origin[axis])
        if (Math.hypot(...ratio.map((v, index) => v - spot[index])) < 1.6) {
          after(() => {
            if (this.world.rooms.get(loaded.id) !== loaded || game.dead) return
            this.low(loaded, index, 0)
            this.burst({ loaded, index, holder: hold, normal: tank.normal })
          }, 140 + luck.random() * 160)
        }
      })
    }
    if (!game.save.felt.blast) {
      game.save.felt.blast = 1
      after(() => {
        if (!game.dead) game.ui.say('Your ears ring. Everything on this deck heard that.', 6)
      }, 900)
    }
  }

  // A fire extinguisher blows itself empty, from a hole or from its own hose: a white cloud nobody sees through,
  // neither he nor what is after him, and flames go out in it
  foam(loaded, i, pos, normal, own) {
    const game = this.game
    const audio = game.audio
    if (this.low(loaded, i) === 0) return audio.clang(pos, 2.6, .5)
    this.low(loaded, i, 0)
    const distance = Math.hypot(...normal) || 1
    this.clouds.push({ loaded, pos: [...pos], normal: normal.map(v => v / distance), time: 0, coughWait: 0, own,
      radius: 0, at: alongRay(pos, normal, .8 / distance) })
    game.uproar = Math.max(game.uproar || 0, .5)
    audio.noise(pos, .75, own ? 2.6 : 3.4, 2300, .5, 'bandpass', .7, .02, 900)
    if (!own) audio.clang(pos, 2.2, .3)
    this.once('foam', 'It goes off like a door in a storm. Everything is white.')
  }

  hides(eye, pos) {
    return this.clouds.some(cloud => {
      if (cloud.radius < .5) return false
      const v = pos.map((x, i) => x - eye[i])
      const losses = v.reduce((sum, x) => sum + x * x, 0) || 1
      const time = Math.max(0, Math.min(1, v.reduce((sum, x, i) => sum + x * (cloud.at[i] - eye[i]), 0) / losses))
      return Math.hypot(...eye.map((x, i) => x + v[i] * time - cloud.at[i])) < cloud.radius * .8
    })
  }

  fog(dt) {
    const game = this.game
    const low = game.renderer.tier.low
    const fly = game.impacts.fly
    this.clouds = this.clouds.filter(cloud =>
      (cloud.time += dt) < 15 && this.world.rooms.get(cloud.loaded.id) === cloud.loaded
    )
    for (const cloud of this.clouds) {
      const on = cloud.time < 2.8
      cloud.radius = Math.min(1.9, cloud.time * .9) * Math.min(1, (15 - cloud.time) / 5)
      if (on) {
        if (cloud.own) {
          const pos = game.player.pos
          const normal = game.player.dir()
          cloud.pos = [pos[0] + normal[0] * .45 + .1 * -normal[2], pos[1] + game.player.height - .28,
            pos[2] + normal[2] * .45 + .1 * normal[0]]
          cloud.normal = normal
          cloud.at = cloud.at.map((v, i) => v + (cloud.pos[i] + normal[i] * 1.5 - v) * Math.min(1, dt * 1.5))
        }
        for (const jet of this.jets) {
          for (const hole of jet.holes) {
            if (hole.lit && Math.hypot(...hole.pos.map((v, i) => v - cloud.at[i])) < 2.6) {
              hole.lit = 0
              game.audio.noise(hole.pos, .4, .8, 1800, .6, 'bandpass', .5, .02, 500)
            }
          }
        }
        game.wicks.snuff(cloud.at, 1.8, 9)
      }
      if (on && (cloud.coughWait -= dt) < 0 && fly.length < game.impacts.air.max - 8) {
        cloud.coughWait = low ? .16 : .085
        const strength = 1.8 + luck.random() * 2.6
        fly.push({ kind: 1, pos: alongRay(cloud.pos, cloud.normal, .1), velocity: cloud.normal.map(v =>
          v * strength + swing() * 1.5
        ), time: 0, lasts: 7 + luck.random() * 5.5, id: luck.random(), size: .09,
          grows: .62 + luck.random() * .4, /* bigger ones are cut off straight where they meet the wall */
          color: [.42, .43, .44], opacity: low ? .8 : .6 })
      }
    }
  }

  // Something with the ship's current in it: it cracks and spits, and the lights in the room go down with it for a
  // moment
  arc(loaded, i, pos, normal) {
    const game = this.game
    const audio = game.audio
    const impacts = game.impacts
    if (!(loaded.live || loaded.lampsW.some(lamp => lamp.burns && lamp.reach >= 4)) || game.save.ship.power < 3) {
      return audio.clang(pos, 2, .6)
    }
    impacts.sparks(alongRay(pos, normal, .03), normal, game.renderer.tier.low ? 16 : 34, 1.2)
    impacts.puff(pos, normal, [.3, .3, .32], 3, 1)
    const x = { pos: alongRay(pos, normal, .3), time: .2, color: [.55, .75, 1], brightness: 4 }
    this.lamps.push(x)
    for (let index = 0; index < 7; index++) {
      after(() => {
        audio.noise(pos, .5, .06, 3000 + luck.random() * 3000, 1.3, 'bandpass', .5, .001)
        audio.tone(pos, .2, .1, 100, 97, 'sawtooth', .4, .001)
        if (index && index < 6) impacts.sparks(alongRay(pos, normal, .03), normal, 5, .8)
      }, index * 85 + luck.random() * 60)
    }
    if (game.elapsed < (loaded.dip || 0)) return
    loaded.dip = game.elapsed + 1.6
    const put = on => {
      if (this.world.rooms.get(loaded.id) === loaded && game.save.dark?.[loaded.id] === undefined) {
        for (const fitting of game.parts.fittings(loaded)) {
          if (on || fitting.lamp.burns > 0) game.parts.glass(loaded, fitting, on)
        }
      }
    }
    for (const [ms, on] of [[30, 0], [110, 1], [190, 0], [260, 1], [420, 0], [1150, 1]]) {
      after(() => put(on), ms)
    }
    this.once('arc', 'The light goes down with it, thinks it over, and comes back.')
  }

  gone(loaded, holder) {
    if (holder.ranges) wipe(loaded.mesh.geometry.index, ...holder.ranges)
  }

  load(loaded) {
    const losses = this.game.save.low?.[loaded.id]
    if (losses) {
      for (const i in losses) {
        if (losses[i] === -1 && loaded.holds?.[i]) this.gone(loaded, loaded.holds[i])
      }
    }
  }

  // jets that burn, and the light of a blast. Lamps are put in every picture, like the muzzle flash
  burn(dt) {
    const game = this.game
    const renderer = game.renderer
    const FAR = 1e5
    const light = (pos, tint, brightness, reach, brief) => ({ pos, color: tint, brightness, reach, brief, kind: 99,
      min: [-FAR, -FAR, -FAR], max: [FAR, FAR, FAR] })
    this.lit = []
    this.jets = this.jets.filter(jet => this.world.rooms.get(jet.loaded.id) === jet.loaded && jet.line.left > 0)
    for (const jet of this.jets) {
      const time = Math.min(1, 1.25 * jet.line.left / jet.line.all) ** .7
      let first = true
      for (const hole of jet.holes) {
        const normal = hole.normal
        if (!hole.lit) {
          if ((hole.puffWait -= dt) < 0 && hole.jet !== game.steam.at) {
            hole.puffWait = .07
            game.impacts.puff(alongRay(hole.pos, normal, .08), normal, [.5, .52, .54], 1, .8 * time)
          }
          continue
        }
        hole.jet.thin = .2
        if ((hole.puffWait -= dt) < 0) {
          hole.puffWait = (renderer.tier.low ? .035 : .018) * Math.min(3, jet.holes.length)
          const v = 4.2 * time
          game.impacts.flame(hole.pos, [normal[0] * v + swing() * .35, normal[1] * v + .5 + swing() * .3,
            normal[2] * v + swing() * .35], .06 + .03 * luck.random(), (.2 + luck.random() * .16) * (.4 + .6 * time))
          if (luck.chance(.12)) {
            game.impacts.puff(alongRay(hole.pos, normal, .9 * time), [0, 1, 0], [.09, .085, .08], 1, .8)
          }
        }
        if (first && (jet.sparkWait = (jet.sparkWait || 0) - dt) < 0) {
          jet.sparkWait = .4
          game.audio.noise(hole.pos, .3 * time, .8, 420, .5, 'lowpass', .5, .1, 300)
        }
        if (first) {
          this.lit.push(
            light(alongRay(hole.pos, normal, .55 * time), [1, .52, .16],
              (2.6 + Math.sin(renderer.time * 31) * .4 + Math.sin(renderer.time * 47) * .3) * time, 9)
          )
        }
        first = false
        const pos = game.player.pos
        const v = [pos[0] - hole.pos[0], pos[1] + game.player.height * .7 - hole.pos[1], pos[2] - hole.pos[2]]
        const along = v[0] * normal[0] + v[1] * normal[1] + v[2] * normal[2]
        if (along > 0 && along < 1.5 * time && Math.hypot(...v.map((x, i) => x - normal[i] * along)) < .45 &&
          (jet.burnWait = (jet.burnWait || 0) - dt) < 0)
        {
          jet.burnWait = .4
          game.hurt(7, hole.pos, 'blast')
        }
      }
    }
    this.lamps = this.lamps.filter(lamp => (lamp.time += dt) < 1.1)
    for (const lamp of this.lamps) {
      // Blasts and arcs fade in place. Keep the same lamp so Shade can reuse its shadow until the surrounding voxels
      // change.
      const innerLight = lamp.light ||= light(lamp.pos, lamp.color || [1, .6, .26], 0, 18, 1)
      // Arms already submitted this lamp for the current frame. Publish the next intensity in light() next frame.
      innerLight.nextIntensity = (lamp.brightness || 38) * Math.max(0, 1 - lamp.time / 1.1) ** 4
      this.lit.push(innerLight)
    }
  }

  light() { // called by arms.js, once the lamps of this picture are known
    if (!this.lit.length) return
    for (const lamp of this.lit) {
      if (lamp.brief) lamp.brightness = lamp.nextIntensity
    }
    this.game.renderer.extra(...this.lit)
    if (!this.jets.length && !this.lamps.length) this.lit = []
  }

  once(what, text) {
    const felt = this.game.save.felt
    if (!felt['hit_' + what]) {
      felt['hit_' + what] = 1
      this.game.ui.say(text, 5)
    }
  }

  near(loaded, pos) {
    let best = null
    let apart = 1.15
    for (const use of loaded.uses) {
      if (use.type === 'bed' || use.type === 'piano' || use.type === 'organ' || use.type === 'radio' ||
        use.type === 'water')
      {
        const worldPos = use.worldPos || alongRay(use.pos, loaded.origin, 1)
        const distance = Math.hypot(worldPos[0] - pos[0], (worldPos[1] - pos[1]) * .8, worldPos[2] - pos[2])
        if (distance < apart) {
          apart = distance
          best = use
        }
      }
    }
    return best
  }

  // Light things that come down slowly
  shed(kind, loaded, pos, normal, count) {
    const herd = this.game.parts.herds[kind]
    const floor = this.under(pos, loaded)
    for (let i = 0; i < count; i++) {
      if (herd.list.length >= herd.max) herd.list.shift()
      herd.list.push({
        loaded,
        pos: pos.map(v => v + swing() * .05),
        velocity: [normal[0] * (.6 + luck.random()) + swing() * .8,
          (kind === 'feather' ? 1.4 : .3) + luck.random() * 1.5, normal[2] * (.6 + luck.random()) + swing() * .8],
        yaw: swing() * 3,
        phase: swing() * 3,
        spin: swing() * 6,
        speed: 0,
        id: 0,
        size: .7 + luck.random() * .7,
        time: 90,
        floor: floor + .002,
        slow: kind === 'feather' ? .32 : kind === 'leaf' ? .75 : 1,
        offset: luck.random() * 9
      })
    }
  }

  under(pos, loaded) {
    const [distance] = this.world.ray([pos[0], pos[1] + .02, pos[2]], [0, -1, 0], 6)
    return distance < 5.9 ? pos[1] + .02 - distance : loaded.origin[1]
  }

  // ---- knocking on a pipe. Once in the whole game, long after, somebody or something knocks back. Never explained
  knock(loaded, holder, spot) {
    const save = this.game.save
    const elapsed = this.game.elapsed
    this.knocks = this.knocks.filter(knock => elapsed - knock < 5)
    this.knocks.push(elapsed)
    if (this.knocks.length < 3 || save.felt.knock || save.hours < 4) return
    save.felt.knock = 1
    this.knocks = []
    save.hints = (save.hints || 0) + 1
    const v = holder.to.map((v, i) => v - holder.from[i])
    const distance = Math.hypot(...v) || 1
    const side = luck.chance(.5) ? -1 : 1
    const pos = [...alongRay(spot, v, 16 * side / distance), 1500]
    ;[3600, 4150, 4700].forEach(ms =>
      after(() => {
        if (!this.game.dead) this.game.audio.clang(pos, .8, .45)
      }, ms)
    )
  }

  update(dt) {
    if (this.clouds.length) this.fog(dt)
    if (this.jets.length || this.lamps.length) this.burn(dt)
    const game = this.game
    const pos = game.player.pos
    if (!this.runs.length) return
    this.runs = this.runs.filter(run =>
      this.world.rooms.get(run.loaded.id) === run.loaded && !run.of?.gone && (run.of?.top ?? run.top) > run.y + .004
    )
    this.tick -= dt
    const now = this.tick < 0
    if (now) this.tick = .02
    for (const run of this.runs) {
      const wet = run.holder.kind === 'water'
      const head = run.top - run.y
      const pace = wet ? Math.sqrt(19.6 * head) * .75 : .35
      if (run.of) {
        run.top = run.of.top
      } else {
        run.top -= dt * (wet ? .012 + .03 * Math.sqrt(head) : .02)
      }
      if (!run.of && (run.time -= dt) < 0) {
        run.time = 1
        this.low(run.loaded, run.index, run.top)
      }
      if (!now || Math.hypot(pos[0] - run.pos[0], pos[2] - run.pos[2]) > 16) continue
      const herd = game.parts.herds[wet ? 'drop' : 'grain']
      run.floor ??= this.under(alongRay(run.pos, run.normal, .12), run.loaded)
      const fall = Math.sqrt(Math.max(.02, run.pos[1] - run.floor) / 4.9)
      game.impacts.run([...run.pos], [run.normal[0] * pace + swing() * .02, .03, run.normal[2] * pace + swing() * .02],
        fall, wet ? [.62, .72, .76] : [1.05, .8, .42], (wet ? .009 : .008) * (.6 + Math.min(.6, head * 2)),
        wet ? .62 : .9)
      if (run.ticks % 2 === 0) {
        for (let i = 0; i < 1; i++) {
          if (herd.list.length >= herd.max) herd.list.shift()
          herd.list.push({ loaded: run.loaded, pos: alongRay(run.pos, run.normal, i * .012),
            velocity: [run.normal[0] * pace + swing() * .05, .05 + swing() * .04, run.normal[2] * pace + swing() * .05],
            yaw: swing() * 3, phase: 0, spin: swing() * 4, speed: 0, id: 0,
            size: wet ? .8 + luck.random() * .8 : .8 + luck.random() * .5,
            time: wet ? .1 + Math.sqrt(Math.max(.02, run.pos[1] - run.floor) / 4.9) : 60, floor: run.floor })
        }
      }
      if (++run.ticks % 14 === 0) {
        game.audio.noise([run.pos[0], run.floor, run.pos[2]], wet ? .05 : .025, .32, wet ? 1900 : 4200, .7, 'bandpass',
          .3, .08)
      }
      if (wet && run.ticks % 12 === 0) {
        const time = Math.sqrt(Math.max(.02, run.pos[1] - run.floor) / 4.9)
        const landing = [run.pos[0] + run.normal[0] * pace * time, run.floor, run.pos[2] + run.normal[2] * pace * time]
        run.pool ??= game.body.drop('puddle', landing, .42, run.loaded, [.95, .97, 1]) || 0
        if (run.pool) {
          run.pool.vol = Math.min(26, (run.pool.vol || 0) + 1.2)
          run.pool.time = Math.min(run.pool.time, 5)
        }
      }
    }
  }
}
