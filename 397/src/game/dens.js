// Sleep, and the hideouts: somebody uses them while he is away, and answers what he leaves there.
import { luckOf, numberOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'
import { percent } from '../lib/numbers.js'
import { Mesh } from '../lib/things.js'
import { shapeOf } from './itemshapes.js'
import { dream } from './dreams.js'

const luck = luckOf('game')

// Somebody uses the hideouts while you are away. Leave food and it is answered.
export function denLater(game, room) {
  const save = game.save
  const den = save.dens[room.id]
  const use = room.uses.find(use => use.type === 'den')
  if (!den || !use) return
  if (!den.ready && save.hours - den.hour > 5) {
    den.ready = 1
    den.visits++
    den.gift = den.left
      ? ['fuse', 'meds', 'coil', 'filter', 'rounds', 'battery'][numberOf('vending', room.room.seed, den.visits) % 6]
      : null
    den.was = den.left
    den.left = 0
  }
  if (den.gift) {
    const key = room.id + ':g' + den.visits
    if (!save.taken[key] && !room.items.some(item => item.key === key)) {
      room.items.push({ kind: den.gift, key, room, worldPos: [use.worldPos[0], use.worldPos[1] - .065, use.worldPos[2]],
        seed: den.visits })
    }
  }
}

export function denEnter(game, id) {
  const save = game.save
  const den = save.dens[id]
  if (!den) {
    save.dens[id] = { hour: save.hours, visits: 0 }
    return
  }
  if (!den.ready) return
  den.ready = 0
  save.hints++
  game.ui.say(
    den.was
      ? 'The can is gone, licked clean and stacked with the others. Something has been put in its place.'
      : ['The bedding has been folded since you were here.', 'There is one drawing more than last time.',
        'The candle is new. It is already lit.',
        'Everything is where it was, except that the crate now stands an arm’s length closer to the door.'][
          (den.visits - 1) % 4
        ],
    9
  )
}

export function sleep(game, u) {
  game.tally('slept')
  game.paused = true
  game.fadeTo = 1
  const save = game.save
  const nearRoom = u.room.room
  const cabin = nearRoom.type === 'quarters' && !u.room.nest && !u.room.wet
  let own = ''
  if (cabin && save.home?.id === nearRoom.id) {
    save.home.nights++
    own = ' '
  } else if (cabin) {
    save.stay = save.stay?.id === nearRoom.id
      ? { id: nearRoom.id, nights: save.stay.nights + 1 }
      : { id: nearRoom.id, nights: 1 }
    if (save.stay.nights > 1) {
      own = save.home
        ? 'You carry your things over from the old cabin before you lie down. It takes one trip.\nThis is where you live now.'
        : 'Before you lie down you sweep the floor, wipe the lamps and hang up what you have found.\nThis is where you live now.'
      const old = save.home?.id
      save.home = { id: nearRoom.id, nights: 1 }
      const room = old && game.world.rooms.get(old)
      if (room) room.stale = true
      save.stay = null
    } else {
      own = save.home
        ? ''
        : 'You slept well here. One more night in this cabin and it would start to feel like yours.'
    }
  }
  game.world.homely()
  after(() => {
    save.rest = 100
    save.hours += 6.5
    save.food = percent(save.food - 13)
    save.water = percent(save.water - 15)
    save.health = percent(save.health + (save.home?.id === nearRoom.id ? 45 : 25))
    for (const key in save.ship) save.ship[key] = percent(save.ship[key] - 6)
    save.warmth = percent(save.warmth + (save.ship.heat > 20 ? 25 : -10))
    save.lamp = percent(save.lamp + 40)
    for (const room of game.world.rooms.values()) {
      if (room.room.den) {
        const itemCount = room.items.length
        denLater(game, room)
        if (room.items.length > itemCount) {
          const item = room.items.pop()
          room.items.push(item)
          const mesh = new Mesh(shapeOf(game, item.kind, item.seed), game.renderer.surface)
          mesh.position.set(item.worldPos[0] - game.renderer.origin[0], item.worldPos[1],
            item.worldPos[2] - game.renderer.origin[2])
          game.renderer.scene.add(mesh)
          game.items.set(item, mesh)
        }
      }
    }
    save.bed = [...game.player.pos]
    game.store()
    game.fadeTo = 0
    game.paused = false
    const height = luck.random()
    const paw = game.cats.slept(u)
    if (paw && own.length < 2) return game.ui.say(paw, 9)
    if (save.dark?.[nearRoom.id] && u.room.fix && height < .25 && own.length < 2) {
      save.hints++
      game.parts.light(u.room, true)
      return game.ui.say('You wake, and the light is on. You turned it off before you lay down.', 8)
    }
    const seen = own.length < 2 && height > .35 && height < .8 && dream(save)
    if (seen) return game.ui.say(seen, 9)
    if (own.length > 1) {
      game.ui.say(own, 9)
    } else if (own && height > .45) {
      game.ui.say(
        luck.pick(['You wake, and for a moment you do not wonder where you are.',
          'The lamps are on. You left them on for yourself.', 'The plant has a new leaf. You tell it well done.',
          'You lie still a while and look at the things on the shelf.',
          'You know the sounds of this room now. That one is the pipe. That one is only the pipe.']),
        7
      )
    } else if (save.hours > 20 && height < .3) {
      save.hints++
      game.ui.say(
        luck.pick(['You wake. Someone has pulled a blanket over you.',
          'You wake. The door is closed. You are almost sure you left it open.',
          'You dreamed of footsteps. When you open your eyes they go on for three more steps.',
          'There is a smell of soup. It fades before you are properly awake.']),
        8
      )
      if (height < .1) game.audio.walk([game.player.pos[0] + 9, game.player.pos[1], game.player.pos[2] + 4], 3)
    } else {
      game.ui.say(`Day ${1 + Math.floor(save.hours / 24)}. The ship is still here.`)
    }
  }, 2200)
}
