// What happens when he uses something: a long list, one entry for each kind of use a room can have.
import { luckOf, numberOf, diceFor } from '../lib/chance.js'
import { ITEMS } from './items.js'
import { percent } from '../lib/numbers.js'
import { deadTap, give } from './taking.js'
import { after } from '../lib/clock.js'
import { plot } from './planting.js'
import { read, sitDown, peer } from './pastimes.js'
import { terminal } from './terminals.js'
import { sleep } from './dens.js'
import { sectionName } from '../ship/plan.js'
import { DRAWINGS, LOOKS, CALLS, person, BOTSAY } from './lore.js'
import { tram, liftMenu } from './riding.js'
import { sump } from './below.js'
import { PLAN as SHIP } from '../ship/sections.js'
import { DECKS } from '../ship/core.js'

const luck = luckOf('game')

const NEED = { power: 'fuse', air: 'filter', water: 'gasket', heat: 'coil' }

const MACH = { power: 'Power regulator', air: 'Air scrubber', water: 'Water pump', heat: 'Heat exchanger' }

export function useOf(game, use) {
  const save = game.save
  const audio = game.audio
  const say = (...words) => game.ui.say(...words)
  if (use.type === 'machine') {
    const kind = use.kind
    const need = NEED[kind]
    const have = save.inventory[need] > 0
    const lvl = save.ship[kind]
    return {
      label: MACH[kind],
      sub: `${kind[0].toUpperCase() + kind.slice(1)} ${Math.round(lvl)}%.  ` +
        (lvl > 88
          ? 'Running well'
          : have
          ? `Fit a ${ITEMS[need].name.toLowerCase()}`
          : `Needs a ${ITEMS[need].name.toLowerCase()}`),
      act: () => {
        if (lvl > 88) return say('It is running as well as it ever will.')
        if (!have) {
          audio.clunk(use.worldPos)
          return say(`Dead weight without a ${ITEMS[need].name.toLowerCase()}.`)
        }
        save.inventory[need]--
        game.tally('fixed')
        save.ship[kind] = percent(lvl + 38)
        audio.clunk(use.worldPos)
        audio.boom(use.worldPos)
        say(
          { power: 'The breaker bites. Somewhere far off, lights come on.',
            air: 'A long breath moves through the ducts.', water: 'Pipes knock, one after another, away into the dark.',
            heat: 'The metal begins to tick as it warms.' }[kind]
        )
      }
    }
  }
  if (use.type === 'water' && deadTap(game, use)) {
    return { label: 'Drink', sub: 'The light on it is out', act: () => {
      audio.clunk(use.worldPos)
      say(
        ['You press. It hums, thinks about it, and gives up.', 'Not a drop. Somebody has kicked this one before.',
          'Dead. The toilets, though. The toilets always work.'][game.tally('deadtap') % 3],
        5
      )
    } }
  }
  if (use.type === 'water') {
    return {
      label: 'Drink',
      sub: save.ship.water > 4 ? '' : 'The pumps have no pressure',
      act: () => {
        if (save.ship.water < 4) {
          audio.noise(use.worldPos, .1, .8, 300, 1)
          return say('It coughs up air and one brown drop.')
        }
        save.water = percent(save.water + 45)
        save.ship.water = percent(save.ship.water - 2.5)
        audio.noise(use.worldPos, .2, 1.4, 1400, .6, 'bandpass', .4, .1)
        say(luck.pick(['It tastes of pipe.', 'Cold. Clean enough.', 'You drink until your teeth hurt.']))
      }
    }
  }
  if (use.type === 'stove') {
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
  if (use.type === 'stove' && save.inventory.fish > 0) {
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
  if (use.type === 'stove') {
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
  if (use.type === 'plot') return plot(game, use)
  if (use.type === 'book') return { label: 'Take down a book', act: () => read(game, use) }
  if (use.type === 'tread') {
    return { label: 'Run on it', act: () => sitDown(game, { ...use, what: 'tread' }) }
  }
  if (use.type === 'algae') {
    const roll = use.room.id + ':a' + use.number
    const gone = save.taken[roll] && save.hours - save.taken[roll] < 30
    return { label: gone ? 'Scraped clean' : 'Scrape algae', sub: gone ? 'It will grow back' : '', act: () => {
      if (gone) return
      save.taken[roll] = save.hours || .1
      give(game, 'algae')
      audio.noise(null, .08, .3, 700, .8)
      say('A handful of wet green. It keeps growing back.')
    } }
  }
  if (use.type === 'scanner') {
    return { label: 'Lie down', sub: use.off ? 'No light in the ring' : 'It would like a look at you', act: () =>
      use.off
        ? say('You lie there with your hands folded. Nothing looks at you.')
        : (audio.charge(use.worldPos),
          terminal(game, { ...use, sid: use.number * 7 + 3, system: 'med', hue: 'white' })) }
  }
  if (use.type === 'printer') {
    const left = Math.ceil((save.printer || -99) + 9 - save.hours)
    return { label: 'Food printer',
      sub: use.off ? 'Dark' : left > 0 ? 'Thinking about the next one' : 'Three cubes, still warm', act: () => {
        if (use.off || save.ship.power < 6) return say('You say the word soup to it. Nothing.')
        if (left > 0) {
          return say(
            ['PATIENCE IS AN INGREDIENT.', 'NEXT MEAL IN A WHILE. HAVE YOU TRIED WATER?',
              'It remembers that you have eaten, and says so.'][save.hours * 7 % 3 | 0]
          )
        }
        save.printer = save.hours
        save.food = percent(save.food + 20)
        save.water = percent(save.water + 4)
        save.warmth = percent(save.warmth + 5)
        audio.charge(use.worldPos)
        say(
          luck.pick(['Orange: carrot. Green: peas. Yellow: it says JOY, and tastes of custard.',
            'It asks how it was. There are two buttons, and both of them say GOOD.',
            'It is a cube. It tastes exactly like a Sunday.',
            'ENJOY YOUR MEAL, TOMAS. You are not Tomas. You enjoy it.']),
          7
        )
      } }
  }
  if (use.type === 'bed') {
    return { label: 'Sleep', sub: save.rest > 88 ? 'You are not tired' : 'And remember this place', act: () =>
      save.rest > 88 ? say('You lie there and listen to the ship for a while.') : sleep(game, use) }
  }
  if (use.type === 'plan') {
    const sec = use.room.id.split(',').slice(0, 3).join()
    const section = sec.split(',').map(Number)
    const known = save.plans[sec]
    return { label: 'Section plan', sub: known ? 'Already on your map' : 'Copy the outlines to your map', act: () => {
      save.plans[sec] = 1
      audio.beep(700)
      say(`You copy the outlines of ${sectionName(...section)}. The names you will have to remember.`, 6)
    } }
  }
  if (use.type === 'drawing') {
    return { label: 'Look at the drawings', act: () => {
      save.felt.draw = (save.felt.draw || 0) + 1
      save.hints++
      say(DRAWINGS[(save.felt.draw - 1) % DRAWINGS.length], 10)
    } }
  }
  if (use.type === 'airlock' && use.outer) return game.lock.use(use)
  if (use.type === 'airlock') {
    return {
      label: 'Airlock',
      sub: 'Outer door open',
      act: () => {
        audio.clunk(use.worldPos)
        audio.noise(use.worldPos, .2, 1.6, 700, .7, 'bandpass', .6, .4)
        say(
          ['INNER DOOR INTERLOCKED. OUTER DOOR: OPEN. IT HAS BEEN OPEN FOR 71 YEARS.',
            'Through the port: the ladder, the rail, one glove still clipped to it.',
            'The handle turns a quarter and stops. Good.'][numberOf('handle', use.room.room.seed) % 3],
          7
        )
      }
    }
  }
  if (use.type === 'relay') return game.grid.board(use)
  if (use.type === 'grid') return game.grid.use(use)
  if (use.type === 'tram') {
    return game.trams.busy
      ? { label: 'Close your eyes', sub: 'Until the next stop', act: () => game.trams.hurry() }
      : { label: 'Tram', sub: save.ship.power < 6 ? 'No power' : 'Choose a stop', act: () => tram(game) }
  }
  if (use.type === 'sump') return sump(game, use)
  if (use.type === 'shower') return game.showers.target(use)
  if (use.type === 'towel') return game.showers.towel(use)
  if (use.type === 'washer') return game.laundry.target(use)
  if (use.type === 'spring') return game.fountains.target(use)
  if (use.type === 'replicator') return game.replicators.target(use)
  if (use.type === 'dome') return game.sky.target(use)
  if (use.type === 'recycler') return game.recycle.target(use)
  if (use.type === 'mic') return game.speak.target(use)
  if (use.type === 'rods') return game.fishing.tub(use)
  if (use.type === 'pond') {
    return { label: 'The pond', act: () => say('Something pale turns over, far down, and is gone.', 5) }
  }
  if (use.type === 'post') return game.post.target(use)
  if (use.type === 'booth' || use.type === 'tray') return game.booth.target(use)
  if (use.type === 'billiards') return game.parlour.target(use)
  if (use.type === 'reel') return game.cinema.target(use)
  if (use.type === 'wick') return game.wicks.target(use)
  if (use.type === 'piano') return { label: 'Play a few bars', act: () => game.parlour.play(use.worldPos) }
  if (use.type === 'organ') {
    return {
      label: 'Tread, and play',
      act: () => {
        if (game.elapsed < (game.organT || 0)) return
        game.organT = game.elapsed + 17
        game.audio.organ(use.worldPos)
        save.felt.organ = (save.felt.organ || 0) + 1
        say(
          ['It takes a while to fill. Then it sings, a little flat, one key always lower than the rest.',
            'You know four chords. In here they are enough.',
            'When you take your feet away it goes on for a breath by itself.'][(save.felt.organ - 1) % 3],
          8
        )
      }
    }
  }
  if (use.type === 'crane') return game.cranes.target(use)
  if (use.type === 'scope') return { label: 'Look through it', act: () => peer(game, use) }
  if (use.type === 'seat') return { label: 'Sit down', act: () => sitDown(game, use) }
  if (use.type === 'search' || use.type === 'look') {
    const offer = game.deeds.offer(use)
    if (offer) return offer
  }
  if (use.type === 'look') {
    return { label: use.label, act: () => {
      game.deeds.seen(use)
      const roll = 'look_' + use.what
      const look = LOOKS[use.what] || ['']
      const log = save.felt[roll] = (save.felt[roll] || 0) + 1
      let text = look[(log - 1) % look.length]
      if (use.what === 'globe') game.parts.nudge(use.worldPos)
      if (use.what === 'valve') {
        audio.creak(use.worldPos)
        const pos = [use.worldPos[0], use.worldPos[1] - 9, use.worldPos[2] + 4]
        after(() => audio.knock(pos, 3), 2600)
      } else if (use.what === 'clock' || use.what === 'clocks') audio.tick(use.worldPos, .2)
      if (use.what === 'model') {
        const room = use.room.room
        const along = (room.cx + room.width / 2) / SHIP.cellsLong
        const up = (room.cy + .5) / DECKS
        text = `The red light is ${
          along < .2
            ? 'near the stern'
            : along < .42
            ? 'aft of the middle'
            : along < .58
            ? 'close to the middle'
            : along < .8
            ? 'forward of the middle'
            : 'near the bow'
        }, on the ${(room.cz + room.depth / 2) / SHIP.cellsWide > .5 ? 'starboard' : 'port'} side, ${
          up < .2
            ? 'down by the keel'
            : up < .42
            ? 'below the middle deck'
            : up < .58
            ? 'halfway up'
            : up < .8
            ? 'above the middle deck'
            : 'up under the back of the ship'
        }.\n` + (log > 1 ? 'You check. It has moved with you.' : 'That is you.')
      }
      say(text, 9)
    } }
  }
  if (use.type === 'radio') {
    return {
      label: use.juke ? 'Jukebox' : 'Radio',
      sub: game.elapsed < game.radioT ? 'Playing' : '',
      act: () => {
        if (game.elapsed < game.radioT) return say('You let it play.')
        game.radioT = game.elapsed + 21
        audio.clunk(use.worldPos)
        audio.radio(use.worldPos)
        save.rest = percent(save.rest + 4)
        say(
          ['The needle finds something by itself. A slow tune, with a lot of sea in it.',
            'The same tune. There is no station that could be sending it.'][Math.min(1, save.felt.radio | 0)],
          7
        )
        save.felt.radio = 1
      }
    }
  }
  if (use.type === 'phone') {
    return { label: 'Pick up the red one', act: () => {
      const phone = save.felt.phone = (save.felt.phone || 0) + 1
      audio.clunk(use.worldPos)
      if (phone % CALLS.length === 1) {
        audio.tone(null, .05, 3, 425, 425, 'sine', .1)
      } else {
        audio.noise(null, .03, 3, 1800, .7, 'bandpass', .1, .4)
      }
      if (phone > 1) save.hints++
      game.ringT = 0
      say(CALLS[(phone - 1) % CALLS.length], 9)
    } }
  }
  if (use.type === 'lift') {
    return { label: 'Lift', sub: game.liftRide ? 'Moving' : save.ship.power < 6 ? 'No power' : 'Choose a deck',
      act: () => liftMenu(game, use) }
  }
  if (use.type === 'den') {
    const den = save.dens[use.room.id]
    return den?.left
      ? { label: 'The can you left', act: () => say('It stands beside the candle. You leave it there.') }
      : {
        label: 'Leave some food',
        sub: save.inventory.can > 0 ? 'One can, beside the candle' : 'You have no can to spare',
        act: () => {
          if (!(save.inventory.can > 0)) return say('Supper for one, and nothing you can add to it.')
          save.inventory.can--
          const den = save.dens[use.room.id] ||= { hour: save.hours, visits: 0 }
          den.left = 1
          audio.pick()
          say('You put a can beside the candle, label out.', 6)
        }
      }
  }
  if (use.type === 'mypod') {
    return {
      label: 'Your pod',
      sub: 'The plate is still lit',
      act: () => {
        audio.beep(520)
        const pod = save.felt.pod = (save.felt.pod || 0) + 1
        say(
          [
            'ALL CREW: RELEASED, YEAR 63.\nTHIS POD: 118 YEARS OVERDUE. RELEASED TODAY. REASON:\nThe line after that is empty.',
            'A fault would have a fault code. There is no fault code.',
            'It is still a little warm.'
          ][(pod - 1) % 3],
          10
        )
      }
    }
  }
  if (use.type === 'pod' && use.room.room.start) {
    return { label: 'Read the pod plate', act: () => {
      const dice = diceFor('read here', use.room.room.seed, use.number)
      audio.beep(520)
      say(
        `${
          person(dice).toUpperCase()
        }. RELEASED YEAR 63.\nThe lining has been gone so long that the clips have rusted.`,
        7
      )
    } }
  }
  if (use.type === 'cards') {
    return { label: 'Read a card', act: () => {
      const dice = diceFor('read more', use.room.room.seed, use.number, use.read = (use.read || 0) + 1)
      const y = dice.whole(9, 62)
      const age = dice.weighted({ 91: 3, 84: 5, 77: 5, 69: 3, 58: 2, 43: 1 }) - dice.whole(0, 6)
      audio.noise(null, .1, .16, 2300, 1.2, 'bandpass', .3)
      say(
        `${person(dice).toUpperCase()}, ${age}. YEAR ${y}.\n` +
          dice.pick(['THE FAMILY HAS SAID GOODBYE. FOR THE GARDEN.', 'FOR THE GARDEN, BESIDE THE WIFE.',
            'FOR THE GARDEN. NO FLOWERS, PLEASE. BREAD.', 'RING RETURNED TO THE DAUGHTER.',
            'GLASSES TO STAY WITH HER. SHE ASKED.', 'WAITING FOR A BROTHER FROM THE OTHER END OF THE SHIP.',
            'THE CHOIR COMES ON THURSDAY.', 'TO BE BURIED IN THE BLUE COAT.']),
        7
      )
    } }
  }
  if (use.type === 'pod') {
    return { label: 'Read the pod plate', act: () => {
      const dice = diceFor('read here', use.room.room.seed, use.number)
      const roll = dice.random()
      audio.beep(520)
      say(
        `${person(dice).toUpperCase()}. ADMITTED YEAR ${dice.whole(39, 62)}.\n` + (roll < .55
          ? 'NO SIGNAL.'
          : roll < .85
          ? 'SUSPENDED. VITALS FAINT.'
          : 'RELEASED. YEAR ILLEGIBLE. THE LINING IS STILL WARM.'),
        8
      )
      if (roll >= .85) save.hints++
    } }
  }
  if (use.type === 'terminal' && use.dark && !use.off) {
    return { label: 'Switch it on', sub: save.ship.power < 5 ? 'No power' : 'The screen is black', act: () =>
      game.boots.start(use) }
  }
  if (use.type === 'terminal' && use.shot) {
    return { label: 'A broken screen', act: () =>
      say(
        ['There is a hole where the words were.', 'You press a key. Something inside it ticks, once, and stops.',
          'Whatever it wanted to tell somebody, it has stopped.'][use.sid % 3],
        5
      ) }
  }
  if (use.type === 'terminal') {
    return use.off
      ? { label: 'A dark screen', act: () =>
        say(
          ['It is as dark as a window. You wave. Somebody waves back.',
            'No power. The glass is clean, as if somebody still dusts it.',
            'You press a key out of politeness.'][use.sid % 3],
          5
        ) }
      : { label: save.ship.power < 5 ? 'Dead terminal' : 'Use terminal', act: () => terminal(game, use) }
  }
}

export function bot(game, robot) {
  const save = game.save
  const gift = robot.gift && !(save.botDay === Math.floor(save.hours / 12))
  if (robot.kind === 'sweep') {
    return {
      label: 'Collector',
      sub: robot.cargo ? 'It has what it came for' : 'It is looking for something on the floor',
      act: () => {
        game.audio.chirp(robot.pos)
        game.ui.say(
          robot.cargo
            ? 'It holds the scoop level, very carefully, and waits for you to move.'
            : luck.pick(['SMALL MATTERS, PROMPTLY.',
              'It looks under your boots, first the left one and then the right.',
              'The scoop is clean. It has been cleaned a great many times.']),
          6
        )
      }
    }
  }
  if (robot.kind !== 'scrub') {
    return { label: robot.kind === 'water' ? 'Gardener' : 'Welder', sub: robot.kind === 'water'
      ? robot.state === 'pour' ? 'Watering' : 'On its way to somebody thirsty'
      : 'It has been at this wall for a long time', act: () => {
        game.audio.chirp(robot.pos)
        game.ui.say(BOTSAY[robot.kind][luck.random() * 5 | 0], 6)
      } }
  }
  return { label: 'Caretaker', sub: gift ? 'Something rattles in its tray' : 'Still on its rounds', act: () => {
    game.audio.chirp(robot.pos)
    if (gift) {
      robot.gift = 0
      save.botDay = Math.floor(save.hours / 12)
      const kind = luck.pick(['fuse', 'fuse', 'gasket', 'filter', 'coil'])
      give(game, kind)
      return game.ui.say(`It opens its tray. ${ITEMS[kind].name}, polished. It has been saving it for someone.`, 7)
    }
    game.ui.say(
      luck.pick(['MIND THE WET FLOOR.', 'GOOD MORNING. IT HAS BEEN 31,204 DAYS SINCE THE LAST COMPLAINT.',
        'It waits, politely, for you to lift your feet.', 'PLEASE REPORT SPILLS. The word SPILLS takes it a long time.',
        'It turns its lamp towards you, then away, the way you would for a sleeper.']),
      6
    )
  } }
}
