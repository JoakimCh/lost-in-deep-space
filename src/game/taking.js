// Things that lie about: where they are, picking one up, putting one down, eating and wearing them.
import { luckOf, chanceOf, numberOf } from '../lib/chance.js'
import { denLater } from './dens.js'
import { Mesh } from '../lib/things.js'
import { shapeOf } from './itemshapes.js'
import { after } from '../lib/clock.js'
import { KINDS, SEEDS } from './grow.js'
import { PAGE, page } from './lives.js'
import { note } from './lore.js'
import { GUNS } from './arms.js'
import { ITEMS } from './items.js'
import { TAPES, Tape } from './tapes.js'
import { percent } from '../lib/numbers.js'
import { water } from './living.js'

const luck = luckOf('game')

export function placeItems(game, room, only) {
  if (room.room.den && !only) denLater(game, room)
  for (const item of only || room.items) {
    game.world.soon(room, () => {
      if (game.save.taken[item.key] || game.items.has(item) || !room.items.includes(item)) return
      const origin = game.renderer.origin
      const mesh = item.kind === 'bobble'
        ? game.record.place(item)
        : new Mesh(shapeOf(game, item.kind, item.seed), game.renderer.surface)
      if (!mesh) return
      mesh.position.set(item.worldPos[0] - origin[0], item.worldPos[1], item.worldPos[2] - origin[2])
      mesh.rotation.y = item.lay?.y ?? item.seed % 6
      if (item.lay?.z) mesh.scale.setScalar(item.lay.z)
      game.renderer.scene.add(mesh)
      game.items.set(item, mesh)
    })
  }
}

// two in three can be brought round with the crowbar
export function deadTap(game, u) {
  const chance = chanceOf('found', u.room.room.seed, Math.round(u.pos[0] * 9), Math.round(u.pos[2] * 9))
  return chance < .34 && !(chance < .2 && (game.save.thump?.[u.room.id + ':' + u.number] || 0) > 1 + chance * 20)
}

export function dropNew(game, room, kind, pos, number) {
  const item = { kind, number, pos: pos.map((v, i) => v - room.origin[i]), worldPos: [...pos],
    seed: numberOf('dropped', number) % 1e6, room, key: room.id + ':' + number }
  if (game.save.taken[item.key]) return
  room.items.push(item)
  const mesh = new Mesh(shapeOf(game, kind), game.renderer.surface)
  mesh.position.set(pos[0] - game.renderer.origin[0], pos[1], pos[2] - game.renderer.origin[2])
  mesh.rotation.y = item.seed % 6
  game.renderer.scene.add(mesh)
  game.items.set(item, mesh)
}

export function dropMesh(game, item) {
  const mesh = game.items.get(item)
  if (mesh) {
    game.renderer.scene.remove(mesh)
    game.items.delete(item)
    game.record.gone(item)
  }
}

export function give(game, kind, count = 1) {
  if (kind === 'rounds') {
    const seed = luck.random() * 1e6 | 0
    kind = game.arms.kind(seed)
    count = game.arms.some(kind, seed)
    kind = 'r_' + kind
  }
  if (kind.startsWith('r_')) after(() => game.arms.hud(), 0)
  if (!game.pack.fits(game.pack.one(kind) * count) && game.pack.spill(kind, count)) return
  game.save.inventory[kind] = (game.save.inventory[kind] || 0) + count
  if (!game.save.felt.heavy) game.pack.told()
}

// How a weapon is used, told once: with the first crowbar, and with the first gun
export function how(game, gun) {
  const bar = gun === 'crowbar'
  if (game.ui.touch) {
    return bar
      ? 'Tap the weapon button to take it out or put it away. Keep one finger on the right side to look, and tap with a second finger to swing.'
      : 'Tap the weapon button to draw it or change weapon, hold it to aim. Keep one finger on the right side to look, and press with a second finger to shoot. It loads by itself.'
  }
  return bar ? 'Q takes it out, click to swing.' : 'Q draws it, click to shoot, right click to aim, R to load.'
}

export function take(game, item) {
  const save = game.save
  if (item.kind === 'bobble') {
    game.record.take(item)
    save.taken[item.key] = 1
    dropMesh(game, item)
    game.audio.pick()
    return
  }
  if (item.kind === 'mug') {
    game.audio.pick()
    save.hints++
    return game.ui.say('The mug is still warm.', 7)
  }
  if (item.kind === 'crowbar' && save.rounds.crowbar) {
    return game.ui.say('You already carry one. You leave it for the next one.')
  }
  if (game.pack.take(item)) return
  save.taken[item.key] = 1
  dropMesh(game, item)
  game.audio.pick()
  if (item.kind === 'crowbar') {
    game.arms.gain('crowbar')
    return game.ui.say(
      `A crowbar. The red paint is worn off where somebody held it. It opens what is stuck, and breaks what is not.\n${
        how(game, 'crowbar')
      }`,
      13
    )
  }
  if (item.kind === 'drum') {
    give(game, 'drum')
    game.arms.hud()
    return game.ui.say(
      `A drum, wound up like a clock, fifty rounds in it. It is good for one time.\n${
        save.rounds.mp7 === undefined
          ? 'It fits a submachine gun. You will have to find that yourself.'
          : 'It goes into the submachine gun the next time you load.'
      }`,
      9
    )
  }
  if (item.kind === 'tracker') return game.tracker.found()
  if (item.kind === 'seeds') {
    const kind = KINDS[item.seed % KINDS.length]
    const first = !save.seeds
    ;(save.seeds ||= {})[kind] = (save.seeds[kind] || 0) + 2
    return game.ui.say(
      `A paper packet. ${SEEDS[kind].name}. Something still rattles in it.${
        first ? '\nIt would need a box of earth, some water and a lamp. The garden rooms have all three.' : ''
      }`,
      first ? 9 : 5
    )
  }
  if (item.kind === 'tape') return gotTape(game, item)
  if (item.kind === 'note') {
    const diary = item.seed >= PAGE && page(save, { id: item.key }, item.seed - PAGE)
    if (diary) {
      const { end, ...log } = diary
      save.notes.push(log)
      return game.ui.say(`“${log.text}”\n${log.who}, ${log.job}, year ${log.year}\n${end}`, 16)
    }
    const { number, ...log } = note(item.seed, save.read ||= [], item.room?.room.type)
    save.read.push(number)
    save.notes.push(log)
    return game.ui.say(`“${log.text}”\n${log.who}, year ${log.year}`, 13)
  }
  if (GUNS[item.kind]) {
    const first = !game.arms.owned().some(roll => !GUNS[roll].melee)
    const isNew = game.arms.gain(item.kind, item.seed)
    return game.ui.say(
      isNew
        ? `${GUNS[item.kind].name}. ${
          item.kind === 'colt' ? 'It has been oiled. Recently.' : 'Heavier than you remember.'
        } Everything will hear it.${
          game.pack.swapped ? ` The ${GUNS[game.pack.swapped].name.toLowerCase()} stays here.` : ''
        }${first ? '\n' + how(game, item.kind) : ''}`
        : 'You already carry one. You take the magazine.',
      isNew && first ? 14 : 8
    )
  }
  if (item.kind === 'rounds') {
    const kind = game.arms.kind(item.seed)
    const log = game.arms.some(kind, item.seed)
    give(game, 'r_' + kind, log)
    return game.ui.say(
      `${log} rounds for the ${GUNS[kind].name.toLowerCase()}.${
        save.rounds[kind] === undefined
          ? ' You do not have one. A loading machine could make something else of them.'
          : ''
      }`
    )
  }
  give(game, item.kind)
  game.ui.say(`${ITEMS[item.kind].name}. ${ITEMS[item.kind].about}.`)
}

// tapes
export function gotTape(game, item) {
  const save = game.save
  const tapes = save.tapes ||= []
  const left = TAPES.map((tape, i) => i).filter(i => !tapes.includes(i))
  if (!left.length) {
    give(game, 'battery')
    return game.ui.say('A player with a tape you already know by heart. You keep the battery.')
  }
  const i = left[item.seed % left.length]
  tapes.push(i)
  game.ui.say(
    `${tapes.length === 1 ? 'A pocket player, and a tape still in it.' : 'A tape.'} “${
      TAPES[i].name
    }”.\nThe label says: ${TAPES[i].by}.${tapes.length === 1 ? ' You can play it from your bag.' : ''}`,
    9
  )
}

export function playTape(game, i) {
  const audio = game.audio
  audio.hold(false)
  const was = game.tape && !game.tape.dead ? game.tape.number : -1
  game.tape?.stop()
  game.tape = null
  audio.noise(null, .12, .03, 1700, 2)
  if (i !== was && audio.on) game.tape = new Tape(audio.context, audio.master, i)
}

export function consume(game, kind) {
  const save = game.save
  if (!save.inventory[kind] || game.booze.refuse(kind)) return
  if (kind === 'seds' || kind === 'vits') {
    save.inventory[kind]--
    game.audio.pick()
    return game.booze[kind]()
  }
  if (kind === 'clothes') {
    save.inventory.clothes--
    const was = save.soil
    save.soil = 0
    save.soak = 0
    save.warmth = percent(save.warmth + 8)
    game.tally('dressed')
    game.audio.noise(null, .12, .5, 1400, .6, 'bandpass', .1, .1)
    return game.ui.say(
      was
        ? 'You change. You leave the old ones where they fall, and walk away without looking back.'
        : 'Dry, and only a little too big. Somebody has sewn a name into the collar, and somebody else has sewn over it.',
      7
    )
  }
  game.body.ate(kind)
  game.body.cure(kind)
  if (kind === 'booze') game.body.drink()
  const [food, water, health] = ITEMS[kind].gives || [0, 0, 0]
  if (kind === 'battery') {
    save.lamp = 100
    game.audio.clunk(game.player.pos)
  } else {
    save.food = percent(save.food + food)
    save.water = percent(save.water + water)
    save.health = percent(save.health + health)
    if (kind === 'booze') {
      save.warmth = percent(save.warmth + 12)
    } else if (food + water > 0) game.tally(food >= water ? 'eaten' : 'drunk')
    if (kind === 'choc') save.rest = percent(save.rest + 4)
    if (kind === 'soup') {
      save.warmth = percent(save.warmth + 25)
      save.rest = percent(save.rest + 8)
    }
    game.audio.pick()
  }
  save.inventory[kind]--
}

export function catchRat(game, rat) {
  const ok = luck.chance(game.player.crouch ? .8 : .33)
  game.audio.squeak(rat.pos)
  if (ok) {
    game.fauna.rats.list = game.fauna.rats.list.filter(x => x !== rat)
    give(game, 'rat')
    game.ui.say(
      luck.pick(['You are quick. It is over at once.', 'Got it. Your hands have learned this.',
        'A thin one. It will do.'])
    )
  } else {
    rat.state = 'flee'
    rat.target = rat.home
    game.ui.say('Too fast.', 2)
  }
}
