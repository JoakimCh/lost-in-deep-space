// Steam from a burst pipe (built by ship/steam.js). The nearest jet is drawn by the fog itself (gl(125) and gl(126) in
// lightfield.js), so lamps shine into it.
// Its handwheel turns it off and on again, kept in save.steam. Turning it mends nothing.
import { coldRoom } from '../ship/plan.js'
const DAMP = each('steamLeft') // how many lines still have steam in them
import { enters } from './react.js'
import { chanceOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { each } from '../rooms/index.js'

const luck = luckOf('steam')
const BREATH = .035
const alongRay = (point, v, time) => point.map((distance, i) => distance + v[i] * time)

export class Steam {
  constructor(game) {
    Object.assign(this, { game, strength: 0, at: null, soundWait: 0, holes: [] })
  }

  // The pipe a bullet has hit, if it was one: pos in the ship, loaded the room
  tube(loaded, pos) {
    let best = null
    let bestDistance = .03
    for (const tube of loaded.tubes || []) {
      const local = pos.map((v, i) => v - loaded.origin[i] - tube.from[i])
      const lines = tube.to.map((v, i) => v - tube.from[i])
      const line = lines[0] ** 2 + lines[1] ** 2 + lines[2] ** 2 || 1
      const time = Math.max(0, Math.min(1, (local[0] * lines[0] + local[1] * lines[1] + local[2] * lines[2]) / line))
      const off = Math.abs(Math.hypot(...local.map((v, i) => v - lines[i] * time)) - tube.radius * 1.1)
      if (off < Math.min(bestDistance, tube.radius * .5 + .004)) {
        bestDistance = off
        best = tube
      }
    }
    return best
  }

  // Did it go in? The same rule as for a bottle of gas (`enters`): about every second square hit, never at a flat
  // angle. Every hole lets the same line empty faster. Only some lines hold steam, and what is in one comes out once:
  // it is written down as empty at once, so it stays empty when he comes back.
  pierce(loaded, pipe, point, normal, v, gun) {
    const save = this.game.save
    const square = Math.abs(normal[0] * v[0] + normal[1] * v[1] + normal[2] * v[2])
    if (pipe.radius < .018 || !enters(gun, square)) return false
    const id = loaded.id
    const holes = (save.spent ||= {})[id] ||= []
    const line = this.holes.find(hole => hole.loaded === loaded && hole.pipe.index === pipe.index)?.line
    if (!line &&
      (holes.includes(pipe.index) || save.ship.heat < 25 ||
        chanceOf('pipe', loaded.room.seed, pipe.index) > (DAMP[loaded.room.type] ?? .22)))
    {
      if (!holes.length) delete save.spent[id]
      return true
    }
    const lasts = Math.min(34, 7 + pipe.radius * 190) * (.7 + chanceOf('pressure', loaded.room.seed, pipe.index) * .6)
    const stroke = line || { left: lasts, all: lasts }
    if (!line) holes.push(pipe.index)
    if (stroke.left <= 0 || line && this.holes.filter(hole => hole.line === line).length > 6) return true
    const jet = { loaded, pipe, line: stroke, worldPos: point.map((distance, i) => distance + normal[i] * .012),
      normal: [normal[0], normal[1] + .08, normal[2]], strength: .01 }
    this.holes.push(jet)
    this.at = jet
    this.strength = 1
    this.soundWait = 0
    const audio = this.game.audio
    audio.noise(jet.worldPos, .5, .5, 2600, .5, 'bandpass', .5, .002, 4200)
    if (!save.felt.pierced) {
      save.felt.pierced = 1
      this.game.ui.say('Steam. There was still pressure in that one.', 5)
    }
    return true
  }

  // a bottle of gas
  vent(loaded, point, normal, line, fire) {
    const jet = { loaded, pipe: {}, line, worldPos: alongRay(point, normal, .012), normal: [...normal], strength: .01,
      gas: 1, thin: fire ? .25 : 1 }
    this.holes.push(jet)
    this.at = jet
    this.strength = 1
    this.soundWait = 0
    this.game.audio.noise(jet.worldPos, .7, .6, 3600, .5, 'bandpass', .6, .002, 5200)
    return jet
  }

  update(dt) {
    const game = this.game
    const world = game.world
    const pos = game.player.pos
    const save = game.save
    const renderer = game.renderer
    let best = null
    let bestDistance = 15
    // the pressure falls, and near the end it coughs
    if (this.holes.length) {
      this.holes = this.holes.filter(hole => world.rooms.get(hole.loaded.id) === hole.loaded && hole.line.left > 0)
      if (!game.paused) {
        for (const hole of this.holes) {
          hole.line.left -= dt
          const pressure = Math.max(0, hole.line.left / hole.line.all)
          hole.strength = .62 * (hole.thin || 1) * Math.min(1, pressure * 1.25) ** .8 *
            (pressure < .25 ? .75 + .25 * Math.sin(renderer.time * 23) * Math.sin(renderer.time * 9.1) : 1)
          const distance =
            Math.hypot(hole.worldPos[0] - pos[0], (hole.worldPos[1] - pos[1] - 1) * 2, hole.worldPos[2] - pos[2]) -
            (hole.loaded.id === world.current?.id ? 4 : 0)
          if (distance < bestDistance && (world.visible.has(hole.loaded.id) || hole.loaded.id === world.current?.id)) {
            bestDistance = distance
            best = hole
          }
        }
      } else if (this.at?.line) best = this.at
    }
    // The fog draws one jet, the nearest. The others blow too, as loose puffs
    if (!game.paused) {
      for (const hole of this.holes) {
        if (!hole.gas && hole !== this.at && world.visible.has(hole.loaded.id) &&
          (hole.checkWait = (hole.checkWait || 0) - dt) < 0)
        {
          hole.checkWait = renderer.tier.low ? .1 : .05
          const v = 1.2 + hole.strength * 4
          game.impacts.mist(hole.worldPos, hole.normal.map(x => x * v + (luck.random() - .5) * .25), [.5, .53, .55],
            .022, .8, .24, .4)
          if (luck.chance(.12)) game.audio.noise(hole.worldPos, .1 * hole.strength, .9, 3600, .5, 'bandpass', .25, .2)
        }
      }
    }
    for (const room of world.rooms.values()) {
      for (const air of room.airs) {
        if (air.kind === 'steam') {
          air.worldPos ||= air.pos.map((v, i) => v + room.origin[i])
          air.strength ??= save.steam?.[room.id] ? 0 : 1
          const live = game.parts.live.get(room.id + ':' + air.part)
          const to = save.steam?.[room.id] ? live ? 1 - live.open : 0 : live ? 1 - live.open : 1
          air.strength += (to - air.strength) * Math.min(1, dt * 5)
          const distance =
            Math.hypot(air.worldPos[0] - pos[0], (air.worldPos[1] - pos[1] - 1) * 2, air.worldPos[2] - pos[2]) -
            (room.id === world.current?.id ? 4 : 0)
          if (distance < bestDistance && air.strength > .01 &&
            (world.visible.has(room.id) || room.id === world.current?.id))
          {
            bestDistance = distance
            best = air
          }
        }
      }
    }
    if (best !== this.at) {
      this.strength -= dt * 3
      if (this.strength <= 0 || !this.at) {
        this.at = best
        this.strength = 0
      }
    } else {
      this.strength = Math.min(1, this.strength + dt * 3)
    }
    const drop = this.at
    const env = renderer.env
    if (!drop || this.strength <= 0) {
      env.plume = game.showers.plume || this.breath(dt)
      return
    }
    env.plume = { pos: drop.worldPos, normal: drop.normal, strength: drop.strength * this.strength *
      (.88 + .12 * Math.sin(renderer.time * 7.3) * Math.sin(renderer.time * 3.1)) }
    const far = Math.hypot(...drop.worldPos.map((v, i) => v - pos[i] - (i === 1 ? 1.3 : 0)))
    if ((this.soundWait -= dt) < 0 && !game.paused) {
      this.soundWait = .75
      game.audio.noise(drop.worldPos, .13 * drop.strength, 1.5, 3400 + 1200 * drop.strength, .45, 'bandpass', .25, .6)
      game.audio.noise(drop.worldPos, .06 * drop.strength, 1.5, 700, .6, 'bandpass', .25, .6)
    }
    if (far < 2.2 && drop.strength > .3 && !drop.gas) {
      save.warmth = Math.min(100, save.warmth + dt * .9)
      if (!save.felt.steam) {
        save.felt.steam = 1
        game.ui.say('Wet heat, coming out of the wall. So this is where the damp is from.', 6)
      }
    }
  }

  // In a freezer, or anywhere once the ship itself has gone cold, he can see his own breath. Out through the mouth and
  // left hanging where it was let go.
  breath(dt) {
    const game = this.game
    const save = game.save
    const player = game.player
    const cur = game.world.current
    const cold = cur && (coldRoom(cur) ? 1 : save.ship.heat < 25 ? .55 : 0)
    if (!cold || game.paused || cur.type === 'tram') {
      this.puff = null
      return null
    }
    const breath = this.puff ||= { time: 1.2, strength: 0 }
    breath.hard = Math.max((breath.hard || 0) - dt * .08, Math.min(1, player.moving / 3.5))
    if ((breath.time -= dt) < 0) {
      breath.time = 4.1 - breath.hard * 2.5
      breath.at = 0
      const dir = player.dir()
      const ahead = [Math.sin(player.yaw) * -1, 0, -Math.cos(player.yaw)]
      breath.normal = [dir[0], dir[1] - .32, dir[2]]
      breath.pos = [player.pos[0] + ahead[0] * .16, player.pos[1] + player.height - .11, player.pos[2] + ahead[2] * .16]
      breath.speed = [...player.velocity]
      game.audio.noise(null, .012 + breath.hard * .03, .9, 700, .7, 'bandpass', .1, .3, 420)
    }
    // it drifts off as it thins
    if (breath.at === undefined) return null
    breath.at += dt
    const swell = Math.min(1, breath.at * 2.6) * Math.max(0, 1 - breath.at / 2.3) ** 1.5
    for (const i of [0, 2]) breath.pos[i] += breath.speed[i] * dt * .8
    if (swell < .004) return null
    const go = .28 * Math.max(0, breath.at - .5)
    const distance = Math.hypot(...breath.normal)
    return { pos: breath.pos.map((v, i) => v + breath.normal[i] / distance * go), normal: breath.normal,
      strength: BREATH * cold * swell }
  }

  turn(loaded, shut) {
    const save = this.game.save
    const steam = save.steam ||= {}
    if (shut) {
      if (!steam[loaded.id]) this.game.tally('pipes')
      steam[loaded.id] = 1
    } else {
      delete steam[loaded.id]
    }
    if (shut && !save.felt.valve) {
      save.felt.valve = 1
      after(() => this.game.ui.say('The hiss thins out and stops. The pipe is as split as before, but quiet.', 6), 1800)
    }
  }
}
