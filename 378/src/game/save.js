// The saved game: where it is kept, what a new life begins with, and what is remembered from one life to the next.
// It needs nothing else of the game, so everything in the game may import it.
import { SEED, HOME, seedOf } from '../ship/core.js'
import { starts } from '../ship/plan.js'
import { luckOf } from '../lib/chance.js'

const luck = luckOf('start')

// one save per ship
export const saveKey = () => 'erebos.save.1' + (SEED === seedOf(HOME) ? '' : '.' + (SEED >>> 0).toString(36))

const SAVE = 27 // goes up when an old save no longer fits

export const fresh = (start = nextStart()) => ({
  version: SAVE,
  start,
  played: 0,
  asleep: 1,
  safe: 0,
  mended: {},
  felt: {},
  plans: {},
  cleared: {},
  crates: {},
  tide: {},
  dens: {},
  rounds: {},
  gun: null,
  pos: null,
  yaw: 0,
  food: 68,
  water: 60,
  warmth: 72,
  rest: 80,
  health: 100,
  lamp: 100,
  ship: { power: 58, air: 66, water: 52, heat: 49 },
  inventory: { battery: 1, can: 1 },
  notes: [],
  doors: {},
  taken: {},
  hours: 7,
  seen: 0,
  dist: 0,
  bed: null,
  hints: 0,
  sent: 0
})

// the game is in development: an older save starts over, also when somebody added a field to fresh() and forgot to
// raise SAVE. fresh(0): this is asked before the ship is planned, and where to begin depends on the plan
export const loadSave = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey()))
    return saved?.version === SAVE && Object.keys(fresh(0)).every(name => name in saved) ? saved : null
  } catch {
    return null
  }
}

// The lives before this one lie outside the save, which is gone when he dies
const livesKey = () => saveKey() + '.lives'

export const lives = () => {
  try {
    return { count: 0, best: 0, ...JSON.parse(localStorage.getItem(livesKey())) }
  } catch {
    return { count: 0, best: 0 }
  }
}

export const keepLives = lives => {
  try {
    localStorage.setItem(livesKey(), JSON.stringify(lives))
  } catch {}
}

// the very first life begins where it always has
export const nextStart = () => {
  const { last } = lives()
  const choices = starts().map((_, i) => i).filter(i => i !== last)
  return last === undefined ? 0 : luck.pick(choices)
}

export const hours = seconds => (Math.floor(seconds / 360) / 10).toFixed(1) + 'h' // of play, with one decimal
