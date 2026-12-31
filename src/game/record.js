// What he has done, in this life and in all of them, and the figures with the nodding heads. Kept beside the lives
// (death.js), outside the save, so it outlives him.
// lives(): sum {what: how often} of the lives that are over, ways {cause: how often}, heads {number: room it was found
// in}, marks {name: 1}
import { Mesh } from '../lib/things.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { folds } from './ui.js'
import { lives, keepLives, hours } from './save.js'
import { END } from './endings.js'
import { bobbleBody, bobbleHead, bobbleName, bobbleKinds, portrait, MOODS, NECK } from '../ship/bobble.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('record')
const HEADS = bobbleKinds * MOODS.length
const len = heads => heads ? Object.keys(heads).length : 0

export const counts = save => ({
  ...save.tally,
  time: save.played || 0,
  rooms: save.seen || 0,
  km: (save.dist || 0) / 1000,
  notes: save.notes?.length || 0,
  walkers: Object.values(save.walk || {}).filter(v => v === 0).length,
  weavers: Object.keys(save.taken || {}).filter(key => key.endsWith(':w')).length,
  chalk: save.chalk?.length || 0,
  broken: Object.values(save.broken || {}).reduce((sum, lines) => sum + (lines?.length || 0), 0),
  plans: len(save.plans),
  post: save.post?.out?.length || 0,
  cat: save.cat?.meals || 0,
  aims: Object.values(save.done || {}).reduce((sum, count) => sum + count, 0)
})

const both = (one, other) => {
  const sum = { ...one }
  for (const key in other) sum[key] = (sum[key] || 0) + other[key]
  return sum
}

export const closing = save => ({ sum: both(lives().sum, counts(save)) }) // added up when a life is over
const rounded = value => String(Math.round(value))

const ROWS = [
  ['time', 'Time alive', hours],
  ['km', 'Kilometres walked', v => v.toFixed(1)],
  ['rooms', 'Rooms seen'],
  ['notes', 'Pages read'],
  ['plans', 'Deck plans copied'],
  ['aims', 'Things on his mind, done'],
  ['slept', 'Nights slept'],
  ['faint', 'Fell asleep standing'],
  ['eaten', 'Meals'],
  ['drunk', 'Drinks of water'],
  ['picked', 'Fruit picked off the ship'],
  ['fish', 'Fish caught'],
  ['toilet', 'Drinks from a toilet'],
  ['booze', 'Bottles of spirits'],
  ['fits', 'Seizures'],
  ['botted', 'Robots peed on'],
  ['dry', 'Times he got sober the hard way'],
  ['pee', 'Pees'],
  ['sharp', 'Toilets hit without spilling'],
  ['recycled', 'Pees drunk again'],
  ['poo', 'Poops'],
  ['accident', 'Did not make it in time'],
  ['stick', 'Sticks put in things'],
  ['puke', 'Threw up'],
  ['well', 'Illnesses survived'],
  ['dressed', 'Changes of clothes'],
  ['washed', 'Showers'],
  ['laundry', 'Loads of laundry'],
  ['searched', 'Pockets and boxes searched'],
  ['coffee', 'Cups of coffee'],
  ['fixed', 'Machines and boards fixed'],
  ['pipes', 'Burst pipes shut off'],
  ['deadtap', 'Dispensers that gave nothing'],
  ['broken', 'Things broken'],
  ['chalk', 'Chalk marks'],
  ['post', 'Letters sent'],
  ['hid', 'Times hidden'],
  ['walkers', 'Walkers killed'],
  ['weavers', 'Weavers killed'],
  ['nests', 'Nest mothers killed'],
  ['cat', 'Meals for the cat'],
  ['lock', 'Airlocks armed']
]

const MARKS = { // name: [title, how, when(all lives, this save, record)]
  botted: ['Uncalled for', 'Pee on a robot', sum => sum.botted > 0],
  dry: ['Just hands', 'Come out on the other side of withdrawal', sum => sum.dry > 0],
  sharp: ['Steady hand', 'Use a toilet without a drop beside it', sum => sum.sharp > 0],
  odds: ['Against all odds', 'The same, very drunk', sum => sum.odds > 0],
  ownpee: ['Drank my own pee', 'Some laboratories have a machine for it', sum => sum.recycled > 0],
  first: ['A roof over your head', 'Sleep in a bed', sum => sum.slept > 0],
  day: ['A whole day', 'Stay alive for 24 ship hours', (number, state) => state.hours > 31],
  hour: ['Settled in', 'Stay alive for three hours', (number, state) => state.played > 10800],
  ten: ['Old man of the ship', 'Stay alive for ten hours', (number, state) => state.played > 36000],
  rooms: ['Knows the way', 'See 100 rooms', sum => sum.rooms >= 100],
  rooms2: ['Knows a shortcut', 'See 1000 rooms', sum => sum.rooms >= 1000],
  marathon: ['Marathon', 'Walk 42 kilometres', sum => sum.km >= 42.2],
  bowl: ['Not proud', 'Drink from a toilet', sum => sum.toilet > 0],
  bowls: ['A regular', 'Drink from a toilet 25 times', sum => sum.toilet >= 25],
  stick: ['Land art', 'Put a stick in it', sum => sum.stick > 0],
  pants: ['It happens to everybody', 'Do not make it in time', sum => sum.accident > 0],
  fix: ['Handy', 'Fix ten things', sum => sum.fixed >= 10],
  fix2: ['Chief engineer', 'Fix 100 things', sum => sum.fixed >= 100],
  fish: ['Patience', 'Catch a fish', sum => sum.fish > 0],
  fish2: ['Something big', 'Catch one of over three kilos', (number, state) => state.big > 3000],
  green: ['Green fingers', 'Pick 25 fruits', sum => sum.picked >= 25],
  cat: ['Chosen', 'Be followed by a cat', (number, state) => state.cat?.meals > 2],
  hide: ['Quiet as a coat', 'Hide ten times', sum => sum.hid >= 10],
  walker: ['It bleeds', 'Kill something that walks', sum => sum.walkers > 0],
  weaver: ['Too many legs', 'Kill a weaver', sum => sum.weavers > 0],
  ill: ['Constitution', 'Get over an illness', sum => sum.well > 0],
  booze: ['One too many', 'Drink until you fall over', (number, state) => state.felt?.blotto],
  read: ['Other people’s letters', 'Read 50 pages', sum => sum.notes >= 50],
  home: ['Home', 'Have a cabin of your own', (number, state) => state.home?.nights > 1],
  ways: ['Creative', 'Die in five different ways', (number, state, lives) => len(lives.ways) >= 5],
  ways2: ['Thorough', 'Die in ten different ways', (number, state, lives) => len(lives.ways) >= 10],
  out: ['Fresh air', 'Go outside', (number, state, lives) => lives.ways?.airlock],
  heads: ['A nodding acquaintance', 'Find 10 bobbleheads', (number, state, lives) => len(lives.heads) >= 10],
  heads2: ['Everybody agrees with you', 'Find all of them', (number, state, lives) => len(lives.heads) >= HEADS]
}

export class Record {
  constructor(game) {
    this.game = game
    this.checkWait = 5
    this.on = new Map()
    this.geos = new Map()
    this.lives = lives()
  }

  update(dt) { // what is new since he last looked at himself
    if ((this.checkWait -= dt) > 0) return
    this.checkWait = 3
    const game = this.game
    const save = game.save
    const record = this.lives = lives()
    const number = both(record.sum, counts(save))
    if (save.safe) return
    for (const key in MARKS) {
      if (!record.marks?.[key] && MARKS[key][2](number, save, record)) {
        keepLives({ ...record, marks: { ...record.marks, [key]: 1 } })
        this.checkWait = 6
        return game.ui.goal(MARKS[key][0], true)
      }
    }
  }

  // ---- figures. Which one it is is only decided when the room loads, so he never finds the same one twice
  place(it) {
    const record = this.lives = lives()
    const heads = record.heads || {}
    if (Object.values(heads).includes(it.room.id)) return null
    const used = new Set([...this.on.values()].map(sum => sum.number))
    let number = it.seed % HEADS
    let i = 0
    while ((heads[number] || used.has(number)) && i++ < HEADS) number = (number + 37) % HEADS
    if (i > HEADS) return null
    if (!this.geos.has(number)) {
      this.geos.set(number, [bobbleBody, bobbleHead].map((make, index) => {
        const game = start(360 + index)
        make(game, number)
        return toGeometry(game.finish())
      }))
    }
    const [body, innerHead] = this.geos.get(number)
    const mesh = new Mesh(body, this.game.renderer.surface)
    const head = new Mesh(innerHead, this.game.renderer.surface)
    head.position.y = NECK
    mesh.add(head)
    mesh.rest = head.rest = it.worldPos
    this.on.set(it, { number, head, angle: [0, 0], velocity: [0, 0] })
    return mesh
  }

  gone(it) {
    this.on.delete(it)
  }

  look(dt) { // they nod when somebody walks past
    const game = this.game
    const pos = game.player.pos
    for (const [it, shown] of this.on) {
      const distance = Math.hypot(pos[0] - it.worldPos[0], pos[1] - it.worldPos[1], pos[2] - it.worldPos[2])
      if (distance > 7) continue
      if (game.player.stepped || game.shake > .3) {
        const nearness = Math.max(0, 1 - distance / 5) * (game.player.crouch ? .3 : 1) * 1.5
        shown.velocity[0] += nearness * (.7 + luck.random() * .6)
        shown.velocity[1] += nearness * (luck.random() - .5)
      }
      const head = Math.min(.04, dt)
      for (const end of [0, 1]) {
        shown.velocity[end] += (-shown.angle[end] * 210 - shown.velocity[end] * 1.5) * head
        shown.angle[end] += shown.velocity[end] * head
      }
      shown.head.rotation.set(shown.angle[0], 0, shown.angle[1])
    }
  }

  target(it) {
    return { label: 'Take the bobblehead', sub: bobbleName(this.on.get(it)?.number || 0) }
  }

  take(it) {
    const shown = this.on.get(it)
    if (!shown) return
    const record = lives()
    const heads = { ...record.heads, [shown.number]: it.room.id }
    const number = len(heads)
    keepLives({ ...record, heads })
    this.lives = lives()
    this.gone(it)
    this.game.ui.say(
      `${bobbleName(shown.number)}. ${
        number === 1
          ? 'Somebody made these, a whole crew of them. This one agrees with everything.'
          : ['It nods.', 'It nods, slowly, as if it had known all along.',
            'It shakes its head, then thinks better of it.',
            'Its head will not stay still. Whose does.'][shown.number % 4]
      }\n${number} of ${HEADS} found.`,
      7
    )
  }

  panel(screen, $, done) {
    const save = this.game.save
    const record = lives()
    const now = counts(save)
    const all = both(record.sum, now)
    const heads = record.heads || {}
    const element = $('div', { className: 'rec' })
    const heading = label => $('h3', {}, label)
    const ways = record.ways || {}
    const keys = Object.keys(MARKS)
    const got = keys.filter(key => record.marks?.[key])
    element.append(heading(`Bobbleheads  ${len(heads)} / ${HEADS}`), $('p', {}, len(heads)
      ? 'They stay found, whatever happens to you.'
      : 'Small figures with a head on a spring. People kept them on desks and shelves, and in drawers.'))
    const say = $('p', { ariaLive: 'polite' }, ' ')
    const grid = $('div', { className: 'heads' })
    for (let count = 0; count < HEADS; count++) {
      const cell = $(heads[count] ? 'button' : 'span', heads[count]
        ? { title: bobbleName(count), ariaLabel: bobbleName(count), onclick: () => {
          say.textContent = bobbleName(count)
        } }
        : {})
      cell.innerHTML = portrait(count, !!heads[count])
      grid.append(cell)
    }
    element.append(grid, say)
    element.append(heading(`Done  ${got.length} / ${keys.length}`),
      $('div', { className: 'marks' },
        ...[...got, ...keys.filter(key => !record.marks?.[key])].map(kind =>
          $('div', { className: record.marks?.[kind] ? 'got' : '' }, $('b', {}, MARKS[kind][0]),
            $('small', {}, MARKS[kind][1]))
        )))
    const died = Object.values(ways).reduce((sum, count) => sum + count, 0) || record.count || 0
    element.append(heading('Counted'),
      $('table', {}, $('tr', {}, $('th', {}, ''), $('th', {}, 'This life'), $('th', {}, 'All lives')),
        ...ROWS.filter(row => all[row[0]] > 0).map(([key, label, make = rounded]) =>
          $('tr', {}, $('td', {}, label), $('td', {}, make(now[key] || 0)), $('td', {}, make(all[key])))
        ), $('tr', {}, $('td', {}, 'Deaths'), $('td', {}, ''), $('td', {}, rounded(died))),
        $('tr', {}, $('td', {}, 'Ways to die, found'), $('td', {}, ''),
          $('td', {}, `${len(ways)} / ${Object.keys(END).length}`)), ...(record.best
          ? [
            $('tr', {}, $('td', {}, 'Longest life'), $('td', {}, ''),
              $('td', {}, hours(Math.max(record.best, save.played || 0))))
          ]
          : [])))
    screen.panel('Record', folds(element, ['Bobbleheads']), done)
  }
}
