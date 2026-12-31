// What one can make on a hot plate: soup of what he has grown, a carp, a rat.
import { luckOf } from '../lib/chance.js'
import { ITEMS } from './items.js'
import { percent } from '../lib/numbers.js'
import { give } from './taking.js'
import { after } from '../lib/clock.js'

const luck = luckOf('cooking')

// the best he can make of what is in his bag
export const cook = using => soup(using) || (using.save.inventory.fish > 0 ? carp(using) : hotPlate(using))

function soup({ game, use, save, audio, say }) {
  const veg = ['tomato', 'bean', 'radish'].flatMap(kind => Array(save.inventory[kind] || 0).fill(kind))
  const two = veg.length ? [veg[0], [...veg].reverse().find(kind => kind !== veg[0]) || veg[1]].filter(Boolean) : []
  if (two.length < 2 && veg.length && save.inventory.algae > 0) two.push('algae')
  if (two.length > 1) {
    return {
      label: 'Make soup',
      sub: save.ship.power < 8
        ? 'No power'
        : two[0] === two[1]
        ? { tomato: 'two tomatoes', bean: 'beans', radish: 'two radishes' }[two[0]]
        : two.map(roll => ITEMS[roll].name.toLowerCase()).join(' and '),
      act: () => {
        if (save.ship.power < 8) return say('The plate stays cold.')
        if (save.ship.water > 4) {
          save.ship.water = percent(save.ship.water - .5)
        } else if (save.inventory.bottle > 0) {
          save.inventory.bottle--
        } else {
          return say('You would need water, and the pipes are dry.')
        }
        for (const kind of two) save.inventory[kind]--
        game.heat.plate(use.worldPos)
        give(game, 'soup')
        save.warmth = percent(save.warmth + 12)
        for (let i = 0; i < 7; i++) {
          after(() => audio.noise(use.worldPos, .06, .16, 260 + i * 25, 3, 'bandpass', .1), i * 330)
        }
        const soup = save.felt.soup = (save.felt.soup || 0) + 1
        say(
          ['It takes a long time, and you do not mind. When it is done there is enough for two.',
            'You taste it with your finger. It needs salt. It has needed salt for a hundred years.',
            'The steam finds its way out into the corridor, and goes looking for somebody.'][(soup - 1) % 3],
          8
        )
      }
    }
  }
}

function carp({ game, use, save, audio, say }) {
  return {
    label: 'Grill the carp',
    sub: save.ship.power < 8 ? 'No power' : '',
    act: () => {
      if (save.ship.power < 8) return say('The plate stays cold.')
      game.heat.plate(use.worldPos)
      save.inventory.fish--
      give(game, 'grilled')
      audio.noise(use.worldPos, .1, 2.6, 5200, .5, 'highpass', .2, .3)
      const grill = save.felt.grill = (save.felt.grill || 0) + 1
      say(
        ['The skin goes gold. You did this yourself, all of it, from the water to the plate.',
          'It smells like something you were told about.',
          'You turn it once, and leave it alone, the way you must have been taught.'][(grill - 1) % 3],
        7
      )
    }
  }
}

function hotPlate({ game, use, save, audio, say }) {
  return {
    label: save.inventory.rat > 0 ? 'Cook the rat' : 'Hot plate',
    sub: save.ship.power < 8 ? 'No power' : '',
    act: () => {
      if (save.ship.power < 8) return say('The plate stays cold.')
      game.heat.plate(use.worldPos)
      if (!(save.inventory.rat > 0)) {
        audio.clunk(use.worldPos)
        return say(
          luck.pick(['The ring goes from black to red. You stand as close as you can.',
            'You warm your hands over it. Stay a while.']),
          4
        )
      }
      save.inventory.rat--
      give(game, 'cooked')
      audio.noise(use.worldPos, .1, 2.6, 5200, .5, 'highpass', .2, .3)
      say('The smell brings two more of them to the doorway.')
    }
  }
}
