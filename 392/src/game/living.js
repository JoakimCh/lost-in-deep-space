// Hunger, thirst, cold, sleep and wounds, and the water he stands in.
import { luckOf } from '../lib/chance.js'
import { percent } from '../lib/numbers.js'

const luck = luckOf('game')

// The water he stands in. tub: the pool of this room; bath: how deep in it; surf: how high the surface lies; deep: over
// his feet
export function water(game, here) {
  const pos = game.player.pos
  const tub = here?.pool
  const bath = tub && pos[0] > here.origin[0] + tub.from[0] && pos[0] < here.origin[0] + tub.to[0] &&
      pos[2] > here.origin[2] + tub.from[1] &&
      pos[2] < here.origin[2] + tub.to[1]
    ? Math.max(0, here.origin[1] + tub.y - pos[1])
    : 0
  const surf = tub && pos[0] > here.origin[0] + tub.from[0] && pos[0] < here.origin[0] + tub.to[0] &&
      pos[2] > here.origin[2] + tub.from[1] &&
      pos[2] < here.origin[2] + tub.to[1]
    ? here.origin[1] + tub.y
    : here?.wet && game.world.level(here) > .02
    ? here.origin[1] + game.world.level(here)
    : undefined
  const deep = surf === undefined ? 0 : Math.max(0, surf - pos[1])
  return { tub, bath, surf, deep }
}

// Time goes by: hunger, thirst, cold, the ship running down, the lamp. false: that was too much for him
export function live(game, dt, cur, { tub, bath, deep, chill, running, walked }) {
  const save = game.save
  const hours = dt / 150
  save.hours += hours
  save.played += dt
  save.dist += walked
  const run = running && game.player.moving > 2.5 ? 1.8 : 1
  save.food = percent(save.food - hours * 2.6 * run)
  save.water = percent(save.water - hours * 3.4 * run)
  save.rest = percent(save.rest - hours * (game.player.swim ? 9 : 3.2) * (save.ship.air < 15 ? 2 : 1))
  save.warmth = percent(
    save.warmth + game.heat.change(dt, hours, cur, bath ? 0 : chill, bath > 0 ? tub.lit ? 2 : 1 : 0)
  )
  game.goals.update(dt)
  game.lock.update(dt)
  game.body.update(dt, bath, chill)
  game.booze.update(dt)
  game.record.update(dt)
  for (const [roll, v] of [['power', 1.5], ['air', 1.15], ['water', .9], ['heat', 1.3]]) {
    save.ship[roll] = percent(save.ship[roll] - hours * v)
  }
  save.health = percent(
    save.health + hours * ((save.food > 20 && save.water > 20 ? 5 : 0) - game.death.drain(bath > 0 ? 0 : deep, cur))
  )
  if (save.safe) save.health = Math.max(save.health, 60)
  if (game.lampOn) {
    save.lamp = percent(save.lamp - dt / 11)
    if (save.lamp <= 0 && !game.told) {
      game.told = 1
      game.ui.say('The lamp fades to an ember. It charges slowly while it is off.')
    }
  } else {
    save.lamp = percent(save.lamp + dt / 24)
  }
  return save.health >= .5
}

export function complain(game) { // once for each need that runs low
  const save = game.save
  for (const [need, lim, sentence] of [['food', 20, 'You are hungry. Something small is scratching behind the panels.'],
    [
      'water',
      20,
      'Your tongue sticks to your teeth.'
    ], ['warmth', 20, 'You cannot feel your fingers. The heat has gone out of the deck.'], ['rest', 15,
    'You read the same sign three times. You need a bunk.']])
  {
    const key = '_' + need
    if (save[need] < lim && !game[key]) {
      game[key] = 1
      game.ui.say(sentence)
    } else if (save[need] > lim + 15) game[key] = 0
  }
}

export function hurt(game, damage, from, who) {
  const save = game.save
  if (save.safe || game.dead) return
  game.death.struck(who)
  if (who === 'weaver') game.body.bitten()
  save.health = percent(save.health - damage)
  game.ui.hurt()
  game.shake = Math.max(game.shake, damage > 15 ? .9 : .4)
  const pos = game.player.pos
  const distance = Math.hypot(pos[0] - from[0], pos[2] - from[2]) || 1
  game.player.velocity[0] += (pos[0] - from[0]) / distance * damage * .16
  game.player.velocity[2] += (pos[2] - from[2]) / distance * damage * .16
  if (save.health < 30 && !game.low) {
    game.low = 1
    game.ui.say('Your sleeve is wet. A med kit would help.', 5)
  }
}

export function kick(game, rat) {
  if (game.kickWait > 0) return
  game.kickWait = .7
  game.audio.thud(rat.pos)
  game.shake = Math.max(game.shake, .15)
  game.brood.hurt(rat, rat.big ? 5 : 14, game.player.pos)
}

// a hull that still moves
export function watch(game, dt) {
  if ((game.quakeT -= dt) < 0) {
    game.quakeT = 260 + luck.random() * 420
    game.shake = 1.4
    game.audio.boom(null)
    game.audio.creak(null)
    game.dip = 2.5
    if (luck.chance(.5)) {
      game.ui.say(
        luck.pick(['Something the size of a street shifts in the hull.',
          'The whole deck leans, a finger’s width, and comes back.', 'Dust falls in a line where the frames meet.'])
      )
    }
  }
  game.dip = Math.max(0, (game.dip || 0) - dt)
  game.kickWait = Math.max(0, (game.kickWait || 0) - dt)
}
