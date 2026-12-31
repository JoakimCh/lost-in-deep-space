// Coming in somewhere: what he thinks the first time, what goes on the map, and what one hears there.
import { luckOf } from '../lib/chance.js'
import { denEnter } from './dens.js'
import { coldRoom } from '../ship/plan.js'
import { after } from '../lib/clock.js'
import { ENTER } from './lore.js'
import { CELL } from '../ship/core.js'

const luck = luckOf('game')

// What he thinks when he comes in somewhere, or steps into water, for the first time
export function arrive(game, cur, { tub, bath, deep }) {
  const save = game.save
  const world = game.world
  const tour = game.tour?.on && game.paused
  if (bath > .5 && !save.felt.pool) {
    save.felt.pool = 1
    game.ui.say(
      tub.lit
        ? 'Warm. You had forgotten that water could be warm.\nYou stand quite still, and for a while nothing on this ship wants anything from you.'
        : 'It closes around you, black and mild. You keep your arms above the surface without knowing why.',
      9
    )
  }
  if (deep > .05 && !bath && !save.felt.flood && !save.asleep && !tour) {
    save.felt.flood = 1
    game.ui.say(
      'Black water, bitterly cold. A hundred years of leaks have run down here.\nA section this wet must have a pump room.',
      9
    )
  }
  if (cur && cur.id !== game.inId && !tour) {
    world.homely()
    const den = save.dens[game.inId]
    if (den) den.hour = save.hours
    game.inId = cur.id
    if (cur.den) denEnter(game, cur.id)
    if (cur.type === 'freezer') {
      const roll = coldRoom(cur) ? 'in_cold' : 'in_thaw'
      if (!save.felt[roll]) {
        save.felt[roll] = 1
        after(
          () =>
            game.ui.say(roll === 'in_cold'
              ? 'The cold takes your breath and shows it to you. A hundred years, and it is still running. Do not stay long.'
              : 'It gave up long ago. What was kept in here has been growing since.', 8),
          500
        )
      }
    }
    if (cur.web && cur.type === 'duct' && save.felt.in_duct && !save.felt.web) {
      save.felt.web = 1
      after(() => game.ui.say('Silk, and small bones. The rats that came in here did not go out again.', 7), 500)
    }
    if (ENTER[cur.type] && !save.felt['in_' + cur.type]) {
      save.felt['in_' + cur.type] = 1
      after(() => game.ui.say(ENTER[cur.type], 7), 500)
    }
    game.ringT = cur.type === 'phones' ? 6 : 0
  }
}

export function discover(game, cur) { // a room he has never been in: it goes on the map
  const save = game.save
  const world = game.world
  game.map.add(world.rooms.get(cur.id))
  save.seen++
  {
    const room = world.rooms.get(cur.id)
    const sec = cur.id.split(',').slice(0, 3).join()
    if (cur.den) {
      save.hints++
      game.ui.say(
        save.felt.den
          ? ['Another one. The bedding is warm.', 'Another bed, another candle. Whoever it is keeps moving.',
            'The candle is out, and still smoking.'][(save.felt.den - 1) % 3]
          : `The plan calls this a ${
            cur.type === 'closet' ? 'locker' : 'pipe shaft'
          }. Someone lives here. The candle is lit.`,
        9
      )
      save.felt.den = (save.felt.den || 0) + 1
    } else if (cur.sealed && !save.felt.sealed) {
      save.felt.sealed = 1
      game.ui.say('Dust, and nothing else. This is what the ship looked like.', 7)
    }
    const hive = cur.hive
    if (room.brood && hive && !save.felt['n' + hive] && !save.cleared[hive]) {
      save.felt['n' + hive] = 1
      if (save.felt.nest) {
        game.ui.say('Shells again. Step lightly.', 6)
      } else {
        save.felt.nest = 1
        game.ui.say('Eggshells, thick as a plate. Whatever was inside got out by itself.', 8)
      }
    }
  }
  if (!save.asleep) {
    const cond = world.rooms.get(cur.id).cond
    if (cond !== 'worn' && !save.felt[cond] && cur.type === 'corridor') {
      save.felt[cond] = 1
      game.ui.say(
        { kept: 'The floor here is clean. Somebody, or something, still mops it.',
          green: 'It smells of rain in here. There has never been rain in here.',
          foul: 'The smell reaches you before the light does. Your boots stick.' }[cond],
        8
      )
    }
  }
}

export function roomSounds(game, cur, dt) { // a room full of clocks, one so quiet that he hears his heart, a telephone
  const audio = game.audio
  const pos = game.player.pos
  const type = cur.type
  if (type === 'clockroom' && Math.floor(game.elapsed * 2) !== Math.floor((game.elapsed - dt) * 2)) {
    for (let i = 0; i < 3; i++) {
      audio.tick([(cur.cx + luck.random() * cur.width) * CELL, pos[1] + 1.5,
        (cur.cz + luck.random() * cur.depth) * CELL], .07)
    }
  }
  if (type === 'quiet' && Math.floor(game.elapsed / 1.05) !== Math.floor((game.elapsed - dt) / 1.05)) {
    audio.heart()
  }
  if (game.ringT > 0 && (game.ringT -= dt) <= 0) {
    audio.ring([(cur.cx + cur.width / 2) * CELL, pos[1] + 1.5, (cur.cz + cur.depth / 2) * CELL])
  }
}

// presence: quiet, rare, never confirmed
export function hint(game) {
  const save = game.save
  const pos = game.player.pos
  const angle = game.player.yaw + Math.PI + (luck.random() - .5)
  const ahead = distance => [pos[0] - Math.sin(angle) * distance, pos[1], pos[2] - Math.cos(angle) * distance]
  const roll = luck.random()
  save.hints++
  if (game.parlour.echo(ahead(20))) return
  if (roll < .3) return game.audio.walk(ahead(14), 4 + luck.random() * 4 | 0)
  if (roll < .52) return game.audio.knock(ahead(12), 3)
  const mark = game.trail.find(mark =>
    !mark.lock && mark.target > .5 && game.world.doors.has(mark.key) && !game.world.visible.has(mark.roomA?.id) &&
    !game.world.visible.has(mark.roomB?.id)
  )
  if (mark) {
    game.world.toggle(mark)
    return game.audio.door(mark.pos)
  }
  for (const room of game.world.rooms.values()) {
    if (!game.world.visible.has(room.id) && room.lampsW.some(lamp => lamp.burns)) {
      for (const lamp of room.lampsW) lamp.burns = 0
      return game.audio.clunk(room.origin)
    }
  }
}
