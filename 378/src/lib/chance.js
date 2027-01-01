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
  let hash = 0x811C9DC5
  for (const letter of word) hash = Math.imul(hash ^ letter.codePointAt(0), 0x01000193)
  return hash | 0
}

function stir(hash, v) {
  hash = Math.imul(hash ^ v, 0x9E3779B1)
  hash ^= hash >>> 15
  hash = Math.imul(hash, 0x85EBCA77)
  return hash ^ hash >>> 13
}

const known = new Map()

const word = what => {
  let hash = known.get(what)
  if (hash === undefined) known.set(what, hash = seedOf(what))
  return hash
}

// for a ship that is only being planned
export function numberFrom(seed, what, ...where) {
  let hash = stir(seed | 0, word(what))
  for (const v of where) hash = stir(hash, typeof v === 'string' ? seedOf(v) : v | 0)
  hash = Math.imul(hash, 0xC2B2AE3D)
  return (hash ^ hash >>> 16) >>> 0
}

export const numberOf = (...purpose) => numberFrom(ship, ...purpose)
export const chanceOf = (...purpose) => numberOf(...purpose) / 4294967296
export const diceFor = (...purpose) => new Dice(numberOf(...purpose))

export class Dice {
  constructor(seed) {
    this.seed = seed >>> 0
  }

  random() { // from 0 to just under 1 (mulberry32)
    let mixed = (this.seed = (this.seed + 0x6D2B79F5) | 0)
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }

  between(from, to) {
    return from + (to - from) * this.random()
  }
  whole(from, to) {
    return Math.floor(this.between(from, to + 1))
  } // a whole number, both ends included
  swing() {
    return this.random() * 2 - 1
  } // either way, from -1 to just under 1
  chance(odds) {
    return this.random() < odds
  }
  pick(list) {
    return list[Math.floor(this.random() * list.length)]
  }

  // { oak: 3, pine: 1 }: oak three times out of four
  weighted(weights) {
    let sum = 0
    for (const key in weights) sum += weights[key]
    let x = this.random() * sum
    for (const key in weights) {
      if ((x -= weights[key]) <= 0) return key
    }
    return Object.keys(weights)[0]
  }

  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }

  // new dice, for somebody who goes a way of his own
  split() {
    return new Dice(this.random() * 4294967296)
  }

  // for whatever throws less often on a phone: afterwards the dice stand the same, however often they were thrown
  apart(throwDice) {
    const seed = this.random() * 4294967296 >>> 0
    throwDice()
    this.seed = seed
  }
}

// While playing the dice go on from throw to throw. Every kind of thing has its own, so a sound more or less never
// sends a rat somewhere else:
//   const luck = luckOf('rats')        at the top of a file; or luckOf('robots', room.seed) for what belongs to one
//     room, whichever room comes first
//   a.luck = luck.split()              a creature decides with dice of its own, however many others there are
let play = 0
const all = new Map()
const start = entry => {
  entry.dice.seed = numberFrom(play, entry.what, ...entry.where)
}

// which journey, and from where on. The same number and the same steps: the same journey
export const seedPlay = seed => {
  play = seed
  for (const entry of all.values()) start(entry)
}

export function luckOf(what, ...where) {
  const key = [what, ...where].join()
  let entry = all.get(key)
  if (!entry) {
    all.set(key, entry = { what, where, dice: new Dice(0) })
    start(entry)
  }
  return entry.dice
}
