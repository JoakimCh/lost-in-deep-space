// The pump room, watertight doors, and doors that have to be forced.
import { basinParts } from '../ship/sections.js'
import { percent } from '../lib/numbers.js'
import { secOf } from './levels.js'
import { floodAt } from '../ship/plan.js'

export function sump(game, u) {
  const save = game.save
  const world = game.world
  const sec = basinParts()[0]
  const name = 'the deck below'
  const level = world.depth(sec)
  const have = save.inventory.gasket > 0
  return { label: 'Bilge pump', sub: level < .03
    ? 'The sump is empty'
    : !world.powered(u.room.id)
    ? 'There is no power in here'
    : have
    ? `Fit a gasket and drain ${name}`
    : 'The shaft seal is gone. Needs a gasket', act: () => {
      if (level < .03) return game.ui.say('It turns over once, dry, and stops itself.')
      if (!world.powered(u.room.id)) {
        game.audio.clunk(u.worldPos)
        return game.ui.say(
          'The switch goes over and nothing happens. There is no power in here.\nSomewhere between this room and the reactor something has given up.',
          7
        )
      }
      if (!have) {
        game.audio.clunk(u.worldPos)
        return game.ui.say('The motor is willing. The seal is a ring of crumbs. A gasket would do it.')
      }
      if (save.ship.power < 10) {
        return game.ui.say('The motor hums and does not turn. The ring main is too weak.')
      }
      const all = world.joined()
      save.inventory.gasket--
      world.pour(all, 0)
      save.ship.power = percent(save.ship.power - 3)
      save.ship.water = percent(save.ship.water + 22)
      game.audio.pump(u.worldPos)
      game.shake = Math.max(game.shake, .5)
      game.ui.say(
        `The pump coughs, catches, and settles. The water in ${name} begins to go down.\nWhat sank here will be lying on the floor.`,
        10
      )
      game.store()
    } }
}

// watertight doors in the bilges: the lamp tells the truth, and what you open runs together
export function watertight(game, origin) {
  const world = game.world
  const sec = secOf(world.current.id)
  const side = origin.sides.find(side => side !== sec) || sec
  const depthHere = world.depth(sec)
  const depthThere = world.depth(side)
  const open = origin.target > .5
  const zone = origin.sides.every(side => floodAt(...side.split(',').map(Number)))
  return { label: 'Watertight door', sub: open
    ? 'Turn the wheel and close it'
    : depthThere > .03
    ? 'Red lamp. There is water behind it'
    : 'Green lamp. Dry on the other side', act: () => {
      if (origin.opening !== origin.target) return
      if (!open && !zone && Math.max(depthHere, depthThere) > .03) {
        game.audio.clunk(origin.pos)
        return game.ui.say(
          'The wheel stops after a quarter turn. INTERLOCK: WATER.\nThe dry side of the ship keeps itself dry. There has to be a way down from above.',
          9
        )
      }
      world.toggle(origin)
      game.audio.clunk(origin.pos)
      game.audio.door(origin.pos)
      if (open) {
        return game.ui.say('It shuts itself, as it did the first time. What water there is stays where it is.', 5)
      }
      const distance = world.mix(sec)
      if (distance > .02) {
        game.audio.rush(origin.pos, Math.min(26, distance / .035))
        game.shake = Math.max(game.shake, .6)
        game.ui.say(
          depthThere > depthHere
            ? 'The seal cracks, and the water comes through at your knees.'
            : 'The seal cracks. The water around you begins to pull towards the door.',
          7
        )
      }
      game.store()
    } }
}

export function pry(game, origin) { // three heaves, and the whole section hears each of them
  if (game.elapsed < (game.pryT || 0)) return
  game.pryT = game.elapsed + .75
  const pried = origin.pried = (origin.pried || 0) + 1
  const audio = game.audio
  audio.clang(origin.pos, .55, .6)
  audio.creak(origin.pos)
  game.shake = Math.max(game.shake, .35)
  game.brood.hear(game.player.pos, 18)
  game.weavers.hear(game.player.pos, 18)
  if (pried < 3) {
    return game.ui.say(
      pried === 1
        ? 'You get the claw into the gap and lean on it. A finger’s width.'
        : 'It groans, and gives a little more.',
      4
    )
  }
  game.save.doors[origin.key] = 0
  game.world.toggle(origin)
  audio.door(origin.pos)
  game.ui.say('Something in the frame snaps, and the door lets go.', 6)
  game.store()
}
