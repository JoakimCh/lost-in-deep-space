// What several steps of building a room need: colours, lists of rooms, small sums.
import { chanceOf } from '../../lib/chance.js'
import { those } from '../../rooms/index.js'
import { PIECES } from '../pieces.js'

export const LAMPCOL = { warm: [1, .72, .4], cold: [.75, .9, 1], green: [.5, 1, .6], red: [1, .2, .1],
  sodium: [1, .55, .18] }

// these need a whole wall behind them
export const HUNG = new Set(['wallbars', 'kit', 'wishes', 'dressings', 'coils', 'mugs', 'letters', 'warden', 'planner',
  'pegs', 'vests', 'frames', 'hobby', 'mirror', 'bones', ...Object.keys(PIECES).filter(normal => PIECES[normal].hung)])

export const holeSize = (kind, big) =>
  kind === 'open'
    ? [2.6, 2.9]
    : kind === 'pane'
    ? [2.5, 2.25]
    : kind === 'gate'
    ? [1.9, 2.4]
    : kind === 'vent'
    ? [.92, 1.16]
    : kind === 'duct'
    ? big ? [3.24, 3.04] : [1.4, 1.34]
    : kind === 'fan'
    ? big ? [3.1, 3.1] : [1.3, 1.3]
    : [1.3, 2.25]

// How much of the most a room could have it was given: where work needs light nearly always all of it, where people
// rest or things are stored often half, or a single lamp
export const WORK = those('light', 'work')

export const REST = those('light', 'rest')

export const lampShare = room => {
  const chance = chanceOf('window', room.seed)
  const [low, high] = WORK.has(room.type) ? [.75, .97] : REST.has(room.type) ? [.3, .75] : [.5, .85]
  return chance < low ? 1 : chance < high ? .6 : 0
}

// At the most one ceiling lamp for about 24 square metres, more floor each under a high ceiling, where the light
// spreads wider before it lands. Of the
// grids that come close, the one whose fields are nearest to square
export function lampGrid(list, across, height, share = 1) {
  const want = share * list * across / (24 * Math.max(.9, Math.min(1.6, height / 3.4)))
  let best = [1, 1]
  let distance = 1e9
  for (let count = 1; count < 9; count++) {
    for (let index = 1; index <= count; index++) {
      const error = Math.abs(Math.log(count * index / Math.max(1, want))) +
        (share < 1 ? .2 : .5) * Math.abs(Math.log(list / count / (across / index)))
      if (error < distance - 1e-6) {
        distance = error
        best = [count, index]
      }
    }
  }
  return best
}

// the ship's colour code: ribs of a corridor and door frames towards it wear the colour of the section, old and
// chipped, so quieter than the signs
export const codeTint = col => col.map(v => .1 + v * 1.35)

// Draws something with dice of its own: afterwards those of the room stand as they stood
export function ownDice({ site, geo }, dice, draw) {
  const was = [site.dice, geo.dice]
  site.dice = geo.dice = dice
  const drawn = draw()
  ;[site.dice, geo.dice] = was
  return drawn
}
