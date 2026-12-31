import { luckOf } from '../lib/chance.js'

const luck = luckOf('dreams')

// What he dreams. Put together from where he has been; each dream comes once. Weather, rooms, people without faces.
// Never a word about why he was left.
const D = [
  [s => s.felt.pool,
    'You dreamed that the water went on past the end of the pool, and that there was a beach there, with nobody on it but the lifeguard.'],
  [s => s.felt.look_aquarium, 'You dreamed that you were the one behind the glass. They were very patient with you.'],
  [s => s.felt.ball,
    'You dreamed of a red ball. You threw it, and you caught it, and it took you a long time to notice what was odd about that.'],
  [s => s.felt.tracks, 'You dreamed of small wet feet running down a corridor, and a voice calling: walk!'],
  [s => s.books?.length > 3, 'You dreamed of a shelf with one gap in it. You were the right width.'],
  [s => s.books?.length > 12, 'You dreamed in somebody else’s sentences. The spelling was better than yours.'],
  [s => s.felt.ran > 150, 'You dreamed that you ran, and that the ship ran beside you like a dog.'],
  [s => s.felt.bag > 11, 'You dreamed you were boxing with the dark. It was quite friendly about it.'],
  [s => s.felt.flush, 'You dreamed of a long queue outside a door. Everybody said good morning.'],
  [s => s.felt.tap, 'You dreamed of rain. When you put out your hand, it was exactly as you had been told.'],
  [s => s.felt.switch,
    'You dreamed of a hand on a light switch. You could not see whose. It waited until you had closed your eyes.'],
  [s => s.felt.flood, 'You dreamed that the lower decks were a lake, and that people rowed there on Sundays.'],
  [s => s.felt.nest || s.felt.den, 'You dreamed that the rats held a meeting about you. The mood was not bad.'],
  [s => s.chalk?.length,
    'You dreamed that you followed your own chalk marks all night, and that they were getting fresher.'],
  [s => s.home,
    'You dreamed of the room you were sleeping in. Everything was the same, except that the table was laid for two.'],
  [s => ['colt', 'beretta', 'mac', 'mp7'].some(k => s.mag?.[k] !== undefined),
    'You dreamed that you put the gun down somewhere, and could not remember where, and did not mind.'],
  [s => s.dist > 4000, 'You dreamed of a map that was as big as the ship. You had to walk on it to read it.'],
  [s => Object.keys(s.doors).length > 40,
    'You dreamed of a door you had not opened. Behind it was a door you had not opened.'],
  [s => s.hours > 30, 'You dreamed that somebody was combing your hair.'],
  [s => s.hours > 48, 'You dreamed of a kitchen, and a radio, and somebody humming half a tone below it.'],
  [() => true, 'You dreamed of wind. There was nothing else in it, only wind, and it was enough.'],
  [() => true, 'You dreamed that you were late for something. When you woke you were glad, for a moment.'],
  [() => true, 'You did not dream. Or you dreamed of this room, in the dark, for six hours.']
]

export function dream(s) {
  const T = s.dreamt ||= []
  const L = D.map((_, i) => i).filter(i => !T.includes(i) && D[i][0](s))
  if (!L.length) return ''
  const i = L[luck.f() * Math.min(L.length, 6) | 0]
  T.push(i)
  return D[i][1]
}
