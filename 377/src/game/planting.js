// Boxes of earth: sowing, watering, picking, and what can be cooked from it.
import { luckOf } from '../lib/chance.js'
import { keyOf, KINDS, SEEDS, wild, stage, tend, STAGE, MOIST } from './grow.js'
import { give } from './taking.js'
import { percent } from '../lib/numbers.js'

const luck = luckOf('game')

// growing things
export function plot(game, u) {
  const save = game.save
  const plots = save.plots ||= {}
  const key = keyOf(u)
  const plot = u.wild ? 1 : plots[key]
  const say = (text, seconds = 6) => game.ui.say(text, seconds)
  const have = KINDS.filter(kind => save.seeds?.[kind] > 0)
  if (!plot) {
    const put = kind => {
      save.seeds[kind]--
      plots[key] = { kind, height: 0, time: save.hours, watered: save.hours, visited: save.hours, count: 0 }
      game.audio.pick()
      say(
        `You press the seeds in with one finger, and water them. ${
          SEEDS[kind].name
        }.\nNow there is something on this ship that needs you.`,
        8
      )
      game.store()
    }
    return {
      label: have.length === 1
        ? `Plant ${SEEDS[have[0]].name.toLowerCase()}`
        : have.length
        ? 'Plant something'
        : 'Seed box',
      sub: have.length ? '' : 'Dark earth, and you have no seeds',
      act: () => {
        if (!have.length) return say('You crumble some of it between your fingers. It would do.')
        if (have.length === 1) return put(have[0])
        const box = document.createElement('div')
        let pick
        box.className = 'row'
        game.freeze()
        for (const spot of have) {
          const element = document.createElement('button')
          element.className = 'btn'
          element.textContent = `${SEEDS[spot].name} × ${save.seeds[spot]}`
          element.onclick = () => {
            pick = spot
            game.ui.close()
          }
          box.append(element)
        }
        game.ui.panel('What goes in?', box, () => {
          game.resume()
          if (pick) put(pick)
        })
      }
    }
  }
  if (u.wild) {
    const plant = wild(u, save)
    const seed = SEEDS[plant.kind]
    const thisStage = stage(tend(plant, save.hours))
    return thisStage < 4
      ? { label: seed.name, sub: `Growing wild. ${STAGE[thisStage][0].toUpperCase() + STAGE[thisStage].slice(1)}`,
        act: () =>
          say(luck.pick(['Not yet. It does not know you are hungry.', 'Still green. Come back in a day or so.']), 4) }
      : {
        label: seed.ripe,
        sub: 'Growing wild',
        act: () => {
          plots[key] = plant
          say(
            ['Nobody planted these for you. You say thank you anyway.',
              'It has been seeding itself in here for a hundred years, waiting for a customer.',
              'You wipe the first one on your sleeve. The sleeve was dirtier.',
              'You leave the roots alone. It will be back.'][game.tally('picked') % 4],
            6
          )
          give(game, plant.kind, seed.count)
          game.audio.pick()
          plant.height = seed.height * (seed.again || .05)
          plant.watered = plant.time = save.hours
          game.store()
        }
      }
  }
  tend(plot, save.hours)
  const seed = SEEDS[plot.kind]
  const thisStage = stage(plot)
  const dry = save.hours - plot.watered > MOIST * .6
  if (game.player.crouch) {
    return { label: 'Dig it up', sub: `${seed.name}, ${STAGE[thisStage]}`, act: () => {
      delete plots[key]
      game.audio.pick()
      say('You turn it under. The box is ready for something else.')
    } }
  }
  if (plot.else) {
    return {
      label: seed.name,
      sub: 'The earth is wet',
      act: () => {
        plot.else = 0
        save.hints++
        say(
          ['The earth is dark and wet. You have not been here since it should have dried.',
            'Somebody has watered it again. There are drops on the leaves.',
            'Wet, and turned a quarter round, so that it grows straight.'][
              (save.felt.water = (save.felt.water || 0) + 1) % 3
                ? (save.felt.water - 1) % 3
                : 2
            ],
          8
        )
      }
    }
  }
  if (thisStage === 4 && (seed.count || !dry)) {
    return { label: seed.ripe, sub: seed.count ? '' : 'In flower', act: () => {
      say(seed.got[plot.count++ % seed.got.length], 7)
      if (!seed.count) {
        save.rest = percent(save.rest + 3)
        return
      }
      give(game, plot.kind, seed.count)
      game.audio.pick()
      if (seed.again) {
        plot.height = seed.height * seed.again
      } else {
        delete plots[key]
      }
      game.store()
    } }
  }
  return { label: dry ? 'Water it' : seed.name,
    sub: `${STAGE[thisStage][0].toUpperCase() + STAGE[thisStage].slice(1)}. ${
      dry ? 'The earth is dry' : 'The earth is damp'
    }`, act: () => {
      if (!dry) {
        return say(
          luck.pick(['Nothing to do but wait. You are good at that.',
            'You look at it for a while. It does not seem to mind.',
            'It has moved since last time. Only you would know.']),
          5
        )
      }
      if (save.ship.water > 4) {
        save.ship.water = percent(save.ship.water - .5)
      } else if (save.inventory.bottle > 0) {
        save.inventory.bottle--
      } else {
        return say('The pipes are dry, and you have no bottle to spare for it. It will wait. They are patient.')
      }
      plot.watered = save.hours
      game.audio.noise(u.worldPos, .5, .9, 1500, .6)
      say('The water sinks in with a small ticking sound.', 4)
      game.store()
    } }
}
