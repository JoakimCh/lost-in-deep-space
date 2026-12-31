// What he has done, in this life and in all of them, and the figures with the nodding heads. Kept beside the lives
// (death.js), outside the save, so it outlives him.
// lives(): sum {k: n} of the lives that are over, ways {cause: n}, heads {number: room it was found in}, marks {k: 1}
import { Mesh } from '../lib/things.js'
import { toGeometry } from '../render/shape.js'
import { start } from './insects.js'
import { folds } from './ui.js'
import { lives, keepLives, END, hours } from './death.js'
import { bobbleBody, bobbleHead, bobbleName, bobbleKinds, portrait, MOODS, NECK } from '../ship/bobble.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('record')
const HEADS = bobbleKinds * MOODS.length
const len = o => o ? Object.keys(o).length : 0

export const counts = s => ({
  ...s.tally,
  time: s.played || 0,
  rooms: s.seen || 0,
  km: (s.dist || 0) / 1000,
  notes: s.notes?.length || 0,
  walkers: Object.values(s.walk || {}).filter(v => v === 0).length,
  weavers: Object.keys(s.taken || {}).filter(k => k.endsWith(':w')).length,
  chalk: s.chalk?.length || 0,
  broken: Object.values(s.broken || {}).reduce((a, l) => a + (l?.length || 0), 0),
  plans: len(s.plans),
  post: s.post?.out?.length || 0,
  cat: s.cat?.n || 0,
  aims: Object.values(s.done || {}).reduce((a, b) => a + b, 0)
})

const both = (a, b) => {
  const o = { ...a }
  for (const k in b) o[k] = (o[k] || 0) + b[k]
  return o
}

export const closing = s => ({ sum: both(lives().sum, counts(s)) }) // added up when a life is over
const n0 = v => String(Math.round(v))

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

const MARKS = { // k: [title, how, when(all lives, this save, record)]
  botted: ['Uncalled for', 'Pee on a robot', n => n.botted > 0],
  dry: ['Just hands', 'Come out on the other side of withdrawal', n => n.dry > 0],
  sharp: ['Steady hand', 'Use a toilet without a drop beside it', n => n.sharp > 0],
  odds: ['Against all odds', 'The same, very drunk', n => n.odds > 0],
  ownpee: ['Drank my own pee', 'Some laboratories have a machine for it', n => n.recycled > 0],
  first: ['A roof over your head', 'Sleep in a bed', n => n.slept > 0],
  day: ['A whole day', 'Stay alive for 24 ship hours', (n, s) => s.hours > 31],
  hour: ['Settled in', 'Stay alive for three hours', (n, s) => s.played > 10800],
  ten: ['Old man of the ship', 'Stay alive for ten hours', (n, s) => s.played > 36000],
  rooms: ['Knows the way', 'See 100 rooms', n => n.rooms >= 100],
  rooms2: ['Knows a shortcut', 'See 1000 rooms', n => n.rooms >= 1000],
  marathon: ['Marathon', 'Walk 42 kilometres', n => n.km >= 42.2],
  bowl: ['Not proud', 'Drink from a toilet', n => n.toilet > 0],
  bowls: ['A regular', 'Drink from a toilet 25 times', n => n.toilet >= 25],
  stick: ['Land art', 'Put a stick in it', n => n.stick > 0],
  pants: ['It happens to everybody', 'Do not make it in time', n => n.accident > 0],
  fix: ['Handy', 'Fix ten things', n => n.fixed >= 10],
  fix2: ['Chief engineer', 'Fix 100 things', n => n.fixed >= 100],
  fish: ['Patience', 'Catch a fish', n => n.fish > 0],
  fish2: ['Something big', 'Catch one of over three kilos', (n, s) => s.big > 3000],
  green: ['Green fingers', 'Pick 25 fruits', n => n.picked >= 25],
  cat: ['Chosen', 'Be followed by a cat', (n, s) => s.cat?.n > 2],
  hide: ['Quiet as a coat', 'Hide ten times', n => n.hid >= 10],
  walker: ['It bleeds', 'Kill something that walks', n => n.walkers > 0],
  weaver: ['Too many legs', 'Kill a weaver', n => n.weavers > 0],
  ill: ['Constitution', 'Get over an illness', n => n.well > 0],
  booze: ['One too many', 'Drink until you fall over', (n, s) => s.felt?.blotto],
  read: ['Other people’s letters', 'Read 50 pages', n => n.notes >= 50],
  home: ['Home', 'Have a cabin of your own', (n, s) => s.home?.nights > 1],
  ways: ['Creative', 'Die in five different ways', (n, s, L) => len(L.ways) >= 5],
  ways2: ['Thorough', 'Die in ten different ways', (n, s, L) => len(L.ways) >= 10],
  out: ['Fresh air', 'Go outside', (n, s, L) => L.ways?.airlock],
  heads: ['A nodding acquaintance', 'Find 10 bobbleheads', (n, s, L) => len(L.heads) >= 10],
  heads2: ['Everybody agrees with you', 'Find all of them', (n, s, L) => len(L.heads) >= HEADS]
}

export class Record {
  constructor(game) {
    this.g = game
    this.T = 5
    this.on = new Map()
    this.geos = new Map()
    this.L = lives()
  }

  update(dt) { // what is new since he last looked at himself
    if ((this.T -= dt) > 0) return
    this.T = 3
    const g = this.g
    const s = g.save
    const L = this.L = lives()
    const n = both(L.sum, counts(s))
    if (s.safe) return
    for (const k in MARKS) {
      if (!L.marks?.[k] && MARKS[k][2](n, s, L)) {
        keepLives({ ...L, marks: { ...L.marks, [k]: 1 } })
        this.T = 6
        return g.ui.goal(MARKS[k][0], true)
      }
    }
  }

  // ---- figures. Which one it is is only decided when the room loads, so he never finds the same one twice
  place(it) {
    const L = this.L = lives()
    const H = L.heads || {}
    if (Object.values(H).includes(it.room.id)) return null
    const used = new Set([...this.on.values()].map(o => o.n))
    let n = it.s % HEADS
    let i = 0
    while ((H[n] || used.has(n)) && i++ < HEADS) n = (n + 37) % HEADS
    if (i > HEADS) return null
    if (!this.geos.has(n)) {
      this.geos.set(n, [bobbleBody, bobbleHead].map((f, j) => {
        const g = start(360 + j)
        f(g, n)
        return toGeometry(g.finish())
      }))
    }
    const [b, h] = this.geos.get(n)
    const m = new Mesh(b, this.g.R.mat)
    const head = new Mesh(h, this.g.R.mat)
    head.position.y = NECK
    m.add(head)
    m.rest = head.rest = it.w
    this.on.set(it, { n, head, a: [0, 0], v: [0, 0] })
    return m
  }

  gone(it) {
    this.on.delete(it)
  }

  look(dt) { // they nod when somebody walks past
    const g = this.g
    const P = g.pl.p
    for (const [it, o] of this.on) {
      const d = Math.hypot(P[0] - it.w[0], P[1] - it.w[1], P[2] - it.w[2])
      if (d > 7) continue
      if (g.pl.stepped || g.shake > .3) {
        const k = Math.max(0, 1 - d / 5) * (g.pl.crouch ? .3 : 1) * 1.5
        o.v[0] += k * (.7 + luck.f() * .6)
        o.v[1] += k * (luck.f() - .5)
      }
      const h = Math.min(.04, dt)
      for (const i of [0, 1]) {
        o.v[i] += (-o.a[i] * 210 - o.v[i] * 1.5) * h
        o.a[i] += o.v[i] * h
      }
      o.head.rotation.set(o.a[0], 0, o.a[1])
    }
  }

  target(it) {
    return { label: 'Take the bobblehead', sub: bobbleName(this.on.get(it)?.n || 0) }
  }

  take(it) {
    const o = this.on.get(it)
    if (!o) return
    const L = lives()
    const H = { ...L.heads, [o.n]: it.room.id }
    const n = len(H)
    keepLives({ ...L, heads: H })
    this.L = lives()
    this.gone(it)
    this.g.ui.say(
      `${bobbleName(o.n)}. ${
        n === 1
          ? 'Somebody made these, a whole crew of them. This one agrees with everything.'
          : ['It nods.', 'It nods, slowly, as if it had known all along.',
            'It shakes its head, then thinks better of it.', 'Its head will not stay still. Whose does.'][o.n % 4]
      }\n${n} of ${HEADS} found.`,
      7
    )
  }

  panel(ui, $, done) {
    const s = this.g.save
    const L = lives()
    const now = counts(s)
    const all = both(L.sum, now)
    const H = L.heads || {}
    const b = $('div', { className: 'rec' })
    const h = t => $('h3', {}, t)
    const W = L.ways || {}
    const M = Object.keys(MARKS)
    const got = M.filter(k => L.marks?.[k])
    b.append(h(`Bobbleheads  ${len(H)} / ${HEADS}`), $('p', {}, len(H)
      ? 'They stay found, whatever happens to you.'
      : 'Small figures with a head on a spring. People kept them on desks and shelves, and in drawers.'))
    const say = $('p', { ariaLive: 'polite' }, ' ')
    const grid = $('div', { className: 'heads' })
    for (let n = 0; n < HEADS; n++) {
      const e = $(H[n] ? 'button' : 'span', H[n]
        ? { title: bobbleName(n), ariaLabel: bobbleName(n), onclick: () => {
          say.textContent = bobbleName(n)
        } }
        : {})
      e.innerHTML = portrait(n, !!H[n])
      grid.append(e)
    }
    b.append(grid, say)
    b.append(h(`Done  ${got.length} / ${M.length}`),
      $('div', { className: 'marks' },
        ...[...got, ...M.filter(k => !L.marks?.[k])].map(k =>
          $('div', { className: L.marks?.[k] ? 'got' : '' }, $('b', {}, MARKS[k][0]), $('small', {}, MARKS[k][1]))
        )))
    const died = Object.values(W).reduce((a, b) => a + b, 0) || L.n || 0
    b.append(h('Counted'),
      $('table', {}, $('tr', {}, $('th', {}, ''), $('th', {}, 'This life'), $('th', {}, 'All lives')),
        ...ROWS.filter(r => all[r[0]] > 0).map(([k, t, f = n0]) =>
          $('tr', {}, $('td', {}, t), $('td', {}, f(now[k] || 0)), $('td', {}, f(all[k])))
        ), $('tr', {}, $('td', {}, 'Deaths'), $('td', {}, ''), $('td', {}, n0(died))),
        $('tr', {}, $('td', {}, 'Ways to die, found'), $('td', {}, ''),
          $('td', {}, `${len(W)} / ${Object.keys(END).length}`)), ...(L.best
          ? [
            $('tr', {}, $('td', {}, 'Longest life'), $('td', {}, ''),
              $('td', {}, hours(Math.max(L.best, s.played || 0))))
          ]
          : [])))
    ui.panel('Record', folds(b, ['Bobbleheads']), done)
  }
}
