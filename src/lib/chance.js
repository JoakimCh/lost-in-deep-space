// All chance in the game comes from here, and all of it from one number: the seed of the ship. Nothing else throws
// dice, Math.random least of all, so the same ship and the same steps give the same journey, on every machine.
//   diceFor('loot', room.seed)              dice of their own, for one purpose in one place. Throwing them moves nobody
//     else's
//   chanceOf('steam', room.seed, i) < .3    one throw from 0 to 1, always the same for that purpose and place
//   numberOf('reel', room.seed) % 5         the same as a whole number
// The name says what it is for. It is what tells two purposes in one room apart: use each for one thing.
let ship = 0
export const seedChance = seed => {
  ship = seed | 0
} // which ship. Once, before anything is made

// a word as a number
export const seedOf = word => {
  let h = 0x811C9DC5
  for (const c of word) h = Math.imul(h ^ c.codePointAt(0), 0x01000193)
  return h | 0
}

function stir(h, v) {
  h = Math.imul(h ^ v, 0x9E3779B1)
  h ^= h >>> 15
  h = Math.imul(h, 0x85EBCA77)
  return h ^ h >>> 13
}

const known = new Map()

const word = w => {
  let h = known.get(w)
  if (h === undefined) known.set(w, h = seedOf(w))
  return h
}

// for a ship that is only being planned
export function numberFrom(seed, what, ...where) {
  let h = stir(seed | 0, word(what))
  for (const v of where) h = stir(h, typeof v === 'string' ? seedOf(v) : v | 0)
  h = Math.imul(h, 0xC2B2AE3D)
  return (h ^ h >>> 16) >>> 0
}

export const numberOf = (...a) => numberFrom(ship, ...a)
export const chanceOf = (...a) => numberOf(...a) / 4294967296
export const diceFor = (...a) => new Dice(numberOf(...a))

export class Dice {
  constructor(seed) {
    this.s = seed >>> 0
  }

  f() { // from 0 to just under 1 (mulberry32)
    let t = (this.s = (this.s + 0x6D2B79F5) | 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  r(a, b) {
    return a + (b - a) * this.f()
  }
  i(a, b) {
    return Math.floor(this.r(a, b + 1))
  } // a whole number, both ends included
  chance(p) {
    return this.f() < p
  }
  pick(list) {
    return list[Math.floor(this.f() * list.length)]
  }

  // { oak: 3, pine: 1 }: oak three times out of four
  weighted(of) {
    let sum = 0
    for (const k in of) sum += of[k]
    let x = this.f() * sum
    for (const k in of) {
      if ((x -= of[k]) <= 0) return k
    }
    return Object.keys(of)[0]
  }

  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.f() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }

  // new dice, for somebody who goes a way of his own
  split() {
    return new Dice(this.f() * 4294967296)
  }

  // for whatever throws less often on a phone: afterwards the dice stand the same, however often they were thrown
  apart(f) {
    const s = this.f() * 4294967296 >>> 0
    f()
    this.s = s
  }
}

// While playing the dice go on from throw to throw. Every kind of thing has its own, so a sound more or less never
// sends a rat somewhere else:
//   const luck = luckOf('rats')        at the top of a file; or luckOf('robots', room.seed) for what belongs to one
//     room, whichever room comes first
//   a.luck = luck.split()              a creature decides with dice of its own, however many others there are
let play = 0
const all = new Map()
const start = q => {
  q.dice.s = numberFrom(play, q.what, ...q.where)
}

// which journey, and from where on. The same number and the same steps: the same journey
export const seedPlay = seed => {
  play = seed
  for (const q of all.values()) start(q)
}

export function luckOf(what, ...where) {
  const k = [what, ...where].join()
  let q = all.get(k)
  if (!q) {
    all.set(k, q = { what, where, dice: new Dice(0) })
    start(q)
  }
  return q.dice
}
