// What he could use just now: everything near him is asked, and the best is kept.
import { luckOf } from '../lib/chance.js'
import { drop, target as ladder } from './climb.js'
import { unscope, draw } from './pastimes.js'
import { catchRat, take } from './taking.js'
import { kick } from './living.js'
import { bot, useOf } from './using.js'
import { watertight, pry } from './below.js'

const luck = luckOf('game')

// looking at things
export function find(game) {
  if (game.player.rung) return { label: 'Let go', act: () => drop(game.player) }
  if (game.sit?.use?.what === 'tread') return null
  if (game.stream.on) return game.stream.button
  if (game.sit?.scope) {
    return { label: 'Step back', act: () => {
      game.player.pos = game.sit.back
      game.sit = null
      unscope(game)
    } }
  }
  if (game.sit?.booth) {
    return game.sit.shot && game.sit.shot < 6 ? null : { label: 'Get up', act: () => {
      game.player.pos = game.sit.back
      game.sit = null
    } }
  }
  if (game.sit?.hide) {
    return game.sit.time < .8 ? null : { label: 'Come out', act: () => game.hideouts.out() }
  }
  if (game.sit) {
    return game.sit.time < .6 || game.drawing
      ? null
      : { label: game.sit.count ? 'Draw it again' : 'Draw what you see',
        sub: game.sit.count ? '' : 'Look around first. Walk to get up', act: () => draw(game) }
  }
  const pos = game.player.pos
  const from = [pos[0], pos[1] + game.player.height, pos[2]]
  const dir = game.player.dir()
  let best = null
  let bestScore = 1e9
  const [wall] = game.world.ray(from, dir, 3)
  const see = (worldPos, radius, rad, make) => {
    const v = [worldPos[0] - from[0], worldPos[1] - from[1], worldPos[2] - from[2]]
    const distance = Math.hypot(...v)
    const title = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]
    if (title < 0 || distance > radius || distance > wall + 1.1) return
    const off = Math.sqrt(Math.max(0, distance * distance - title * title))
    if (off > rad) return
    const score = off / rad + distance * .25
    if (score < bestScore) {
      bestScore = score
      best = make()
    }
  }
  for (const rat of game.fauna.rats.list) {
    see([rat.pos[0], rat.pos[1] + .05, rat.pos[2]], 2, .3,
      () => ({ label: 'Catch the rat', sub: game.player.crouch ? '' : 'Crouch for a better chance', act: () =>
        catchRat(game, rat) }))
  }
  game.cats.see(see)
  game.body.see(see)
  for (const animal of game.brood.live) {
    if (animal.state !== 'dead') {
      see([animal.pos[0], animal.pos[1] + animal.size * .35, animal.pos[2]], animal.big ? 2.1 : 1.8,
        animal.big ? .8 : .5, () => ({ label: 'Kick it', sub: animal.big ? 'It will not care much' : '', act: () =>
          kick(game, animal) }))
    }
  }
  for (const animal of game.brood.eggs.list) {
    see([animal.pos[0], animal.pos[1] + .2, animal.pos[2]], 2, .3,
      () => ({ label: 'Crush the egg', sub: 'It is warm', act: () => {
        game.brood.pop(animal)
        game.brood.hear(animal.pos, 9)
      } }))
  }
  for (const robot of game.robots.crew) {
    see([robot.pos[0], robot.pos[1] + (robot.kind === 'water' ? .7 : .22), robot.pos[2]], 2.2, .4, () =>
      bot(game, robot))
  }
  for (const robot of game.robots.weld.seen) see(robot.pos, 2.2, .3, () => bot(game, robot))
  game.weavers.see(see)
  game.parts.see(see)
  game.panes.see(see, from, dir)
  game.hideouts.see(see)
  game.railarms.see(see)
  game.lofts.see(see)
  game.tracks.see(see)
  game.balls.see(see)
  game.windups.see(see)
  game.cranes.see(see)
  game.parlour.see(see)
  game.chalk.see(see)
  if (game.prints?.id) {
    for (const print of game.prints.list) {
      if (print.mesh.visible) {
        see(print.worldPos, 3.1, .3, () => ({ label: 'Wet footprints', act: () => game.ui.say(game.prints.look(), 7) }))
      }
    }
  }
  for (const item of game.items.keys()) {
    if (!game.parts.shut(item)) {
      if (!item.room.wet || item.worldPos[1] > item.room.origin[1] + game.world.level(item.room)) {
        see(item.worldPos, 2.1, .28, () =>
          item.kind === 'bobble'
            ? { ...game.record.target(item), act: () => take(game, item) }
            : item.kind === 'note' || item.kind === 'mug'
            ? { label: item.kind === 'note' ? 'Read the page' : 'Touch the mug', act: () => take(game, item) }
            : game.pack.offer(item))
      }
    }
  }
  for (const loaded of game.world.collidersNear(pos)) {
    for (const use of loaded.uses) {
      if (use.type === 'search' && game.deeds.spent(use) ||
        use.out && (pos[0] - use.worldPos[0]) * use.out[0] + (pos[2] - use.worldPos[2]) * use.out[2] < 0)
      {
        continue
      } /* only from the side it faces */ else if (use.type !== 'ladder') {
        use.type !== 'sump' && loaded.wet && use.worldPos[1] < loaded.origin[1] + game.world.level(loaded) ||
          see(
            use.rim
              ? (length => [use.worldPos[0] + (pos[0] - use.worldPos[0]) / length * use.rim, use.worldPos[1],
                use.worldPos[2] + (pos[2] - use.worldPos[2]) / length * use.rim])(
                  Math.hypot(pos[0] - use.worldPos[0], pos[2] - use.worldPos[2]) || 1
                ) /* a big round thing: the side he stands on */
              : use.worldPos,
            2.2,
            .6,
            () => useOf(game, use)
          )
      } else {
        const spot = ladder(game, use)
        if (spot) {
          see([use.worldPos[0],
            Math.max(use.worldPos[1] - 1, Math.min(use.worldPos[1] + (use.up ? 2.8 : .6), from[1] + dir[1])),
            use.worldPos[2]], 2, .75, () => spot)
        }
      }
    }
  }
  for (const door of game.world.doors.values()) {
    if (door.kind === 'fan') {
      if (!door.dead) {
        see([door.pos[0], door.pos[1] + door.height / 2, door.pos[2]], door.big ? 2.9 : 2.4, .6, () => ({
          label: door.target ? 'Let it run' : 'Stop the fan',
          sub: door.target
            ? door.big ? 'Crouch, and step between the blades' : 'It swings back and starts'
            : door.big
            ? 'It starts by itself when nobody is near'
            : 'It swings aside when it has stopped',
          act: () => {
            game.world.toggle(door)
            game.audio.clunk(door.pos)
            game.audio.tone(door.pos, .05, 3, door.target ? 74 : 30, door.target ? 26 : 74, 'triangle', .1, .8)
          }
        }))
      }
    } else if (door.leaf) {
      const shift = door.opening < .5 ? 0 : -(door.width / 2 + .1)
      const worldPos = [door.pos[0] + (door.axis === 'z' ? shift : 0), door.pos[1] + (door.kind === 'vent' ? .6 : 1.2),
        door.pos[2] + (door.axis === 'x' ? shift : 0)]
      see(worldPos, 2.4, door.opening < .5 ? .85 : .45, () =>
        door.lock
          ? watertight(game, door)
          : door.tram && game.trams.busy
          ? { label: 'Tram door', sub: 'Not while it is moving', act: () => game.audio.clunk(door.pos) }
          : game.liftRide && (door.roomA?.type === 'lift' || door.roomB?.type === 'lift')
          ? { label: 'Lift gate', sub: 'Not while it is moving', act: () => game.audio.clunk(door.pos) }
          : door.kind === 'stuck'
          ? { label: 'Jammed door', sub: 'There is room to squeeze through', act: () => game.audio.clunk(door.pos) }
          : game.world.locked(door)
          ? {
            label: 'Dead door',
            sub: game.save.rounds.crowbar
              ? 'Force it with the crowbar'
              : game.save.inventory.battery > 0
              ? 'Fit a battery cell to the motor'
              : 'No power. A battery cell or a crowbar would move it',
            act: () => {
              if (game.save.rounds.crowbar) return pry(game, door)
              if (!(game.save.inventory.battery > 0)) {
                game.audio.clunk(door.pos)
                return game.ui.say('It does not give. Nothing has moved it in a very long time.')
              }
              game.save.inventory.battery--
              game.save.doors[door.key] = 0
              game.world.toggle(door)
              game.audio.beep(420)
              game.audio.door(door.pos)
              game.ui.say(
                'The motor turns over once, thinks about it, and pulls. The air that comes out is a hundred years old.',
                7
              )
            }
          }
          : {
            label: (door.target > .5 ? 'Close ' : 'Open ') + (door.kind === 'vent' ? 'hatch' : 'door'),
            sub: door.kind === 'vent'
              ? game.player.crouch ? 'It goes through to the other side' : 'Crouch to crawl through'
              : '',
            act: () => {
              if (game.save.ship.power < 3 && luck.chance(.5)) {
                game.audio.clunk(door.pos)
                return game.ui.say('The motor whines and gives up. Try again.')
              }
              game.world.toggle(door)
              game.audio.door(door.pos)
              if (door.target > .5) {
                game.trail.push(door)
                if (game.trail.length > 12) game.trail.shift()
              }
            }
          })
    }
  }
  return game.fishing.on
    ? game.fishing.target(from, dir)
    : best || game.body.here() || game.chalk.target(wall, dir) || game.fishing.target(from, dir)
}

export function beamHits(game, spot) {
  if (!game.lampOn) return false
  const pos = game.player.pos
  const dir = game.player.dir()
  const v = [spot[0] - pos[0], spot[1] - pos[1] - 1.5, spot[2] - pos[2]]
  const distance = Math.hypot(...v)
  return (v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) / distance > .93
}
